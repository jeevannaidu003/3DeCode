import { Component, useEffect, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Environment, Grid, Lightformer, OrbitControls } from '@react-three/drei'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { stagePalette } from '../../theme/scene'
import { currentTheme, useTheme } from '../../theme/theme'

/** Phones and tablets (including Android WebView) get a lighter renderer: smaller shadow map, lower pixel ratio. */
const COARSE = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches

export interface Frame {
  /** World-space width and height the camera must fit. */
  width: number
  height: number
  center: [number, number, number]
}

/** Frames the whole scene for any aspect ratio. Re-runs on resize, new frame or `viewKey`. */
function CameraRig({ frame, elevation, viewKey }: { frame: Frame; elevation: number; viewKey: number }) {
  const { camera, size } = useThree()
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null
  const [cx, cy, cz] = frame.center

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / Math.max(size.height, 1)
    const fov = (cam.fov * Math.PI) / 180
    const dW = frame.width / 2 / (Math.tan(fov / 2) * aspect)
    const dH = frame.height / 2 / Math.tan(fov / 2)
    const d = Math.max(dW, dH, 7)
    cam.position.set(cx + d * 0.1, cy + Math.sin(elevation) * d, cz + Math.cos(elevation) * d)
    cam.lookAt(cx, cy, cz)
    if (controls) {
      controls.target.set(cx, cy, cz)
      controls.update()
    }
  }, [camera, controls, size.width, size.height, frame.width, frame.height, cx, cy, cz, elevation, viewKey])

  return null
}

function Stage({ frame, elevation, viewKey, floorY, children }: { frame: Frame; elevation: number; viewKey: number; floorY: number; children: ReactNode }) {
  const half = frame.width / 2 + 4
  const P = stagePalette()
  return (
    <>
      <color attach="background" args={[P.bg]} />
      <fog attach="fog" args={[P.bg, 24, 70]} />

      <ambientLight intensity={P.ambient} />
      <directionalLight
        castShadow
        position={[7, 13, 9]}
        intensity={P.key}
        shadow-mapSize={COARSE ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-half}
        shadow-camera-right={half}
        shadow-camera-top={Math.max(9, frame.height)}
        shadow-camera-bottom={-9}
        shadow-camera-near={1}
        shadow-camera-far={45}
      />
      <spotLight position={[-10, 8, -9]} angle={0.7} penumbra={1} intensity={P.fill} color="#5fb8ff" distance={40} />
      <pointLight position={[10, 3, 6]} intensity={P.warm} color="#ff9a3c" distance={22} />

      <Environment resolution={256} frames={1} environmentIntensity={P.env}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 6]} scale={[14, 3, 1]} color="#dbe7ff" />
        <Lightformer form="rect" intensity={1.4} position={[-8, 3, -2]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} color="#6fb6ff" />
        <Lightformer form="rect" intensity={1.0} position={[8, 2, 0]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} color="#ffb070" />
      </Environment>

      <Grid
        position={[0, floorY, 0]}
        args={[80, 80]}
        cellSize={1}
        cellThickness={0.5}
        cellColor={P.gridCell}
        sectionSize={5}
        sectionThickness={1}
        sectionColor={P.gridSection}
        fadeDistance={42}
        fadeStrength={1.6}
        infiniteGrid
      />

      {children}

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={4}
        maxDistance={45}
        maxPolarAngle={Math.PI / 2 - 0.06}
        minPolarAngle={0.25}
        enablePan={false}
      />
      <CameraRig frame={frame} elevation={elevation} viewKey={viewKey} />

      <EffectComposer multisampling={0}>
        <Bloom intensity={P.bloom} luminanceThreshold={0.7} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette eskil={false} offset={0.25} darkness={P.vignette} />
        {currentTheme() === 'dark' ? <ToneMapping /> : <></>}
      </EffectComposer>
    </>
  )
}

class SceneBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null }
  static getDerivedStateFromError(e: Error) {
    return { error: e.message }
  }
  render() {
    if (this.state.error) {
      return (
        <div className="absolute inset-0 grid place-items-center p-8 text-center">
          <div className="max-w-sm">
            <p className="font-mono text-sm text-accent-red">3D renderer could not start</p>
            <p className="mt-2 text-xs text-zinc-400">
              This lab needs WebGL. Enable hardware acceleration or try another browser. The code, variables and
              controls on the right still work.
            </p>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

/** The one canvas every lesson renders into: same lights, floor, camera controls and post-processing. */
export function SceneCanvas({
  frame,
  viewKey = 0,
  elevation = 0.5,
  floorY = -0.62,
  children,
}: {
  frame: Frame
  viewKey?: number
  elevation?: number
  floorY?: number
  children: ReactNode
}) {
  const theme = useTheme((s) => s.theme)
  return (
    <SceneBoundary>
      <Canvas
        key={theme}
        shadows
        dpr={COARSE ? [1, 1.5] : [1, 2]}
        camera={{ fov: 38, near: 0.1, far: 200, position: [0, 7, 15] }}
        gl={{ antialias: !COARSE, powerPreference: 'high-performance' }}
        style={{ touchAction: 'none' }}
      >
        <Stage frame={frame} elevation={elevation} viewKey={viewKey} floorY={floorY}>
          {children}
        </Stage>
      </Canvas>
    </SceneBoundary>
  )
}
