import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { QuadraticBezierLine, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import type { SceneProps } from '../../../lessons/types'
import type { LLView, PtrName } from '../../../engines/algorithms/linkedlists/reverse'
import { damp } from '../../../engines/visualization/layout'
import { numberTexture } from '../numberTexture'
import { Marker, Slab, Tag } from '../primitives'
import { metal, n as neutral } from '../../../theme/scene'

export const LL = { pitch: 2.9, vw: 1.1, pw: 0.5, h: 0.9, d: 0.9, py: 0.45 }
export const llX = (i: number, n: number) => (i - (n - 1) / 2) * LL.pitch

const PTR_COLOR: Record<PtrName, string> = { head: '#9b8cff', prev: '#2ee59d', curr: '#ffb020', nxt: '#2F8DF0' }
const PRIORITY: PtrName[] = ['curr', 'nxt', 'prev', 'head']

const NODE = {
  idle: { c: '#6f7a8c', e: '#000000', g: 0 },
  curr: { c: '#ffb020', e: '#ff9a00', g: 0.5 },
  done: { c: '#2ee59d', e: '#12c97f', g: 0.3 },
  hot: { c: '#2F8DF0', e: '#0878E8', g: 0.6 },
}

function NodeBox({ x, value, state }: { x: number; value: number; state: keyof typeof NODE }) {
  const m1 = useRef<THREE.MeshPhysicalMaterial>(null)
  const m2 = useRef<THREE.MeshPhysicalMaterial>(null)
  const tex = useMemo(() => numberTexture(value), [value])
  const t = NODE[state]
  const col = useMemo(() => new THREE.Color(t.c), [t.c])
  const em = useMemo(() => new THREE.Color(t.e).multiplyScalar(t.g), [t.e, t.g])
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-14 * Math.min(dt, 0.05))
    for (const m of [m1.current, m2.current]) {
      m?.color.lerp(col, k)
      m?.emissive.lerp(em, k)
    }
  })
  return (
    <group position={[x, LL.h / 2, 0]}>
      <group position={[-LL.pw / 2, 0, 0]}>
        <RoundedBox args={[LL.vw, LL.h, LL.d]} radius={0.06} smoothness={4} castShadow receiveShadow>
          <meshPhysicalMaterial ref={m1} color={t.c} metalness={metal(0.55)} roughness={0.34} clearcoat={0.7} />
        </RoundedBox>
        <mesh position={[0, 0, LL.d / 2 + 0.004]}>
          <planeGeometry args={[0.72, 0.72]} />
          <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      </group>
      <group position={[LL.vw / 2 - LL.pw / 2 + LL.pw / 2 + 0.0, 0, 0]}>
        <RoundedBox args={[LL.pw, LL.h * 0.86, LL.d * 0.86]} radius={0.05} smoothness={3} castShadow>
          <meshPhysicalMaterial ref={m2} color={t.c} metalness={metal(0.7)} roughness={0.4} />
        </RoundedBox>
        <mesh position={[0, 0, LL.d * 0.43 + 0.004]}>
          <circleGeometry args={[0.07, 16]} />
          <meshBasicMaterial color={neutral('#07080a')} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

/**
 * One next-pointer. `to` is a node index or null. The arrow's endpoint glides to
 * its new target, so a rewrite is visible as the arrow swinging around.
 */
function Arrow({ from, to, n, hot }: { from: number; to: number | null; n: number; hot: boolean }) {
  const line = useRef<any>(null)
  const head = useRef<THREE.Mesh>(null)
  const cur = useRef({ ti: to ?? from + 1, nul: to === null ? 1 : 0 })
  const colA = useRef(new THREE.Color('#2F8DF0'))
  const hotC = useMemo(() => new THREE.Color('#ffb020'), [])
  const idleC = useMemo(() => new THREE.Color('#2F8DF0'), [])
  const s = useMemo(() => new THREE.Vector3(), [])
  const e = useMemo(() => new THREE.Vector3(), [])
  const m = useMemo(() => new THREE.Vector3(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const dir = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, dt) => {
    const d0 = Math.min(dt, 0.05)
    const c = cur.current
    c.ti = damp(c.ti, to ?? from + 1, 7, d0)
    c.nul = damp(c.nul, to === null ? 1 : 0, 9, d0)
    const dd = c.ti - from
    const b = Math.min(Math.max(0.5 - dd, 0), 1) * (1 - c.nul)
    const sx = llX(from, n) + LL.pw / 2 + LL.vw / 2 - 0.0
    const sy = LL.py * (1 - b) + LL.h * 1.0 * b
    let ex = llX(c.ti, n) - (LL.vw + LL.pw) / 2 + LL.pw / 2 - 0.25 - 0.0 * b
    ex = ex * (1 - b) + (llX(c.ti, n) - LL.pw / 2) * b
    let ey = LL.py * (1 - b) + (LL.h + 0.08) * b
    // Null: short stub down and to the right.
    const nx = sx + 0.9
    const ny = -0.45
    ex = ex * (1 - c.nul) + nx * c.nul
    ey = ey * (1 - c.nul) + ny * c.nul
    const lift = (0.12 * (1 - b) + (0.9 + 0.5 * Math.abs(dd)) * b) * (1 - c.nul)
    s.set(sx, sy, 0)
    e.set(ex, ey, 0)
    m.set((sx + ex) / 2, (sy + ey) / 2 + 2 * lift, 0)
    line.current?.setPoints?.(s, e, m)
    if (head.current) {
      dir.copy(e).sub(m)
      if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0)
      dir.normalize()
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
      head.current.quaternion.copy(q)
      head.current.position.copy(e).addScaledVector(dir, -0.16)
    }
    colA.current.lerp(hot ? hotC : idleC, 1 - Math.exp(-14 * d0))
    if (line.current?.material) line.current.material.color.copy(colA.current)
    if (head.current) (head.current.material as THREE.MeshBasicMaterial).color.copy(colA.current)
  })

  return (
    <>
      <QuadraticBezierLine ref={line} start={[0, 0, 0]} end={[1, 0, 0]} mid={[0.5, 0.5, 0]} lineWidth={3.2} color="#2F8DF0" />
      <mesh ref={head}>
        <coneGeometry args={[0.12, 0.32, 16]} />
        <meshBasicMaterial color="#2F8DF0" toneMapped={false} />
      </mesh>
    </>
  )
}

