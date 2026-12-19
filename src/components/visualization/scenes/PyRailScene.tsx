import { useMemo } from 'react'
import * as THREE from 'three'
import type { SceneProps } from '../../../lessons/types'
import type { PyView, Tone } from '../../../lessons/pyLesson'
import { boardLayout } from '../../../engines/visualization/layout'
import { LOOK, Marker, Slab, Tag, ValueBlock, type Look } from '../primitives'

const TONE: Record<Tone, Look> = { info: LOOK.info, active: LOOK.active, good: LOOK.good, bad: LOOK.bad, muted: LOOK.muted }
const ROW_GAP = 2.6

function Outline({ w }: { w: number }) {
  const geo = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, w)), [w])
  return (
    <lineSegments geometry={geo} rotation={[-Math.PI / 2, 0, 0]}>
      <lineBasicMaterial color="#2F8DF0" transparent opacity={0.35} toneMapped={false} />
    </lineSegments>
  )
}

/** One rail per Python list or string; rows stack backwards. Everything shown comes from the recorded run. */
export function PyRailScene({ view }: SceneProps<PyView>) {
  const longest = Math.max(2, ...view.rows.map((r) => r.cells.length))
  const layout = useMemo(() => boardLayout(new Array(longest).fill(1)), [longest])
  const w = layout.w
  const slotW = w * 1.04
  const used = new Map<string, number>()

  return (
    <>
      {view.rows.map((row, r) => {
        const z = -r * ROW_GAP
        const n = row.cells.length
        const x0 = (i: number) => layout.x(i) - (layout.x(longest - 1) - layout.x(n - 1)) / 2
        return (
          <group key={row.name} position={[0, 0, z]}>
            <Slab width={layout.total + 3} depth={w * 1.9} edge="#2F8DF0" />
            {Array.from({ length: n }, (_, i) => (
              <group key={`s${i}`} position={[x0(i), 0.012, 0]}>
                <mesh rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[slotW, slotW]} />
                  <meshBasicMaterial color="#2F8DF0" transparent opacity={0.07} toneMapped={false} depthWrite={false} />
                </mesh>
                <Outline w={slotW} />
              </group>
            ))}
            {row.cells.map((v, i) =>
              v === null ? null : <ValueBlock key={`c${i}`} value={v} pos={[x0(i), 0.02, 0]} size={[w, w, w]} look={row.tones[i] ? TONE[row.tones[i]] : LOOK.idle} lambda={12} />,
            )}
            {row.cells.map((_, i) => (
              <Tag key={`t${i}`} position={[x0(i), 0.02, w * 0.95]}>
                <span className="text-zinc-500">[{i}]</span>
              </Tag>
            ))}
            <Tag position={[x0(0) - w * 1.35, 0.02, 0]}>
              <span className="text-zinc-300">{row.name}</span>
            </Tag>
            {view.ptrs
              .filter((p) => p.row === r)
              .map((p) => {
                const k = used.get(`${r}:${p.index}`) ?? 0
                used.set(`${r}:${p.index}`, k + 1)
                return <Marker key={p.label.split(' ')[0]} pos={[x0(p.index), w * 1.25 + k * w * 0.95, 0]} color={p.color} label={p.label} />
              })}
          </group>
        )
      })}
    </>
  )
}
