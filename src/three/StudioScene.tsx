import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { CameraView, ConfigState, ModelId } from '../types'
import { CarModel } from './CarModel'

interface OrbitControlsImpl {
  target: THREE.Vector3
  update: () => void
}

const VIEWS: Record<CameraView, { pos: [number, number, number]; target: [number, number, number] }> = {
  threeQuarter: { pos: [5.4, 1.85, 5.8], target: [0, 0.62, 0] },
  front: { pos: [0.05, 1.22, 6.4], target: [0, 0.58, 0.2] },
  side: { pos: [7.1, 1.28, 0.15], target: [0, 0.58, 0] },
  rear: { pos: [-0.12, 1.28, -6.4], target: [0, 0.6, -0.15] },
  roof: { pos: [0.12, 8.6, 1.6], target: [0, 0.4, 0] },
}

function CameraRig({
  view,
  nonce,
  model,
}: {
  view: CameraView
  nonce: number
  model: ModelId
}) {
  const { camera } = useThree()
  const controls = useThree((state) => state.controls) as OrbitControlsImpl | null
  const anim = useRef(0)
  const from = useRef(new THREE.Vector3())
  const fromTarget = useRef(new THREE.Vector3())

  useEffect(() => {
    from.current.copy(camera.position)
    if (controls) fromTarget.current.copy(controls.target)
    anim.current = 1
  }, [nonce, camera, controls, view])

  useFrame((_, dt) => {
    if (anim.current <= 0 || !controls) return
    anim.current = Math.max(0, anim.current - dt * 1.6)
    const t = 1 - anim.current
    const ease = t * t * (3 - 2 * t)
    const lift = model === 'urus' ? 0.22 : 0
    const preset = VIEWS[view]
    const aspect = camera instanceof THREE.PerspectiveCamera ? camera.aspect : 1.4
    const pull = aspect < 1.15 ? 1.55 : aspect < 1.45 ? 1.22 : 1
    const to = new THREE.Vector3(preset.pos[0] * pull, preset.pos[1] + lift, preset.pos[2] * pull)
    const target = new THREE.Vector3(preset.target[0], preset.target[1] + lift * 0.4, preset.target[2])
    camera.position.lerpVectors(from.current, to, ease)
    controls.target.lerpVectors(fromTarget.current, target, ease)
    controls.update()
  })

  return null
}

function Showroom() {
  return (
    <>
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 12, 26]} />
      <ambientLight intensity={0.22} />
      <directionalLight
        castShadow
        position={[4.8, 7.4, 3.2]}
        intensity={1.45}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <directionalLight position={[-5.2, 3.2, -2.2]} intensity={0.5} color="#cfefff" />
      <spotLight position={[0, 7.2, 0.4]} intensity={1.25} angle={0.72} penumbra={0.65} color="#ffffff" />
      <Environment resolution={256} environmentIntensity={0.95}>
        <Lightformer form="rect" intensity={5.4} position={[0, 6.2, 0]} scale={[11, 1.5, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={2.6} position={[6.2, 2.3, 1]} scale={[1.2, 5.2, 1]} color="#f4f7ff" />
        <Lightformer form="rect" intensity={1.9} position={[-6.2, 2.1, -1]} scale={[1.2, 5.2, 1]} color="#d5f6ff" />
        <Lightformer form="rect" intensity={1.15} position={[0, 2.5, -7.2]} scale={[8.4, 1.2, 1]} color="#E11D2E" />
        <Lightformer form="ring" intensity={0.85} position={[0, 1.25, 6.2]} scale={3.2} color="#00D9EA" />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[16, 80]} />
        <meshStandardMaterial color="#0b0b0d" metalness={0.78} roughness={0.28} envMapIntensity={1.1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[2.85, 2.92, 80]} />
        <meshBasicMaterial color="#00D9EA" transparent opacity={0.28} />
      </mesh>
      <ContactShadows position={[0, 0.012, 0]} opacity={0.58} scale={13} blur={2.4} far={4.8} />
    </>
  )
}

export function StudioScene({
  config,
  view,
  viewNonce,
  onReady,
}: {
  config: ConfigState
  view: CameraView
  viewNonce: number
  onReady?: () => void
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.6]}
      camera={{ position: [5.4, 1.85, 5.8], fov: 34, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }}
      onCreated={() => onReady?.()}
    >
      <Showroom />
      <Suspense fallback={null}>
        <CarModel config={config} />
      </Suspense>
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        minDistance={2.15}
        maxDistance={12.5}
        minPolarAngle={0.18}
        maxPolarAngle={Math.PI / 2 - 0.06}
        target={[0, 0.62, 0]}
      />
      <CameraRig view={view} nonce={viewNonce} model={config.model} />
    </Canvas>
  )
}
