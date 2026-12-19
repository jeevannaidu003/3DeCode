import { useMemo } from 'react'
import { Line } from '@react-three/drei'
import type { SceneProps } from '../../../lessons/types'
import type { PyView, Tone } from '../../../lessons/pyLesson'
import { boardLayout } from '../../../engines/visualization/layout'
import { LOOK, Marker, Slab, Tag, ValueBlock, type Look } from '../primitives'
import { metal, n as neutral } from '../../../theme/scene'

const TONE: Record<Tone, Look> = { info: LOOK.info, active: LOOK.active, good: LOOK.good, bad: LOOK.bad, muted: LOOK.muted }
const look = (t?: Tone): Look => (t ? TONE[t] : LOOK.idle)
const txt = (v: string | number | null) => (v === null ? '' : String(v))

/** Secondary rows (output lists, helper arrays) drawn as a small block strip in front of the main structure. */
function Strips({ rows, from = 1, z0, y = 0 }: { rows: PyView['rows']; from?: number; z0: number; y?: number }) {
  const longest = Math.max(2, ...rows.map((r) => r.cells.length))
  const layout = useMemo(() => boardLayout(new Array(longest).fill(1)), [longest])
  const w = Math.min(layout.w, 0.8)
  return (
    <>
      {rows.slice(from).map((row, k) => {
        const z = z0 + k * 1.9
        const n = row.cells.length
        const x = (i: number) => (i - (n - 1) / 2) * w * 1.3
        return (
          <group key={row.name} position={[0, y, z]}>
            <Slab width={Math.max(n * w * 1.3 + 2.4, 4)} depth={w * 1.7} edge="#2F8DF0" />
            {row.cells.map((v, i) => (v === null ? null : <ValueBlock key={i} value={v} pos={[x(i), 0.02, 0]} size={[w, w, w]} look={look(row.tones[i])} lambda={12} />))}
            <Tag position={[x(0) - w * 1.9, 0.02, 0]}>
              <span className="text-zinc-300">{row.name}</span>
            </Tag>
          </group>
        )
      })}
    </>
  )
}

/** Row 0 as a binary tree in heap order: node i has children 2i+1 and 2i+2. A null cell is an absent node. */
export function PyTreeScene({ view }: SceneProps<PyView>) {
  const main = view.rows[0]
  if (!main) return null
  const n = main.cells.length
  const levels = Math.max(2, Math.ceil(Math.log2(n + 1)))
  const step = 1.7
  const pos = (i: number): [number, number, number] => {
    const lv = Math.floor(Math.log2(i + 1))
    const first = 2 ** lv - 1
    const span = 2 ** (levels - 1) * step
    const slots = 2 ** lv
    const x = ((i - first + 0.5) / slots - 0.5) * span
    return [x, (levels - 1 - lv) * 1.8 + 0.6, 0]
  }
  const present = (i: number): boolean => i < n && main.cells[i] !== null && (i === 0 || present((i - 1) >> 1))
  const ids = Array.from({ length: n }, (_, i) => i).filter(present)
  return (
    <>
      {ids.filter((i) => i > 0).map((i) => (
        <Line key={`e${i}`} points={[pos((i - 1) >> 1), pos(i)]} color="#2F8DF0" lineWidth={1.4} transparent opacity={0.45} />
      ))}
      {ids.map((i) => {
        const l = look(main.tones[i])
        const [x, y] = pos(i)
        return (
          <group key={`n${i}`}>
            <mesh position={[x, y, 0]}>
              <sphereGeometry args={[0.48, 32, 24]} />
              <meshStandardMaterial color={l.color} emissive={l.emissive} emissiveIntensity={l.glow} metalness={metal(0.5)} roughness={0.35} transparent opacity={l.opacity ?? 1} />
            </mesh>
            <Tag position={[x, y, 0.55]}>
              <span className="font-semibold text-zinc-100">{txt(main.cells[i])}</span>
            </Tag>
            <Tag position={[x + 0.62, y - 0.5, 0.2]}>
              <span className="text-zinc-500">{i}</span>
            </Tag>
          </group>
        )
      })}
      {(() => {
        const used = new Map<number, number>()
        return view.ptrs.filter((p) => p.row === 0 && present(p.index)).map((p) => {
          const [x, y] = pos(p.index)
          const k = used.get(p.index) ?? 0
          used.set(p.index, k + 1)
          return <Marker key={p.label.split(' ')[0]} pos={[x, y + 0.95 + k * 0.8, 0]} color={p.color} label={p.label} />
        })
      })()}
      <Strips rows={view.rows} z0={1.8} y={0} />
    </>
  )
}

