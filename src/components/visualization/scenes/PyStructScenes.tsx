import { Line } from '@react-three/drei'
import type { SceneProps } from '../../../lessons/types'
import type { PyView, Tone } from '../../../lessons/pyLesson'
import { LOOK, Marker, Slab, Tag, ValueBlock, type Look } from '../primitives'
import { metal, n as neutral } from '../../../theme/scene'

const TONE: Record<Tone, Look> = { info: LOOK.info, active: LOOK.active, good: LOOK.good, bad: LOOK.bad, muted: LOOK.muted }
const look = (t?: Tone): Look => (t ? TONE[t] : LOOK.idle)
const txt = (v: string | number | null) => (v === null ? '' : String(v))

function Strips({ rows, z0, skip = [] }: { rows: PyView['rows']; z0: number; skip?: string[] }) {
  const list = rows.slice(1).filter((r) => !skip.includes(r.name))
  return (
    <>
      {list.map((row, k) => {
        const n = row.cells.length
        const w = 0.7
        const x = (i: number) => (i - (n - 1) / 2) * w * 1.35
        return (
          <group key={row.name} position={[0, 0, z0 + k * 1.8]}>
            <Slab width={Math.max(n * w * 1.35 + 2.4, 4)} depth={w * 1.6} />
            {row.cells.map((v, i) => (v === null ? null : <ValueBlock key={i} value={v} pos={[x(i), 0.02, 0]} size={[w, w, w]} look={look(row.tones[i])} lambda={12} />))}
            <Tag position={[x(0) - w * 2, 0.02, 0]}>
              <span className="text-zinc-300">{row.name}</span>
            </Tag>
          </group>
        )
      })}
    </>
  )
}

