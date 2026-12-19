import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { damp } from '../../engines/visualization/layout'
import { numberTexture } from './numberTexture'
import { BLUE, BLUE_GLOW } from '../../theme/scene'
import { currentTheme, useTheme } from '../../theme/theme'
import { metal, n as neutral } from '../../theme/scene'

export interface Look {
  color: string
  emissive: string
  glow: number
  opacity?: number
}

const LOOK_DARK = {
  idle: { color: '#6f7a8c', emissive: '#000000', glow: 0 },
  active: { color: '#ffb020', emissive: '#ff9a00', glow: 0.55 },
  info: { color: BLUE, emissive: BLUE_GLOW, glow: 0.6 },
  good: { color: '#2ee59d', emissive: '#12c97f', glow: 0.45 },
  bad: { color: '#ff5470', emissive: '#e0203f', glow: 0.55 },
  muted: { color: '#2d3340', emissive: '#000000', glow: 0, opacity: 0.4 },
} satisfies Record<string, Look>

const LOOK_LIGHT = {
  idle: { color: '#8795AB', emissive: '#000000', glow: 0 },
  active: { color: '#F59E0B', emissive: '#F59E0B', glow: 0.18 },
  info: { color: BLUE, emissive: BLUE_GLOW, glow: 0.15 },
  good: { color: '#22A559', emissive: '#16A34A', glow: 0.15 },
  bad: { color: '#E5484D', emissive: '#E5484D', glow: 0.15 },
  muted: { color: '#C3CEDD', emissive: '#000000', glow: 0, opacity: 0.55 },
} satisfies Record<string, Look>

/** Mutated in place when the theme changes; the canvas remounts right after, so every scene reads the new values. */
export const LOOK: typeof LOOK_DARK = { ...LOOK_DARK }
const syncLook = () => Object.assign(LOOK, currentTheme() === 'dark' ? LOOK_DARK : LOOK_LIGHT)
syncLook()
useTheme.subscribe(syncLook)

interface BlockProps {
  value: number | string
  /** Bottom-centre position the block is moving toward. */
  pos: [number, number, number]
  size: [number, number, number]
  look: Look
  /** Absolute position to start from on first mount (makes entrances animate). */
  from?: [number, number, number]
  /** Opacity at first mount when `from` is given. Entering blocks start at 0; leaving blocks start at 1. */
  startOpacity?: number
  lambda?: number
}

/**
 * A numbered metal block that eases toward `pos`. Position, colour and opacity
 * are all damped, so changing props between trace steps animates the change.
 * Which block exists and where it sits is decided by the trace, never here.
 */