/** Row cells as bars whose height is the value. Used for dynamic-programming tables and counts. */
export function PyBarScene({ view }: SceneProps<PyView>) {
  const longest = Math.max(2, ...view.rows.map((r) => r.cells.length))
  const w = Math.min(1, (13 / longest) * 0.7)
  const pitch = w * 1.35
  const all = view.rows.flatMap((r) => r.cells.filter((c): c is number => typeof c === 'number').map((c) => Math.abs(c)))
  const hi = Math.max(1, ...all)
  const hOf = (v: number) => 0.25 + (Math.abs(v) / hi) * 3.2
  return (
    <>
      {view.rows.map((row, r) => {
        const n = row.cells.length
        const x = (i: number) => (i - (longest - 1) / 2) * pitch
        const z = r * 2.6
        return (
          <group key={row.name} position={[0, 0, z]}>
            <Slab width={longest * pitch + 3} depth={w * 1.9} edge="#2F8DF0" />
            {row.cells.map((v, i) => {
              const l = look(row.tones[i])
              const num = typeof v === 'number' ? v : null
              const h = num === null ? 0.25 : hOf(num)
              return (
                <group key={i} position={[x(i), 0, 0]}>
                  <mesh position={[0, h / 2, 0]}>
                    <boxGeometry args={[w, h, w]} />
                    <meshStandardMaterial color={l.color} emissive={l.emissive} emissiveIntensity={l.glow} metalness={metal(0.4)} roughness={0.4} transparent opacity={v === null ? 0.25 : (l.opacity ?? 1)} />
                  </mesh>
                  <Tag position={[0, h + 0.3, 0]}>
                    <span className="font-semibold text-zinc-100">{v === null ? '·' : String(v)}</span>
                  </Tag>
                  <Tag position={[0, 0.02, w * 0.95]}>
                    <span className="text-zinc-500">[{i}]</span>
                  </Tag>
                </group>
              )
            })}
            <Tag position={[x(0) - pitch * 1.3, 0.02, 0]}>
              <span className="text-zinc-300">{row.name.length > 12 ? row.name.slice(0, 11) + '…' : row.name}</span>
            </Tag>
            {view.ptrs.filter((p) => p.row === r && p.index < n).map((p) => (
              <Marker key={p.label.split(' ')[0]} pos={[x(p.index), 0.25 + hOf(typeof row.cells[p.index] === 'number' ? (row.cells[p.index] as number) : 0) + 0.85, 0]} color={p.color} label={p.label} />
            ))}
          </group>
        )
      })}
    </>
  )
}

