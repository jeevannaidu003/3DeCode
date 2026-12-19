import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { ORANGE } from '../../theme/scene'
import { damp, type BoardLayout } from '../../engines/visualization/layout'

interface Props {
  layout: BoardLayout
  /** The two slot indices being compared/swapped, or [] to hide. */
  focus: number[]
  mode: 'compare' | 'swap' | 'nosw' | 'none'
}

const COLORS = {
  compare: new THREE.Color('#ffb020'),
  swap: new THREE.Color(ORANGE),
  nosw: new THREE.Color('#b9c6de'),
  none: new THREE.Color('#ffb020'),
}

/**
 * Two comparison markers (j and j+1) that hover over the slots under
 * test, a bracket joining them, and glowing rings on the platform.
 * They follow SLOTS, not blocks: after a swap the markers stay put
 * while the blocks beneath them trade places.
 */
export function Indicators({ layout, focus, mode }: Props) {
  const a = useRef<THREE.Group>(null)
  const b = useRef<THREE.Group>(null)
  const bar = useRef<THREE.Mesh>(null)
  const ringA = useRef<THREE.Mesh>(null)
  const ringB = useRef<THREE.Mesh>(null)
  const matA = useRef<THREE.MeshBasicMaterial>(null)
  const matB = useRef<THREE.MeshBasicMaterial>(null)
  const matBar = useRef<THREE.MeshBasicMaterial>(null)
  const matRingA = useRef<THREE.MeshBasicMaterial>(null)
  const matRingB = useRef<THREE.MeshBasicMaterial>(null)
  const light = useRef<THREE.PointLight>(null)

  const s = useRef({ xa: 0, xb: 0, vis: 0, init: false })
  const y = layout.hMax + layout.w * 0.95
  const visible = focus.length === 2

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    const st = s.current
    if (visible) {
      const ta = layout.x(focus[0])
      const tb = layout.x(focus[1])
      if (!st.init) {
        st.xa = ta
        st.xb = tb
        st.init = true
      }
      st.xa = damp(st.xa, ta, 16, d)
      st.xb = damp(st.xb, tb, 16, d)
    }
    st.vis = damp(st.vis, visible ? 1 : 0, 14, d)
    if (!visible && st.vis < 0.02) st.init = false

    const v = st.vis
    const col = COLORS[mode]
    for (const m of [matA, matB, matBar, matRingA, matRingB]) {
      if (m.current) {
        m.current.color.lerp(col, 1 - Math.exp(-16 * d))
        m.current.opacity = m.current === matRingA.current || m.current === matRingB.current ? 0.9 * v : v
      }
    }
    if (a.current) {
      a.current.position.set(st.xa, y, 0)
      a.current.scale.setScalar(Math.max(v, 0.001))
    }
    if (b.current) {
      b.current.position.set(st.xb, y, 0)
      b.current.scale.setScalar(Math.max(v, 0.001))
    }
    if (bar.current) {
      bar.current.position.set((st.xa + st.xb) / 2, y + layout.w * 0.42, 0)
      bar.current.scale.set(Math.max(Math.abs(st.xb - st.xa), 0.001), 1, 1)
      bar.current.visible = v > 0.02
    }
    if (ringA.current) {
      ringA.current.position.set(st.xa, 0.045, 0)
      ringA.current.scale.setScalar(Math.max(v, 0.001))
    }
    if (ringB.current) {
      ringB.current.position.set(st.xb, 0.045, 0)
      ringB.current.scale.setScalar(Math.max(v, 0.001))
    }
    if (light.current) {
      light.current.position.set((st.xa + st.xb) / 2, y + 1.2, layout.depth * 1.4)
      light.current.intensity = 14 * v
      light.current.color.lerp(col, 1 - Math.exp(-16 * d))
    }
  })

  const r = layout.w * 0.2
  const coneH = layout.w * 0.55
  const tag = (text: string) => (
    <Html center position={[0, coneH * 0.95 + 0.05, 0]} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
      <span className="font-mono text-[11px] font-semibold tracking-wide px-1.5 py-0.5 rounded bg-lab-900/90 border border-line-strong text-zinc-100 whitespace-nowrap">
        {text}
      </span>
    </Html>
  )

  return (
    <>
      <group ref={a}>
        <mesh rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[r, coneH, 24]} />
          <meshBasicMaterial ref={matA} transparent toneMapped={false} />
        </mesh>
        {visible && tag('j')}
      </group>
      <group ref={b}>
        <mesh rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[r, coneH, 24]} />
          <meshBasicMaterial ref={matB} transparent toneMapped={false} />
        </mesh>
        {visible && tag('j+1')}
      </group>
      <mesh ref={bar}>
        <boxGeometry args={[1, 0.035, 0.035]} />
        <meshBasicMaterial ref={matBar} transparent toneMapped={false} />
      </mesh>
      <mesh ref={ringA} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[layout.w * 0.62, layout.w * 0.7, 48]} />
        <meshBasicMaterial ref={matRingA} transparent toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ringB} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[layout.w * 0.62, layout.w * 0.7, 48]} />
        <meshBasicMaterial ref={matRingB} transparent toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <pointLight ref={light} distance={9} decay={2} />
    </>
  )
}
