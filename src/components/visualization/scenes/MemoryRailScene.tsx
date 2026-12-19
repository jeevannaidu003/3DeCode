import { useMemo } from 'react'
import * as THREE from 'three'
import type { SceneProps } from '../../../lessons/types'
import type { ArrView, Tone } from '../../../engines/algorithms/arrays/arrays'
import { boardLayout } from '../../../engines/visualization/layout'
import { LOOK, Marker, Slab, Tag, ValueBlock, type Look } from '../primitives'

const TONE: Record<Tone, Look> = { info: LOOK.info, active: LOOK.active, good: LOOK.good, bad: LOOK.bad, muted: LOOK.muted }

/** Array memory: equal-sized cells on a rail, one outlined slot per allocated position. */
export function MemoryRailScene({ view }: SceneProps<ArrView>) {
  const layout = useMemo(() => boardLayout(new Array(Math.max(view.capacity, 2)).fill(1)), [view.capacity])
  const w = layout.w
  const slotW = w * 1.04
  const stacks = new Map<number, number>()

  return (
    <>
      <Slab width={layout.total + 3} depth={w * 2.6} edge="#2F8DF0" />
      {Array.from({ length: view.capacity }, (_, i) => (
        <group key={`slot-${i}`} position={[layout.x(i), 0.012, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[slotW, slotW]} />
            <meshBasicMaterial color="#2F8DF0" transparent opacity={0.07} toneMapped={false} depthWrite={false} />
          </mesh>
          <lineSegments rotation={[-Math.PI / 2, 0, 0]}>
            <edgesGeometry args={[new THREE.PlaneGeometry(slotW, slotW)]} />
            <lineBasicMaterial color="#2F8DF0" transparent opacity={0.35} toneMapped={false} />
          </lineSegments>
        </group>
      ))}
      {view.cells.map((v, i) =>
        v === null ? null : (
          <ValueBlock
            key={view.ids ? `id-${view.ids[i]}` : `cell-${i}`}
            value={v}
            pos={[layout.x(i), 0.02, 0]}
            size={[w, w, w]}
            look={view.tones[i] ? TONE[view.tones[i]] : LOOK.idle}
            lambda={12}
          />
        ),
      )}
      {Array.from({ length: view.capacity }, (_, i) => (
        <Tag key={`idx-${i}`} position={[layout.x(i), 0.02, w * 0.95]}>
          <span className="text-zinc-500">[{i}]</span>
        </Tag>
      ))}
      {view.ptrs.map((p) => {
        const k = stacks.get(p.index) ?? 0
        stacks.set(p.index, k + 1)
        return <Marker key={p.label.split(' ')[0]} pos={[layout.x(Math.min(Math.max(p.index, 0), view.capacity - 1)), w * 1.25 + k * w * 0.95, 0]} color={p.color} label={p.label} />
      })}
      <Tag position={[-(layout.total + 3) / 2 + 1.6, -0.02, w * 1.7]}>
        <span className="text-zinc-400">len = {view.cells.length} · capacity {view.capacity}</span>
      </Tag>
    </>
  )
}
