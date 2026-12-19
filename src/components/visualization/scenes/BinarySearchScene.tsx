import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { SceneProps } from '../../../lessons/types'
import type { BSView } from '../../../engines/algorithms/searching/binarySearch'
import { boardLayout, damp } from '../../../engines/visualization/layout'
import { LOOK, Marker, Slab, Tag, ValueBlock, type Look } from '../primitives'

/** The translucent glass slab that marks the live search window [low..high]. */
function Window({ x0, x1, h, depth, visible }: { x0: number; x1: number; h: number; depth: number; visible: boolean }) {
  const m = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const cur = useRef({ a: x0, b: x1, v: visible ? 1 : 0, init: false })
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    const c = cur.current
    if (!c.init) {
      c.a = x0
      c.b = x1
      c.init = true
    }
    c.a = damp(c.a, x0, 10, d)
    c.b = damp(c.b, x1, 10, d)
    c.v = damp(c.v, visible ? 1 : 0, 10, d)
    if (m.current) {
      m.current.position.set((c.a + c.b) / 2, h / 2, 0)
      m.current.scale.set(Math.max(c.b - c.a, 0.01), 1, 1)
      m.current.visible = c.v > 0.02
    }
    if (mat.current) mat.current.opacity = 0.13 * c.v
  })
  return (
    <mesh ref={m}>
      <boxGeometry args={[1, h, depth * 1.35]} />
      <meshBasicMaterial ref={mat} color="#2F8DF0" transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

export function BinarySearchScene({ view }: SceneProps<BSView>) {
  const layout = useMemo(() => boardLayout(view.arr), [view.arr])
  const { arr, low, high, mid, found, missed } = view
  const n = arr.length
  const slabW = layout.total + 3
  const tall = layout.hMax
  const windowOpen = low !== null && high !== null && low <= high && found === null

  const lookFor = (i: number): Look => {
    if (found === i) return LOOK.good
    if (low === null || high === null) return LOOK.idle
    if (missed) return LOOK.muted
    if (i < low || i > high) return LOOK.muted
    if (i === mid) return LOOK.active
    return LOOK.idle
  }

  // When low and high coincide, nudge the markers apart so both stay readable.
  const same = low !== null && low === high
  const off = layout.w * 0.28
  const markY = tall + layout.w * 0.5

  return (
    <>
      <Slab width={slabW} depth={layout.depth * 3} edge="#2F8DF0" />
      {arr.map((v, i) => (
        <ValueBlock
          key={i}
          value={v}
          pos={[layout.x(i), 0, 0]}
          size={[layout.w, layout.height(v), layout.depth]}
          look={lookFor(i)}
          lambda={12}
        />
      ))}
      {arr.map((_, i) => (
        <Tag key={i} position={[layout.x(i), 0.02, layout.depth * 1.25]}>
          <span className="text-zinc-500">[{i}]</span>
        </Tag>
      ))}

      <Window
        x0={windowOpen ? layout.x(low!) - layout.pitch / 2 + (layout.pitch - layout.w) / 2 : 0}
        x1={windowOpen ? layout.x(high!) + layout.pitch / 2 - (layout.pitch - layout.w) / 2 : 0}
        h={tall * 1.25}
        depth={layout.depth}
        visible={windowOpen}
      />

      <Marker
        pos={[(low !== null ? layout.x(Math.min(Math.max(low, 0), n - 1)) + (low > n - 1 ? layout.pitch : 0) : 0) - (same ? off : 0), markY, 0]}
        color="#2F8DF0"
        label={low === null ? 'low' : `low = ${low}`}
        visible={low !== null}
      />
      <Marker
        pos={[(high !== null ? layout.x(Math.min(Math.max(high, 0), n - 1)) - (high < 0 ? layout.pitch : 0) : 0) + (same ? off : 0), markY, 0]}
        color="#9b8cff"
        label={high === null ? 'high' : `high = ${high}`}
        visible={high !== null}
      />
      <Marker
        pos={[mid !== null ? layout.x(mid) : 0, markY + layout.w * 1.05, 0]}
        color={found !== null ? '#2ee59d' : '#ffb020'}
        label={mid === null ? 'mid' : `mid = ${mid}`}
        visible={mid !== null}
      />

      <Tag position={[-slabW / 2 + 1.3, tall + layout.w * 2.2, 0]} tone={found !== null ? 'good' : missed ? 'bad' : 'warn'}>
        target = {view.target}
        {found !== null ? `  found at [${found}]` : missed ? '  not found' : ''}
      </Tag>
    </>
  )
}
