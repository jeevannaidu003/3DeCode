import { inflateRawSync } from 'node:zlib'
import { TRACES_B64 } from '../src/lessons/py/traces.generated'
import { buildPy, programFor } from '../src/lessons/pyBuild'
import { PY_LESSONS } from '../src/lessons/py'
const T = JSON.parse(inflateRawSync(Buffer.from(TRACES_B64, 'base64')).toString())
const need: Record<string, string[]> = { ptree: ['val', 'left', 'right'], trie: ['end', 'kids'], graph: ['edges'] }
for (const l of PY_LESSONS) {
  const want = need[l.scene ?? '']
  if (!want) continue
  const p = programFor(l, l.defaults)
  const b = buildPy(l, l.defaults, T[p.key!])
  const names = b.steps[0].view.rows.map((r: any) => r.name)
  const first = want[0]
  const ok = names[0] === first || (l.scene === 'graph' || l.scene === 'trie') ? want.every((w) => names.includes(w)) : false
  if (!(l.scene === 'ptree' ? names[0] === 'val' && want.every((w) => names.includes(w) || w === 'root') : ok)) console.log('BAD', l.scene, l.id, names.join(','))
}
console.log('done')
const seen: Record<string, Set<string>> = {}
for (const l of PY_LESSONS) {
  const sc = l.scene ?? 'rail'
  if (!['chain', 'tree', 'stack', 'queue', 'hash', 'graph'].includes(sc)) continue
  const p = programFor(l, l.defaults)
  const b = buildPy(l, l.defaults, T[p.key!])
  if (sc === 'tree' && /^(lo|tag)/.test(b.steps[0].view.rows[0].name)) console.log('TREE', l.id, b.steps[0].view.rows.map((r: any) => r.name).join(','))
  ;(seen[sc] ??= new Set()).add(b.steps[0].view.rows[0].name.split(' ')[0] + (sc === 'chain' ? '' : ''))
}
for (const k in seen) console.log(k, [...seen[k]].join(' | '))