/** Array-backed linked list: row 0 holds values by memory slot, row 1 the index of each next node (-1 = None). */
export function PyChainScene({ view }: SceneProps<PyView>) {
  const vals = view.rows[0]
  const nxt = view.rows.find((r) => r.name === 'nxt')
  if (!vals) return null
  const n = vals.cells.length
  const pitch = 2.1
  const x = (i: number) => (i - (n - 1) / 2) * pitch
  return (
    <>
      <Slab width={n * pitch + 2} depth={1.8} />
      {vals.cells.map((v, i) => {
        if (v === null) return null
        const l = look(vals.tones[i])
        return (
          <group key={i} position={[x(i), 0, 0]}>
            <mesh position={[0, 0.45, 0]}>
              <boxGeometry args={[1.25, 0.9, 1.0]} />
              <meshStandardMaterial color={l.color} emissive={l.emissive} emissiveIntensity={l.glow} metalness={metal(0.5)} roughness={0.4} transparent opacity={l.opacity ?? 1} />
            </mesh>
            <Tag position={[0, 0.5, 0.58]}>
              <span className="font-semibold text-zinc-100">{txt(v)}</span>
            </Tag>
            <Tag position={[0, 0.02, 1.15]}>
              <span className="text-zinc-500">slot {i}</span>
            </Tag>
          </group>
        )
      })}
      {nxt?.cells.map((t, i) => {
        if (vals.cells[i] === null || vals.cells[i] === undefined) return null
        if (typeof t !== 'number' || t < 0 || t >= n || vals.cells[t] === null) {
          return (
            <Tag key={`n${i}`} position={[x(i), 1.5, 0]}>
              <span className="text-zinc-500">None</span>
            </Tag>
          )
        }
        const a: [number, number, number] = [x(i), 0.95, 0]
        const b: [number, number, number] = [x(t), 0.95, 0]
        const peak = 1.2 + Math.min(Math.abs(t - i), 4) * 0.45
        const mid: [number, number, number] = [(a[0] + b[0]) / 2, peak, 0]
        const pts = Array.from({ length: 17 }, (_, k) => {
          const u = k / 16
          return [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * mid[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * (peak * 2 - 0.95) + u * u * b[1], 0] as [number, number, number]
        })
        return <Line key={`e${i}`} points={pts} color="#2F8DF0" lineWidth={2} transparent opacity={0.8} />
      })}
      {view.ptrs.filter((p) => p.row === 0 && vals.cells[p.index] !== null).map((p, k) => (
        <Marker key={p.label.split(' ')[0]} pos={[x(p.index), 2.4 + (k % 2) * 0.9, 0]} color={p.color} label={p.label} />
      ))}
      <Strips rows={view.rows} z0={2.6} skip={['nxt']} />
    </>
  )
}

/** Row 0 as a vertical stack: index 0 at the bottom, the last cell is the top. */
export function PyStackScene({ view }: SceneProps<PyView>) {
  const main = view.rows[0]
  if (!main) return null
  const n = main.cells.length
  const h = 0.85
  return (
    <>
      <Slab width={3.2} depth={2.4} />
      <mesh position={[-1.35, Math.max(n, 5) * 0.5, 0]}>
        <boxGeometry args={[0.06, Math.max(n, 5) * h + 0.8, 1.9]} />
        <meshBasicMaterial color="#2F8DF0" transparent opacity={0.22} toneMapped={false} />
      </mesh>
      <mesh position={[1.35, Math.max(n, 5) * 0.5, 0]}>
        <boxGeometry args={[0.06, Math.max(n, 5) * h + 0.8, 1.9]} />
        <meshBasicMaterial color="#2F8DF0" transparent opacity={0.22} toneMapped={false} />
      </mesh>
      {main.cells.map((v, i) => (v === null ? null : <ValueBlock key={i} value={v} pos={[0, i * (h + 0.08) + 0.02, 0]} size={[1.6, h, 1.6]} look={look(main.tones[i] ?? (i === n - 1 ? 'info' : undefined))} lambda={12} />))}
      <Tag position={[0, n * (h + 0.08) + 0.35, 0]}>
        <span className="text-brand">top → index {n - 1}</span>
      </Tag>
      {view.ptrs.filter((p) => p.row === 0 && p.index < n).map((p, k) => (
        <Marker key={p.label.split(' ')[0]} pos={[-1.6 - k * 0.2, p.index * (h + 0.08) + h / 2, 0]} color={p.color} label={p.label} dir="right" />
      ))}
      <group position={[3.8, 0, 0]}>
        <Strips rows={view.rows} z0={0} />
      </group>
    </>
  )
}

/** Row 0 as a horizontal queue pipe: index 0 is the front (left), the last cell is the back. */
export function PyQueueScene({ view }: SceneProps<PyView>) {
  const main = view.rows[0]
  if (!main) return null
  const n = main.cells.length
  const w = 1.1
  const pitch = w * 1.25
  const x = (i: number) => (i - (Math.max(n, 4) - 1) / 2) * pitch
  const len = Math.max(n, 4) * pitch + 1
  return (
    <>
      <mesh position={[0, 0.55, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.95, 0.95, len, 32, 1, true]} />
        <meshStandardMaterial color="#2F8DF0" transparent opacity={0.1} side={2} metalness={metal(0.7)} roughness={0.2} />
      </mesh>
      <Slab width={len + 1} depth={1.6} />
      {main.cells.map((v, i) => (v === null ? null : <ValueBlock key={i} value={v} pos={[x(i), 0.02, 0]} size={[w, w, w]} look={look(main.tones[i])} lambda={12} />))}
      <Tag position={[x(0) - pitch * 1.2, 0.55, 0]}>
        <span className="text-brand">front (out)</span>
      </Tag>
      <Tag position={[x(Math.max(n, 4) - 1) + pitch * 1.4, 0.55, 0]}>
        <span className="text-brand">back (in)</span>
      </Tag>
      {view.ptrs.filter((p) => p.row === 0 && p.index < n).map((p, k) => (
        <Marker key={p.label.split(' ')[0]} pos={[x(p.index), 1.8 + (k % 2) * 0.8, 0]} color={p.color} label={p.label} />
      ))}
      <Strips rows={view.rows} z0={2.4} />
    </>
  )
}

/** Row 0 is per-node state (null = untouched). Row named "edges" holds flat pairs a, b, a, b, ... */
export function PyGraphScene({ view }: SceneProps<PyView>) {
  const main = view.rows[0]
  const edges = view.rows.find((r) => r.name === 'edges')
  if (!main) return null
  const n = main.cells.length
  const R = Math.max(2.6, n * 0.5)
  const at = (i: number): [number, number, number] => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2
    return [Math.cos(a) * R, 0.5, Math.sin(a) * R]
  }
  const pairs: [number, number][] = []
  const e = (edges?.cells ?? []).filter((c): c is number => typeof c === 'number')
  for (let k = 0; k + 1 < e.length; k += 2) if (e[k] < n && e[k + 1] < n) pairs.push([e[k], e[k + 1]])
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[R + 1.6, 64]} />
        <meshStandardMaterial color={neutral('#171c25')} metalness={metal(0.8)} roughness={0.5} />
      </mesh>
      {pairs.map(([a, b], k) => (
        <Line key={k} points={[at(a), at(b)]} color="#2F8DF0" lineWidth={1.6} transparent opacity={0.5} />
      ))}
      {main.cells.map((v, i) => {
        const [x, y, z] = at(i)
        const l = look(main.tones[i])
        return (
          <group key={i} position={[x, y, z]}>
            <mesh>
              <sphereGeometry args={[0.45, 32, 24]} />
              <meshStandardMaterial color={l.color} emissive={l.emissive} emissiveIntensity={l.glow} metalness={metal(0.5)} roughness={0.35} />
            </mesh>
            <Tag position={[0, 0, 0.5]}>
              <span className="font-semibold text-zinc-100">{i}</span>
            </Tag>
            {v !== null && (
              <Tag position={[0, 0.95, 0]} tone="good">
                {txt(v)}
              </Tag>
            )}
          </group>
        )
      })}
      {view.ptrs.filter((p) => p.row === 0 && p.index < n).map((p, k) => {
        const [x, , z] = at(p.index)
        return <Marker key={p.label.split(' ')[0]} pos={[x, 2 + k * 0.8, z]} color={p.color} label={p.label} />
      })}
      <group position={[0, 0, R + 2.6]}>
        <Strips rows={view.rows} z0={0} skip={['edges']} />
      </group>
    </>
  )
}

