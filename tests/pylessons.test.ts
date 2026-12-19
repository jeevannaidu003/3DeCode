import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { LIVE_TRACER } from '../src/engines/python/liveTrace'
import { UNKNOWN, buildPy, fill, programFor, setupFor, show } from '../src/lessons/pyBuild'
import { PY_LESSONS } from '../src/lessons/py'

/** Runs the lesson in real CPython (the same tracer the browser runs in Pyodide) plus an untraced reference. */
function run(l: (typeof PY_LESSONS)[number], values: Record<string, any>) {
  const p = programFor(l, values)
  const code = `
import json
LAB_SRC = ${JSON.stringify(JSON.stringify(p.source))}
LAB_SETUP = ${JSON.stringify(JSON.stringify(p.setup))}
LAB_DRIVER = ${JSON.stringify(JSON.stringify(p.driver))}
${LIVE_TRACER}
_REF = None
_OK = None
_ref = ${JSON.stringify(l.ref ?? '')}
_chk = ${JSON.stringify(l.check ?? '')}
if _ref:
    _n = {}
    exec(compile(_src, "<lab>", "exec"), _n)
    exec(compile(_setup, "<setup>", "exec"), _n)
    exec(compile(_ref, "<ref>", "exec"), _n)
    _REF = _snap(_n.get("OUT"))
if _chk:
    _n = {}
    exec(compile(_src, "<lab>", "exec"), _n)
    exec(compile(_setup, "<setup>", "exec"), _n)
    _n["OUT"] = _ns.get("OUT")
    exec(compile(_chk, "<chk>", "exec"), _n)
    _OK = bool(_n["OK"])
print(json.dumps({"raw": json.loads(_RESULT), "ref": _REF, "ok": _OK}))
`
  const out = execFileSync('python3', ['-I', '-c', code], { encoding: 'utf8', timeout: 20000 })
  return JSON.parse(out)
}

describe('real-Python lessons', () => {
  it('has unique ids and enough practice', () => {
    expect(new Set(PY_LESSONS.map((l) => l.id)).size).toBe(PY_LESSONS.length)
    for (const l of PY_LESSONS) expect(l.practice.length, l.id).toBeGreaterThanOrEqual(4)
  })

  for (const l of PY_LESSONS) {
    it(l.id, () => {
      for (const v of [{ label: 'default', values: l.defaults }, ...l.presets]) {
        const r = run(l, v.values)
        const tag = `${l.id} / ${v.label}`
        expect(r.raw.err, tag).toBeNull()
        expect(r.raw.trunc, tag).toBe(false)
        expect(r.raw.steps.length, tag).toBeGreaterThan(0)
        if (l.ref) expect(r.raw.out, `${tag}: traced result vs independent reference`).toEqual(r.ref)
        if (l.check) expect(r.ok, `${tag}: validity check`).toBe(true)
        // every executed line has an explanation, and templates resolve for every step
        for (const s of r.raw.steps) {
          if (s.ev !== 'line') continue
          expect(l.explain[s.line], `${tag}: no explanation for line ${s.line}`).toBeTruthy()
          expect(fill(l.explain[s.line], s.loc), `${tag}: line ${s.line} template`).not.toContain(UNKNOWN)
        }
        const b = buildPy(l, v.values, r.raw)
        expect(b.steps.length).toBe(r.raw.steps.length)
        expect(b.steps[0].view.rows.length, tag).toBeGreaterThan(0)
        void setupFor
        void show
      }
    }, 60000)
  }
})
