import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { SceneProps } from '../../../lessons/types'
import type { QueueView } from '../../../engines/algorithms/queues/queue'
import { LOOK, Marker, Slab, Tag, ValueBlock } from '../primitives'
import { metal, n as neutral } from '../../../theme/scene'

export const QUEUE = { w: 1.5, h: 1.1, depth: 1.5, pitch: 1.9, minSlots: 7 }
export const queueSlots = (maxSize: number) => Math.max(QUEUE.minSlots, maxSize + 1)

function Rollers({ count, spin }: { count: number; spin: React.MutableRefObject<number> }) {
  const g = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    const speed = spin.current > 0 ? 7 : 0
    spin.current = Math.max(0, spin.current - dt)
    g.current?.children.forEach((c) => (c.rotation.x += speed * dt))
  })
  return (
    <group ref={g}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} position={[(i - (count - 1) / 2) * 0.55, -0.13, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, QUEUE.depth + 0.5, 16]} />
          <meshStandardMaterial color="#586274" metalness={metal(0.95)} roughness={0.28} envMapIntensity={1.5} />
        </mesh>
      ))}
    </group>
  )
}

export function QueueScene({ view, duration }: SceneProps<QueueView>) {
  const { items, op, incoming, left, peeked, maxSize } = view
  const slots = queueSlots(maxSize)
  const L = slots * QUEUE.pitch
  const x = (i: number) => -L / 2 + QUEUE.pitch / 2 + i * QUEUE.pitch
  const spin = useRef(0)
  useEffect(() => {
    if (op === 'enqueue' || op === 'dequeue') spin.current = Math.max(duration, 0.4)
  }, [view, op, duration])
  const rollerCount = Math.round(L / 0.55)

  return (
    <>
      <Slab width={L + 2} depth={QUEUE.depth + 1.2} y={-0.28} thickness={0.35} edge="#ffb020" />
      <Rollers count={rollerCount} spin={spin} />
      {/* side guides */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0.06, s * (QUEUE.depth / 2 + 0.3)]}>
          <boxGeometry args={[L, 0.14, 0.1]} />
          <meshStandardMaterial color={neutral('#323948')} metalness={metal(0.9)} roughness={0.35} />
        </mesh>
      ))}

      {items.map((it, i) => (
        <ValueBlock
          key={it.id}
          value={it.value}
          pos={[x(i), 0, 0]}
          from={[L / 2 + 2.2, 0, 0]}
          size={[QUEUE.w, QUEUE.h, QUEUE.depth]}
          look={peeked === it.id ? LOOK.good : op === 'enqueue' && i === items.length - 1 ? LOOK.info : LOOK.idle}
          lambda={7}
        />
      ))}

      {op === 'dequeue' && left && (
        <ValueBlock
          key={`left-${left.id}`}
          value={left.value}
          pos={[-L / 2 - 3, 0, 0]}
          from={[x(0), 0, 0]}
          size={[QUEUE.w, QUEUE.h, QUEUE.depth]}
          look={{ ...LOOK.active, opacity: 0 }}
          startOpacity={1}
          lambda={4}
        />
      )}
      {op === 'call-enqueue' && incoming !== null && (
        <ValueBlock
          key={`in-${incoming}-${items.length}`}
          value={incoming}
          pos={[L / 2 + 1.6, 0, 0]}
          size={[QUEUE.w, QUEUE.h, QUEUE.depth]}
          look={{ ...LOOK.info, opacity: 0.7 }}
        />
      )}

      <Marker pos={[x(0), QUEUE.h + 0.9, 0]} color={op === 'underflow' ? '#ff5470' : '#2F8DF0'} label="front" visible={items.length > 0 || op === 'underflow'} />
      <Marker pos={[x(Math.max(items.length - 1, 0)), QUEUE.h + 0.9, 0]} color="#9b8cff" label="rear" visible={items.length > 1} />

      <Tag position={[-L / 2 - 1.4, 0.6, 0]} tone="warn">OUT</Tag>
      <Tag position={[L / 2 + 1.4, 0.6, 0]} tone="warn">IN</Tag>
      <Tag position={[0, -0.8, QUEUE.depth + 0.8]} tone={op === 'underflow' ? 'bad' : 'default'}>
        {items.length} waiting {op === 'underflow' ? '· underflow' : ''}
      </Tag>
    </>
  )
}