/** The live Python call stack: one slab per active call, newest on top. */
export function PyFramesScene({ view }: SceneProps<PyView>) {
  const frames = view.frames ?? []
  return (
    <>
      <Slab width={6} depth={3} />
      {frames.map((label, i) => {
        const top = i === frames.length - 1
        const l = top ? LOOK.active : LOOK.info
        return (
          <group key={i} position={[0, i * 0.95 + 0.02, 0]}>
            <mesh position={[0, 0.4, 0]}>
              <boxGeometry args={[5.2, 0.8, 1.4]} />
              <meshStandardMaterial color={top ? l.color : '#2a4a5c'} emissive={l.emissive} emissiveIntensity={top ? 0.5 : 0.25} metalness={metal(0.5)} roughness={0.4} />
            </mesh>
            <Tag position={[0, 0.4, 0.75]}>
              <span className={top ? 'font-semibold text-zinc-100' : 'text-zinc-200'}>{label}</span>
            </Tag>
          </group>
        )
      })}
      <Tag position={[0, Math.max(frames.length, 1) * 0.95 + 0.5, 0]}>
        <span className="text-brand">call stack ({frames.length} deep)</span>
      </Tag>
      <group position={[0, 0, 4]}>
        <Strips rows={view.rows} z0={0} />
      </group>
      {view.rows[0] && (
        <group position={[0, 0, 2.6]}>
          <Strips rows={[{ name: '', cells: [], tones: {} }, view.rows[0]]} z0={0} />
        </group>
      )}
    </>
  )
}

const num = (v: string | number | null | undefined): number | null => (typeof v === 'number' ? v : null)

