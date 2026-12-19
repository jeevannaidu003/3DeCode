import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { damp, type BoardLayout } from '../../engines/visualization/layout'
import { metal, n as neutral } from '../../theme/scene'

const pads = () => ({ idle: new THREE.Color(neutral('#12151b')), sorted: new THREE.Color(neutral('#0f3a2b')), focus: new THREE.Color(neutral('#4a3207')) })

function Pad({ x, layout, sorted, focused }: { x: number; layout: BoardLayout; sorted: boolean; focused: boolean }) {
  const P = useMemo(pads, [])
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const edge = useRef<THREE.MeshBasicMaterial>(null)
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    const target = sorted ? P.sorted : focused ? P.focus : P.idle
    mat.current?.color.lerp(target, 1 - Math.exp(-12 * d))
    if (edge.current) {
      const t = sorted ? new THREE.Color('#2ee59d') : focused ? new THREE.Color('#ffb020') : new THREE.Color(neutral('#2a303c'))
      edge.current.color.lerp(t, 1 - Math.exp(-12 * d))
    }
  })
  const pw = layout.w * 1.12
  const pd = layout.depth * 1.25
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[pw, 0.04, pd]} />
        <meshStandardMaterial ref={mat} color={neutral('#12151b')} metalness={metal(0.8)} roughness={0.45} />
      </mesh>
      {/* front glow edge */}
      <mesh position={[0, 0.045, pd / 2]}>
        <boxGeometry args={[pw, 0.012, 0.02]} />
        <meshBasicMaterial ref={edge} color={neutral('#2a303c')} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function Platform({ layout, sortedFrom, focus }: { layout: BoardLayout; sortedFrom: number; focus: number[] }) {
  const { n, total, depth, w, pitch, hMax } = layout
  const slabW = total + 3.2
  const slabD = depth * 3.1

  const wall = useRef<THREE.Mesh>(null)
  const wallMat = useRef<THREE.MeshBasicMaterial>(null)
  const ws = useRef({ x: 0, vis: 0, init: false })
  const wallVisible = sortedFrom > 0 && sortedFrom < n

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    const st = ws.current
    const tx = layout.x(sortedFrom) - pitch / 2
    if (!st.init) {
      st.x = tx
      st.init = true
    }
    st.x = damp(st.x, tx, 10, d)
    st.vis = damp(st.vis, wallVisible ? 1 : 0, 10, d)
    if (wall.current) {
      wall.current.position.set(st.x, hMax * 0.7, 0)
      wall.current.visible = st.vis > 0.02
    }
    if (wallMat.current) wallMat.current.opacity = 0.28 * st.vis
  })

  return (
    <group>
      {/* base slab */}
      <mesh position={[0, -0.3, 0]} receiveShadow castShadow>
        <boxGeometry args={[slabW, 0.6, slabD]} />
        <meshStandardMaterial color={neutral('#2a303c')} metalness={metal(0.9)} roughness={0.3} envMapIntensity={1.6} />
      </mesh>
      {/* inset top plate */}
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <boxGeometry args={[slabW - 0.5, 0.02, slabD - 0.5]} />
        <meshStandardMaterial color={neutral('#151921')} metalness={metal(0.85)} roughness={0.42} envMapIntensity={1.2} />
      </mesh>
      {/* front trim */}
      <mesh position={[0, -0.02, slabD / 2 + 0.005]}>
        <boxGeometry args={[slabW, 0.03, 0.03]} />
        <meshBasicMaterial color="#2F8DF0" toneMapped={false} />
      </mesh>
      {/* side end caps */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (slabW / 2 - 0.12), 0.18, 0]} castShadow>
          <boxGeometry args={[0.24, 0.36, slabD - 0.2]} />
          <meshStandardMaterial color={neutral('#2f3644')} metalness={metal(0.9)} roughness={0.32} envMapIntensity={1.4} />
        </mesh>
      ))}

      {Array.from({ length: n }, (_, i) => (
        <Pad key={i} x={layout.x(i)} layout={layout} sorted={i >= sortedFrom} focused={focus.includes(i)} />
      ))}

      {/* index labels printed on the plate in front of each slot */}
      {Array.from({ length: n }, (_, i) => (
        <Html key={i} center position={[layout.x(i), 0.06, depth * 1.12 + w * 0.12]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <span className="font-mono text-[10px] text-zinc-500 select-none">[{i}]</span>
        </Html>
      ))}

      {/* sorted-region boundary */}
      <mesh ref={wall} visible={false}>
        <boxGeometry args={[0.05, hMax * 1.5, depth * 1.9]} />
        <meshBasicMaterial ref={wallMat} color="#2ee59d" transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  )
}
