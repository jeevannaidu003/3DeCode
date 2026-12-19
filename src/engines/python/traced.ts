import type { GStep, VerifySpec } from '../../lessons/types'

/**
 * Python harness shared by tests (CPython) and the in-browser verifier (Pyodide).
 * It executes the displayed source, runs `setup` untraced, then runs `driver`
 * under sys.settrace and counts line events that happen inside the displayed code.
 */
export const HARNESS = `
import sys, json
_src = json.loads(LAB_SRC)
_setup = json.loads(LAB_SETUP)
_driver = json.loads(LAB_DRIVER)
_counts = {}
def _tr(frame, event, arg):
    if frame.f_code.co_filename != "<lab>":
        return None
    if event == "line":
        _counts[frame.f_lineno] = _counts.get(frame.f_lineno, 0) + 1
    return _tr
_ns = {}
exec(compile(_src, "<lab>", "exec"), _ns)
exec(compile(_setup, "<setup>", "exec"), _ns)
sys.settrace(_tr)
try:
    exec(compile(_driver, "<driver>", "exec"), _ns)
finally:
    sys.settrace(None)
json.dumps({"out": _ns["OUT"], "counts": _counts, "version": sys.version.split()[0]})
`

export interface TracedResult {
  out: unknown
  counts: Record<string, number>
  version: string
}

/** Line-execution counts implied by the trace, ignoring lines Python does not report. */
export function expectedCounts(steps: GStep[], skip: number[]): Record<string, number> {
  const c: Record<string, number> = {}
  for (const s of steps) {
    if (skip.includes(s.line)) continue
    c[s.line] = (c[s.line] ?? 0) + 1
  }
  return c
}

export interface Comparison {
  ok: boolean
  rows: { label: string; python: string; trace: string; ok: boolean }[]
}

export function compareTraced(spec: VerifySpec, steps: GStep[], r: TracedResult): Comparison {
  const exp = expectedCounts(steps, spec.skipLines)
  const rows: Comparison['rows'] = []
  const outOk = JSON.stringify(r.out) === JSON.stringify(spec.expectOut)
  rows.push({ label: 'returned value', python: JSON.stringify(r.out), trace: JSON.stringify(spec.expectOut), ok: outOk })
  const lines = Array.from(new Set([...Object.keys(exp), ...Object.keys(r.counts)])).sort((a, b) => Number(a) - Number(b))
  for (const ln of lines) {
    const py = r.counts[ln] ?? 0
    const tr = exp[ln] ?? 0
    rows.push({ label: `line ${ln} executed`, python: String(py), trace: String(tr), ok: py === tr })
  }
  return { ok: rows.every((x) => x.ok), rows }
}