export function LinkedListScene({ view }: SceneProps<LLView>) {
  const { nodes, ptrs, hot } = view
  const n = nodes.length
  const X = (i: number) => llX(i, n)

  // Nodes that make up the already-reversed chain (everything reachable from prev).
  const reversed = useMemo(() => {
    const set = new Set<number>()
    let p = ptrs.prev
    while (p !== null && p !== undefined && !set.has(p)) {
      set.add(p)
      p = nodes[p].next
    }
    return set
  }, [nodes, ptrs.prev])

  // One marker per target; all variable names that refer to the same node share it.
  const groups = useMemo(() => {
    const g = new Map<string, PtrName[]>()
    for (const name of ['head', 'prev', 'curr', 'nxt'] as PtrName[]) {
      const v = ptrs[name]
      if (v === undefined) continue
      const key = v === null ? (name === 'prev' || name === 'head' ? 'L' : 'R') : String(v)
      g.set(key, [...(g.get(key) ?? []), name])
    }
    return [...g.entries()]
  }, [ptrs])

  const slabW = (n + 2) * LL.pitch + 1

  return (
    <>
      <Slab width={slabW} depth={3.2} edge="#2F8DF0" />
      {/* None terminals */}
      {(['L', 'R'] as const).map((k) => (
        <group key={k} position={[k === 'L' ? X(-1) : X(n), 0, 0]}>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[1.0, 0.4, 0.8]} />
            <meshStandardMaterial color={neutral('#1a1e26')} metalness={metal(0.8)} roughness={0.5} transparent opacity={0.9} />
          </mesh>
          <Tag position={[0, 0.2, 0.5]}>None</Tag>
        </group>
      ))}

      {nodes.map((nd) => (
        <NodeBox
          key={nd.id}
          x={X(nd.id)}
          value={nd.val}
          state={hot === nd.id ? 'hot' : ptrs.curr === nd.id ? 'curr' : reversed.has(nd.id) ? 'done' : 'idle'}
        />
      ))}
      {nodes.map((nd) => (
        <Arrow key={nd.id} from={nd.id} to={nd.next} n={n} hot={hot === nd.id} />
      ))}

      {groups.map(([key, names]) => {
        const label = names.join(' · ')
        const color = PTR_COLOR[PRIORITY.find((p) => names.includes(p)) as PtrName]
        const x = key === 'L' ? X(-1) : key === 'R' ? X(n) : X(Number(key)) - LL.pw / 2
        const y = key === 'L' || key === 'R' ? 0.5 : LL.h + 1.45
        return <Marker key={key} pos={[x, y, 0]} color={color} label={label} />
      })}
    </>
  )
}
