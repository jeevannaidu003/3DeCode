import { writeFileSync } from 'node:fs'
import { LIVE_LESSONS } from '../src/curriculum/implemented'
import { HARNESS, compareTraced } from '../src/engines/python/traced'
const out: any[] = []
for (const l of LIVE_LESSONS.filter((x) => x.kind === 'generic')) {
  const def = l.def!
  for (const p of [{ label: 'default', values: def.defaults }, ...def.presets]) {
    const b = def.build(p.values)
    out.push({ id: def.id, preset: p.label, verify: b.verify, counts: null, nsteps: b.steps.length, steps: b.steps.map((s) => ({ line: s.line })) })
  }
}
writeFileSync(process.argv[2] + '/specs.json', JSON.stringify({ harness: HARNESS, specs: out }))
console.log(out.length, 'specs')