/** Row 0 as a ring of hash-table slots (flat on the floor). An empty slot is a hollow ring; a filled one holds a key. */
export function PyHashScene({ view }: SceneProps<PyView>) {
  const main = view.rows[0]
  if (!main) return null
  const n = Math.max(main.cells.length, 1)
  const R = Math.max(2.4, n * 0.45)
  const at = (i: number): [number, number, number] => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2
    return [Math.cos(a) * R, 0, Math.sin(a) * R]
  }
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[R - 0.9, R + 0.9, 64]} />
        <meshStandardMaterial color={neutral('#1b212b')} metalness={metal(0.8)} roughness={0.45} />
      </mesh>
      {main.cells.map((v, i) => {
        const [x, , z] = at(i)
        const l = look(main.tones[i])
        const full = v !== null
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
              <ringGeometry args={[0.46, 0.58, 32]} />
              <meshBasicMaterial color={full ? l.color : '#2F8DF0'} transparent opacity={full ? 0.9 : 0.4} toneMapped={false} />
            </mesh>
            {full && (
              <mesh position={[0, 0.4, 0]}>
                <cylinderGeometry args={[0.38, 0.38, 0.8, 32]} />
                <meshStandardMaterial color={l.color} emissive={l.emissive} emissiveIntensity={l.glow} metalness={metal(0.5)} roughness={0.35} />
              </mesh>
            )}
            {full && (
              <Tag position={[0, 0.95, 0]}>
                <span className="font-semibold text-zinc-100">{txt(v)}</span>
              </Tag>
            )}
            <Tag position={[x * 0.18, 0.02, z * 0.18 + 0.75]}>
              <span className="text-zinc-500">{i}</span>
            </Tag>
          </group>
        )
      })}
      {view.ptrs.filter((p) => p.row === 0 && p.index < n).map((p) => {
        const [x, , z] = at(p.index)
        return <Marker key={p.label.split(' ')[0]} pos={[x, 1.7, z]} color={p.color} label={p.label} />
      })}
      <Strips rows={view.rows} z0={R + 2.4} />
    </>
  )
}

const BIT_ON: Look = { color: '#2F8DF0', emissive: '#0878E8', glow: 1.1 }
const BIT_OFF: Look = { color: neutral('#1d2430'), emissive: '#000000', glow: 0 }

/** Each row's first cell is an int drawn as lit and dark bits, most significant on the left. */
export function PyBitScene({ view }: SceneProps<PyView>) {
  const vals = view.rows.map((r) => (typeof r.cells[0] === 'number' ? (r.cells[0] as number) : 0))
  const wide = vals.some((v) => v < 0 || v > 255)
  const W = wide ? 16 : 8
  const pitch = 0.95
  const x = (b: number) => (W - 1 - b - (W - 1) / 2) * pitch
  return (
    <>
      {view.rows.map((row, r) => {
        const v = vals[r] & (wide ? 0xffff : 0xff)
        const z = -r * 2.9
        return (
          <group key={row.name} position={[0, 0, z]}>
            <Slab width={W * pitch + 4} depth={1.4} edge="#2F8DF0" />
            {Array.from({ length: W }, (_, b) => {
              const on = ((v >> b) & 1) === 1
              const l = on ? BIT_ON : BIT_OFF
              const hot = view.ptrs.some((p) => p.row === r && p.index === b)
              return (
                <group key={b} position={[x(b), 0, 0]}>
                  <mesh position={[0, 0.3, 0]}>
                    <boxGeometry args={[0.72, 0.6, 0.72]} />
                    <meshStandardMaterial color={hot ? '#ffb020' : l.color} emissive={hot ? '#ff9a00' : l.emissive} emissiveIntensity={hot ? 0.8 : l.glow} metalness={metal(0.4)} roughness={0.4} />
                  </mesh>
                  <Tag position={[0, 0.3, 0.5]}>
                    <span className={on ? 'font-semibold text-zinc-100' : 'text-zinc-500'}>{on ? 1 : 0}</span>
                  </Tag>
                  <Tag position={[0, 0.02, 0.8]}>
                    <span className="text-zinc-600">{b}</span>
                  </Tag>
                </group>
              )
            })}
            <Tag position={[x(W - 1) - 1.9, 0.3, 0]}>
              <span className="text-zinc-300">{row.name}</span>
            </Tag>
            <Tag position={[x(0) + 1.9, 0.3, 0]}>
              <span className="text-brand">= {typeof row.cells[0] === 'number' ? row.cells[0] : 0}</span>
            </Tag>
            {view.ptrs.filter((p) => p.row === r).map((p) => (
              <Marker key={p.label.split(' ')[0]} pos={[x(p.index), 1.25, 0]} color={p.color} label={p.label} />
            ))}
          </group>
        )
      })}
    </>
  )
}
