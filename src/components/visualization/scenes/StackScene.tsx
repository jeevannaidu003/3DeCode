import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { SceneProps } from '../../../lessons/types'
import type { Item } from '../../../engines/algorithms/stacks/stack'
import type { StackView } from '../../../engines/algorithms/stacks/stack'
import { LOOK, Marker, Slab, Tag, ValueBlock } from '../primitives'
import { metal, n as neutral } from '../../../theme/scene'

export const STACK = { w: 2.0, h: 0.66, gap: 0.05, depth: 1.7, minSlots: 8 }
const slotY = (i: number) => i * (STACK.h + STACK.gap)
export const stackSlots = (maxSize: number) => Math.max(STACK.minSlots, maxSize + 1)

/** Block that rose out of the stack on pop: lifts and fades, then stays invisible. */
function Departing({ item, from, rise }: { item: Item; from: number; rise: number }) {
  return (
    <ValueBlock
      key={`dep-${item.id}`}
      value={item.value}
      pos={[0, from + rise, 0]}
      from={[0, from, 0]}
      size={[STACK.w, STACK.h, STACK.depth]}
      look={{ ...LOOK.active, opacity: 0 }}
      startOpacity={1}
      lambda={5}
    />
  )
}

function Rim({ bad, slots }: { bad: boolean; slots: number }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const c = useRef(new THREE.Color('#2a3a4a'))
  const good = useRef(new THREE.Color('#2F8DF0'))
  const red = useRef(new THREE.Color('#ff5470'))
  useFrame((_, dt) => {
    c.current.lerp(bad ? red.current : good.current, 1 - Math.exp(-12 * Math.min(dt, 0.05)))
    mat.current?.color.copy(c.current)
  })
  const H = slots * (STACK.h + STACK.gap)
  return (
    <>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (STACK.w / 2 + 0.16), H / 2, 0]} castShadow>
          <boxGeometry args={[0.12, H, STACK.depth + 0.3]} />
          <meshStandardMaterial color={neutral('#2f3644')} metalness={metal(0.9)} roughness={0.32} envMapIntensity={1.4} />
        </mesh>
      ))}
      <mesh position={[0, H / 2, -STACK.depth / 2 - 0.1]}>
        <boxGeometry args={[STACK.w + 0.44, H, 0.06]} />
        <meshStandardMaterial color={neutral('#10131a')} metalness={metal(0.8)} roughness={0.5} transparent opacity={0.75} />
      </mesh>
      {/* top rim glow */}
      <mesh position={[0, H, STACK.depth / 2 + 0.15]}>
        <boxGeometry args={[STACK.w + 0.44, 0.04, 0.04]} />
        <meshBasicMaterial ref={mat} color="#2F8DF0" toneMapped={false} />
      </mesh>
    </>
  )
}

export function StackScene({ view }: SceneProps<StackView>) {
  const { items, op, incoming, popped, peeked, maxSize } = view
  const slots = stackSlots(maxSize)
  const W = STACK.w + 0.44
  const topIdx = items.length - 1

  return (
    <>
      <Slab width={W + 2.2} depth={STACK.depth + 1.6} edge="#2F8DF0" />
      <Rim bad={op === 'underflow'} slots={slots} />

      {items.map((it, i) => (
        <ValueBlock
          key={it.id}
          value={it.value}
          pos={[0, slotY(i), 0]}
          from={[0, slotY(slots) + 1.4, 0]}
          size={[STACK.w, STACK.h, STACK.depth]}
          look={peeked === it.id ? LOOK.good : op === 'push' && i === topIdx ? LOOK.info : LOOK.idle}
          lambda={9}
        />
      ))}

      {op === 'pop' && popped && <Departing key={`pop-${popped.id}`} item={popped} from={slotY(items.length)} rise={slots * (STACK.h + STACK.gap) + 0.8} />}

      {op === 'call-push' && incoming !== null && (
        <ValueBlock
          key={`in-${incoming}-${items.length}`}
          value={incoming}
          pos={[0, slotY(slots) + 1.2, 0]}
          size={[STACK.w, STACK.h, STACK.depth]}
          look={{ ...LOOK.info, opacity: 0.7 }}
        />
      )}

      <Marker
        pos={[-STACK.w / 2 - 0.5, items.length ? slotY(topIdx) + STACK.h / 2 : 0.3, 0]}
        color={op === 'underflow' ? '#ff5470' : '#ffb020'}
        label={items.length ? `top → items[${topIdx}]` : 'top (empty)'}
        dir="right"
      />
      <Tag position={[0, -0.55, STACK.depth + 0.9]} tone={op === 'underflow' ? 'bad' : 'default'}>
        {items.length} item{items.length === 1 ? '' : 's'} {op === 'underflow' ? '· underflow' : ''}
      </Tag>
    </>
  )
}

