import { loadPyodideOnce } from './pyodideRunner'

/**
 * Records a REAL execution: the displayed source runs in CPython (Pyodide in the
 * browser, python3 in tests) under sys.settrace, and one step is stored for every
 * line event and every return, with a snapshot of the frame's local variables.
 * Nothing here is simulated. The 3D scene replays what Python actually did.
 *
 * Globals expected: LAB_SRC, LAB_SETUP, LAB_DRIVER (each a JSON string).
 * The last statement leaves the JSON result in _RESULT.
 */
let recordedMap: Promise<Record<string, RawTrace>> | null = null
/** Traces of every default and preset input, recorded by real CPython when the lab was built. They make lessons open instantly and work where the Pyodide runtime cannot be downloaded. */
function recorded(): Promise<Record<string, RawTrace>> {
  recordedMap ??= (async () => {
    try {
      const { TRACES_B64 } = await import('../../lessons/py/traces.generated')
      const bin = atob(TRACES_B64)
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
      const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
      return JSON.parse(text) as Record<string, RawTrace>
    } catch {
      return {}
    }
  })()
  return recordedMap
}

export const LIVE_TRACER = `
import sys, json
from collections import deque as _deque
_src = json.loads(LAB_SRC)
_setup = json.loads(LAB_SETUP)
_driver = json.loads(LAB_DRIVER)
_MAX = 1200
_steps = []
_state = {"trunc": False}
class _Stop(BaseException):
    pass
def _snap(v, d=0):
    t = type(v)
    if v is None or t is bool or t is int:
        return v
    if t is float:
        return v if (v == v and abs(v) != float("inf")) else str(v)
    if t is str:
        return {"str": v[:60]}
    if t is list:
        return [_snap(x, d + 1) for x in v[:40]] if d < 2 else {"repr": repr(v)[:40]}
    if t is tuple:
        return {"tuple": [_snap(x, d + 1) for x in v[:40]]} if d < 2 else {"repr": repr(v)[:40]}
    if t is dict:
        return {"dict": [[_snap(k, 2), _snap(x, 2)] for k, x in list(v.items())[:16]]}
    if t is set:
        try:
            return {"set": [_snap(x, 2) for x in sorted(v)[:30]]}
        except Exception:
            return {"repr": repr(v)[:40]}
    if t is _deque:
        return {"deque": [_snap(x, 2) for x in list(v)[:30]]}
    return {"repr": repr(v)[:40]}
def _depth(frame):
    n = 0
    f = frame
    while f is not None:
        if f.f_code.co_filename == "<lab>":
            n += 1
        f = f.f_back
    return n
def _tr(frame, event, arg):
    if frame.f_code.co_filename != "<lab>":
        return None
    if event == "line" or event == "return":
        if len(_steps) >= _MAX:
            _state["trunc"] = True
            raise _Stop()
        loc = {}
        for k, v in list(frame.f_locals.items()):
            if not k.startswith("_"):
                loc[k] = _snap(v)
        rec = {"line": frame.f_lineno, "fn": frame.f_code.co_name, "ev": event, "depth": _depth(frame), "loc": loc}
        if event == "return":
            rec["ret"] = _snap(arg)
        _steps.append(rec)
    return _tr
_ns = {}
exec(compile(_src, "<lab>", "exec"), _ns)
exec(compile(_setup, "<setup>", "exec"), _ns)
_err = None
sys.settrace(_tr)
try:
    exec(compile(_driver, "<driver>", "exec"), _ns)
except _Stop:
    pass
except Exception as _e:
    _err = type(_e).__name__ + ": " + str(_e)
finally:
    sys.settrace(None)
_RESULT = json.dumps({"steps": _steps, "out": _snap(_ns.get("OUT")), "trunc": _state["trunc"], "err": _err, "version": sys.version.split()[0]})
_RESULT
`

export type Snap = number | boolean | null | Snap[] | { str: string } | { tuple: Snap[] } | { dict: [Snap, Snap][] } | { set: Snap[] } | { deque: Snap[] } | { repr: string }

export interface RawStep {
  line: number
  fn: string
  ev: 'line' | 'return'
  depth: number
  loc: Record<string, Snap>
  ret?: Snap
}

export interface RawTrace {
  /** True when this trace was recorded by real CPython at build time instead of live in the browser. */
  pre?: boolean
  steps: RawStep[]
  out: Snap
  trunc: boolean
  err: string | null
  version: string
}

export interface TraceProgram {
  /** Lookup key for traces recorded at build time (lesson id + inputs). */
  key?: string
  source: string
  setup: string
  driver: string
}

/** Runs a program in the in-browser Python and returns the recorded trace. */
export async function runLiveTrace(p: TraceProgram): Promise<RawTrace> {
  if (p.key) {
    const hit = (await recorded())[p.key]
    if (hit) return { ...hit, pre: true }
  }
  const py = await loadPyodideOnce()
  py.globals.set('LAB_SRC', JSON.stringify(p.source))
  py.globals.set('LAB_SETUP', JSON.stringify(p.setup))
  py.globals.set('LAB_DRIVER', JSON.stringify(p.driver))
  return JSON.parse(py.runPython(LIVE_TRACER) as string) as RawTrace
}