export function ValueBlock({ value, pos, size, look, from, startOpacity = 0, lambda = 11 }: BlockProps) {
  const g = useRef<THREE.Group>(null)
  const mat = useRef<THREE.MeshPhysicalMaterial>(null)
  const [w, h, d] = size
  const cur = useRef({ p: new THREE.Vector3(...(from ?? pos)), o: from ? startOpacity : look.opacity ?? 1 })
  const tex = useMemo(() => (typeof value === 'number' ? numberTexture(value) : null), [value])
  const color = useMemo(() => new THREE.Color(look.color), [look.color])
  const emissive = useMemo(() => new THREE.Color(look.emissive).multiplyScalar(look.glow), [look.emissive, look.glow])
  const label = Math.min(w, h) * 0.78
  const opacityT = look.opacity ?? 1

  useFrame((_, dt) => {
    const d0 = Math.min(dt, 0.05)
    const c = cur.current
    c.p.x = damp(c.p.x, pos[0], lambda, d0)
    c.p.y = damp(c.p.y, pos[1], lambda, d0)
    c.p.z = damp(c.p.z, pos[2], lambda, d0)
    c.o = damp(c.o, opacityT, lambda, d0)
    g.current?.position.set(c.p.x, c.p.y + h / 2, c.p.z)
    const m = mat.current
    if (m) {
      const k = 1 - Math.exp(-14 * d0)
      m.color.lerp(color, k)
      m.emissive.lerp(emissive, k)
      m.opacity = c.o
      m.transparent = c.o < 0.995
    }
    if (g.current) g.current.visible = c.o > 0.01
  })

  return (
    <group ref={g} position={from ?? pos}>
      <RoundedBox args={[w, h, d]} radius={Math.min(w, h, d) * 0.07} smoothness={4} castShadow receiveShadow>
        <meshPhysicalMaterial ref={mat} color={look.color} metalness={metal(0.55)} roughness={0.34} clearcoat={0.7} clearcoatRoughness={0.25} />
      </RoundedBox>
      {typeof value === 'number' ? (
        <>
          <mesh position={[0, 0, d / 2 + 0.004]}>
            <planeGeometry args={[label, label]} />
            <meshBasicMaterial map={tex ?? undefined} transparent toneMapped={false} depthWrite={false} />
          </mesh>
          <mesh position={[0, h / 2 + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[Math.min(w, d) * 0.78, Math.min(w, d) * 0.78]} />
            <meshBasicMaterial map={tex ?? undefined} transparent toneMapped={false} depthWrite={false} />
          </mesh>
        </>
      ) : (
        <Html center position={[0, 0, d / 2 + 0.02]} style={{ pointerEvents: 'none' }}>
          <span className="font-mono text-sm font-bold text-zinc-100 select-none">{value}</span>
        </Html>
      )}
    </group>
  )
}

interface MarkerProps {
  /** Tip position (the point the marker indicates). */
  pos: [number, number, number]
  color: string
  label: string
  visible?: boolean
  dir?: 'down' | 'right'
  size?: number
}

/** A glowing cone that points at `pos`, with a name tag. Glides between positions. */
export function Marker({ pos, color, label, visible = true, dir = 'down', size = 0.3 }: MarkerProps) {
  const g = useRef<THREE.Group>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const cur = useRef({ p: new THREE.Vector3(...pos), s: 0 })
  const col = useMemo(() => new THREE.Color(color), [color])
  const coneH = size * 1.9

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    const c = cur.current
    c.p.x = damp(c.p.x, pos[0], 14, d)
    c.p.y = damp(c.p.y, pos[1], 14, d)
    c.p.z = damp(c.p.z, pos[2], 14, d)
    c.s = damp(c.s, visible ? 1 : 0, 14, d)
    if (g.current) {
      // Cone tip sits at pos; body extends away from it.
      const off = dir === 'down' ? [0, coneH / 2, 0] : [-coneH / 2, 0, 0]
      g.current.position.set(c.p.x + off[0], c.p.y + off[1], c.p.z + off[2])
      g.current.scale.setScalar(Math.max(c.s, 0.001))
      g.current.visible = c.s > 0.02
    }
    mat.current?.color.lerp(col, 1 - Math.exp(-14 * d))
  })

  return (
    <group ref={g} position={pos}>
      <mesh rotation={dir === 'down' ? [Math.PI, 0, 0] : [0, 0, -Math.PI / 2]}>
        <coneGeometry args={[size, coneH, 24]} />
        <meshBasicMaterial ref={mat} color={color} toneMapped={false} />
      </mesh>
      <Html
        center
        position={dir === 'down' ? [0, coneH / 2 + 0.28, 0] : [-coneH / 2 - 0.55, 0, 0]}
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <span className="font-mono text-[11px] font-semibold tracking-wide px-1.5 py-0.5 rounded bg-lab-900/90 border border-line-strong text-zinc-100 whitespace-nowrap">
          {label}
        </span>
      </Html>
    </group>
  )
}

/** A flat metal slab with a thin glowing front edge. */
export function Slab({
  width,
  depth,
  y = 0,
  thickness = 0.3,
  edge = '#2F8DF0',
  position = [0, 0, 0],
}: {
  width: number
  depth: number
  y?: number
  thickness?: number
  edge?: string
  position?: [number, number, number]
}) {
  return (
    <group position={position}>
      <mesh position={[0, y - thickness / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[width, thickness, depth]} />
        <meshStandardMaterial color={neutral('#2a303c')} metalness={metal(0.9)} roughness={0.3} envMapIntensity={1.6} />
      </mesh>
      <mesh position={[0, y + 0.004, 0]} receiveShadow>
        <boxGeometry args={[width - 0.3, 0.012, depth - 0.3]} />
        <meshStandardMaterial color={neutral('#151921')} metalness={metal(0.85)} roughness={0.42} envMapIntensity={1.2} />
      </mesh>
      <mesh position={[0, y - thickness / 2, depth / 2 + 0.005]}>
        <boxGeometry args={[width, 0.03, 0.03]} />
        <meshBasicMaterial color={edge} toneMapped={false} />
      </mesh>
    </group>
  )
}

/** Small text tag floating in the scene. */
export function Tag({ position, children, tone = 'default' }: { position: [number, number, number]; children: React.ReactNode; tone?: 'default' | 'warn' | 'bad' | 'good' }) {
  const c = { default: 'text-zinc-200 border-line-strong', warn: 'text-accent-amber border-accent-amber/40', bad: 'text-accent-red border-accent-red/40', good: 'text-accent-green border-accent-green/40' }[tone]
  return (
    <Html center position={position} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <span className={`font-mono text-[11px] px-2 py-0.5 rounded bg-lab-900/85 border whitespace-nowrap ${c}`}>{children}</span>
    </Html>
  )
}
