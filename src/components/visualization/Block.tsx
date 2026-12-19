import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { damp, easeInOut } from '../../engines/visualization/layout'
import { numberTexture } from './numberTexture'
import { ORANGE } from '../../theme/scene'
import { currentTheme, useTheme } from '../../theme/theme'
import { metal } from '../../theme/scene'

export type BlockStatus = 'idle' | 'compare' | 'swap' | 'nosw' | 'sorted' | 'dim' | 'window'

export const PALETTE: Record<BlockStatus, { color: string; emissive: string; glow: number }> = {
  idle: { color: '#6f7a8c', emissive: '#000000', glow: 0 },
  compare: { color: '#ffb020', emissive: '#ff9a00', glow: 0.55 },
  swap: { color: ORANGE, emissive: '#E8590C', glow: 0.7 },
  nosw: { color: '#b9c6de', emissive: '#7f93b8', glow: 0.3 },
  sorted: { color: '#2ee59d', emissive: '#12c97f', glow: 0.4 },
  dim: { color: '#2b313c', emissive: '#000000', glow: 0 },
  window: { color: '#6FA8FF', emissive: '#2F8DF0', glow: 0.45 },
}
const PALETTE_DARK = { ...PALETTE }
const PALETTE_LIGHT_OVERRIDE = {
  idle: { color: '#8795AB', emissive: '#000000', glow: 0 },
  compare: { color: '#F59E0B', emissive: '#F59E0B', glow: 0.18 },
  swap: { color: ORANGE, emissive: '#E8590C', glow: 0.18 },
  nosw: { color: '#9FB0CC', emissive: '#7f93b8', glow: 0.1 },
  sorted: { color: '#22A559', emissive: '#16A34A', glow: 0.15 },
  dim: { color: '#C3CEDD', emissive: '#000000', glow: 0 },
  window: { color: '#5B8DEF', emissive: '#2F8DF0', glow: 0.15 },
}
const syncPalette = () => Object.assign(PALETTE, currentTheme() === 'dark' ? PALETTE_DARK : PALETTE_LIGHT_OVERRIDE)
useTheme.subscribe(syncPalette)
syncPalette()

interface Props {
  value: number
  w: number
  h: number
  depth: number
  targetX: number
  status: BlockStatus
  /** Seconds a slide takes; derived from playback speed. */
  duration: number
}

/**
 * One physical block. Its slot (targetX) comes from the execution trace;
 * this component only interpolates toward it. Blocks that pass each other
 * swing on opposite sides (front/back) and lift, so a swap reads as a
 * real exchange rather than two meshes clipping through one another.
 */
export function Block({ value, w, h, depth, targetX, status, duration }: Props) {
  const group = useRef<THREE.Group>(null)
  const mat = useRef<THREE.MeshPhysicalMaterial>(null)
  const tex = useMemo(() => numberTexture(value), [value])

  const anim = useRef({
    x: targetX,
    startX: targetX,
    targetX,
    t: 1,
    dur: duration,
    dir: 0,
    y: 0,
    z: 0,
  })

  useEffect(() => {
    const a = anim.current
    if (targetX === a.targetX) return
    a.startX = a.x
    a.targetX = targetX
    a.dir = Math.sign(targetX - a.x)
    a.t = 0
    a.dur = duration
  }, [targetX, duration])

  const palette = PALETTE[status]
  const targetColor = useMemo(() => new THREE.Color(palette.color), [palette.color])
  const targetEmissive = useMemo(
    () => new THREE.Color(palette.emissive).multiplyScalar(palette.glow),
    [palette.emissive, palette.glow],
  )

  useFrame((_, dt) => {
    const a = anim.current
    const g = group.current
    const m = mat.current
    if (!g || !m) return
    const d = Math.min(dt, 0.05)

    if (a.t < 1) a.t = Math.min(1, a.t + d / Math.max(a.dur, 0.05))
    const e = easeInOut(a.t)
    a.x = a.startX + (a.targetX - a.startX) * e

    // Right-movers swing to the front, left-movers to the back.
    const arc = Math.sin(Math.PI * a.t)
    const targetZ = a.t < 1 ? a.dir * arc * depth * 0.95 : 0
    const targetY = a.t < 1 ? arc * h * 0.55 : 0
    a.z = damp(a.z, targetZ, 22, d)
    a.y = damp(a.y, targetY, 22, d)

    g.position.set(a.x, h / 2 + a.y, a.z)

    const k = 1 - Math.exp(-14 * d)
    m.color.lerp(targetColor, k)
    m.emissive.lerp(targetEmissive, k)
  })

  const label = w * 0.74

  return (
    <group ref={group} position={[targetX, h / 2, 0]}>
      <RoundedBox args={[w, h, depth]} radius={w * 0.07} smoothness={4} castShadow receiveShadow>
        <meshPhysicalMaterial
          ref={mat}
          color={palette.color}
          metalness={metal(0.55)}
          roughness={0.34}
          clearcoat={0.7}
          clearcoatRoughness={0.25}
          envMapIntensity={1.1}
        />
      </RoundedBox>
      {/* front face label */}
      <mesh position={[0, 0, depth / 2 + 0.004]}>
        <planeGeometry args={[label, label]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      {/* top face label */}
      <mesh position={[0, h / 2 + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[label, label]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  )
}
