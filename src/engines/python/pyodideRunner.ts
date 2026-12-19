import { HARNESS, type TracedResult } from './traced'
import type { VerifySpec } from '../../lessons/types'

/**
 * Real Python execution via Pyodide (CPython compiled to WebAssembly).
 * Loaded lazily from a CDN on first use (~10 MB). If it cannot load
 * (offline, blocked), we say so; we never pretend the code ran.
 */
/** The website loads Pyodide from a CDN. The Android build bundles it (VITE_PYODIDE_BASE=./pyodide/) so it also works offline. */
const BASE = (import.meta.env.VITE_PYODIDE_BASE as string | undefined) ?? 'https://cdn.jsdelivr.net/npm/pyodide@0.26.4/'

type PyodideLike = {
  runPython: (code: string) => unknown
  globals: { set: (k: string, v: unknown) => void }
}

let loading: Promise<PyodideLike> | null = null

export function loadPyodideOnce(): Promise<PyodideLike> {
  if (loading) return loading
  loading = new Promise<PyodideLike>((resolve, reject) => {
    const blocked = 'Python could not start: the runtime download is blocked or too slow here. Open the deployed website (or a normal browser tab with internet access) to use real Python.'
    // A host page that blocks the download can leave the request hanging with no error at all.
    const scriptTimer = window.setTimeout(() => reject(new Error(blocked)), 20000)
    const s = document.createElement('script')
    s.src = `${BASE}pyodide.js`
    s.onload = async () => {
      window.clearTimeout(scriptTimer)
      const wasmTimer = window.setTimeout(() => reject(new Error(blocked)), 120000)
      try {
        const py = await (window as unknown as { loadPyodide: (o: { indexURL: string }) => Promise<PyodideLike> }).loadPyodide({
          indexURL: BASE,
        })
        resolve(py)
      } catch (e) {
        reject(e)
      } finally {
        window.clearTimeout(wasmTimer)
      }
    }
    s.onerror = () => {
      window.clearTimeout(scriptTimer)
      reject(new Error(blocked))
    }
    document.head.appendChild(s)
  }).catch((e) => {
    loading = null // allow retry
    throw e
  })
  return loading
}

export interface PyRunResult {
  pythonVersion: string
  result: number[]
  counts: Record<string, number>
}

/** Executes the exact displayed source under sys.settrace and reports line-execution counts. */
export async function runSourceInPython(source: string, arr: number[]): Promise<PyRunResult> {
  const py = await loadPyodideOnce()
  py.globals.set('LAB_SRC', source)
  py.globals.set('LAB_INPUT', JSON.stringify(arr))
  const out = py.runPython(`
import sys, json
_counts = {}
def _tracer(frame, event, arg):
    if frame.f_code.co_filename != "<lab>":
        return _tracer
    if event == "line":
        _counts[frame.f_lineno] = _counts.get(frame.f_lineno, 0) + 1
    return _tracer
_ns = {}
exec(compile(LAB_SRC, "<lab>", "exec"), _ns)
_arr = json.loads(LAB_INPUT)
sys.settrace(_tracer)
try:
    _res = _ns["bubble_sort"](_arr)
finally:
    sys.settrace(None)
json.dumps({"result": _res, "counts": _counts, "version": sys.version.split()[0]})
`) as string
  const parsed = JSON.parse(out) as { result: number[]; counts: Record<string, number>; version: string }
  return { pythonVersion: parsed.version, result: parsed.result, counts: parsed.counts }
}

/** Runs a lesson's displayed source + driver under tracing in real Python (Pyodide). */
export async function runTraced(spec: VerifySpec): Promise<TracedResult> {
  const py = await loadPyodideOnce()
  py.globals.set('LAB_SRC', JSON.stringify(spec.source))
  py.globals.set('LAB_SETUP', JSON.stringify(spec.setup))
  py.globals.set('LAB_DRIVER', JSON.stringify(spec.driver))
  return JSON.parse(py.runPython(HARNESS) as string) as TracedResult
}