/** Pointer-based binary tree: rows val (0 = unused slot), left, right (-1 = none) and optionally root (one cell). */
export function PyPtreeScene({ view }: SceneProps<PyView>) {
  const val = view.rows[0]
  const L = view.rows.find((r) => r.name === 'left')
  const R = view.rows.find((r) => r.name === 'right')
  const rt = view.rows.find((r) => r.name === 'root')
  if (!val || !L || !R) return null
  const root = num(rt?.cells[0]) ?? 0
  const pos = new Map<number, [number, number]>()
  const edges: [number, number][] = []
  let counter = 0
  const walk = (i: number, d: number) => {
    if (i < 0 || i >= val.cells.length || pos.has(i) || (num(val.cells[i]) ?? 0) === 0) return
    const l = num(L.cells[i]) ?? -1
    const r = num(R.cells[i]) ?? -1
    if (l >= 0) walk(l, d + 1)
    pos.set(i, [counter++, d])
    if (r >= 0) walk(r, d + 1)
    if (l >= 0 && pos.has(l)) edges.push([i, l])
    if (r >= 0 && pos.has(r)) edges.push([i, r])
  }
  walk(root, 0)
  const sp = 1.5
  const at = (i: number): [number, number, number] => {
    const p = pos.get(i) ?? [0, 0]
    return [(p[0] - (counter - 1) / 2) * sp, 5.2 - p[1] * 1.7, 0]
  }
  return (
    <>
      <Slab width={Math.max(counter * sp + 3, 6)} depth={3} />
      {edges.map(([a, b], k) => (
        <Line key={k} points={[at(a), at(b)]} color="#2F8DF0" lineWidth={1.8} transparent opacity={0.55} />
      ))}
      {[...pos.keys()].map((i) => {
        const [x, y] = at(i)
        const l = look(val.tones[i])
        return (
          <group key={i} position={[x, y, 0]}>
            <mesh>
              <sphereGeometry args={[0.5, 32, 24]} />
              <meshStandardMaterial color={l.color} emissive={l.emissive} emissiveIntensity={l.glow} metalness={metal(0.5)} roughness={0.35} />
            </mesh>
            <Tag position={[0, 0, 0.6]}>
              <span className="font-semibold text-zinc-100">{txt(val.cells[i])}</span>
            </Tag>
          </group>
        )
      })}
      {view.ptrs.filter((p) => p.row === 0 && pos.has(p.index)).map((p, k) => {
        const [x, y] = at(p.index)
        return <Marker key={p.label.split(' ')[0]} pos={[x, y + 1.3 + k * 0.8, 0]} color={p.color} label={p.label} />
      })}
      <group position={[0, 0, 3.4]}>
        <Strips rows={view.rows} z0={0} skip={['left', 'right', 'root']} />
      </group>
    </>
  )
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyz'

/** Trie stored in arrays: row 0 `end` flags per node, row `kids` a flat child table (width = alphabet size, 0 = no child). */
export function PyTrieScene({ view }: SceneProps<PyView>) {
  const end = view.rows[0]
  const kids = view.rows.find((r) => r.name === 'kids')
  if (!end || !kids) return null
  const n = end.cells.length
  const w = Math.max(1, Math.round(kids.cells.length / Math.max(n, 1)))
  const pos = new Map<number, [number, number]>()
  const edges: [number, number, number][] = []
  let leaf = 0
  const walk = (i: number, d: number): number => {
    pos.set(i, [0, d])
    const xs: number[] = []
    for (let c = 0; c < w; c++) {
      const ch = num(kids.cells[i * w + c]) ?? 0
      if (ch > 0 && ch < n && !pos.has(ch)) {
        edges.push([i, ch, c])
        xs.push(walk(ch, d + 1))
      }
    }
    const x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : leaf++
    pos.set(i, [x, d])
    return x
  }
  walk(0, 0)
  const sp = 1.7
  const at = (i: number): [number, number, number] => {
    const p = pos.get(i) ?? [0, 0]
    return [(p[0] - (Math.max(leaf, 1) - 1) / 2) * sp, 5.4 - p[1] * 1.5, 0]
  }
  return (
    <>
      <Slab width={Math.max(leaf * sp + 3, 6)} depth={3} />
      {edges.map(([a, b, c], k) => {
        const pa = at(a)
        const pb = at(b)
        return (
          <group key={k}>
            <Line points={[pa, pb]} color="#2F8DF0" lineWidth={1.8} transparent opacity={0.55} />
            <Tag position={[(pa[0] + pb[0]) / 2 - 0.25, (pa[1] + pb[1]) / 2, 0.3]} tone="good">
              {(w === 2 ? '01' : LETTERS)[c]}
            </Tag>
          </group>
        )
      })}
      {[...pos.keys()].map((i) => {
        const [x, y] = at(i)
        const isEnd = num(end.cells[i]) === 1
        const l = end.tones[i] ? look(end.tones[i]) : isEnd ? LOOK.good : LOOK.idle
        return (
          <group key={i} position={[x, y, 0]}>
            <mesh>
              <sphereGeometry args={[i === 0 ? 0.42 : 0.38, 28, 20]} />
              <meshStandardMaterial color={l.color} emissive={l.emissive} emissiveIntensity={l.glow} metalness={metal(0.5)} roughness={0.35} />
            </mesh>
            {i === 0 && (
              <Tag position={[0, 0, 0.55]}>
                <span className="text-zinc-300">root</span>
              </Tag>
            )}
          </group>
        )
      })}
      {view.ptrs.filter((p) => p.row === 0 && pos.has(p.index)).map((p, k) => {
        const [x, y] = at(p.index)
        return <Marker key={p.label.split(' ')[0]} pos={[x + 1.5, y + 0.2 + k * 0.8, 0]} color={p.color} label={p.label} />
      })}
      <group position={[0, 0, 3.4]}>
        <Strips rows={view.rows} z0={0} skip={['kids']} />
      </group>
    </>
  )
}
