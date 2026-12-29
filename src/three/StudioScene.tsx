import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { MODELS } from '../data'
import type { CameraView, ConfigState, ModelId } from '../types'
import { CarModel } from './CarModel'

export type StudioFrame = 'desktop' | 'full' | 'half'

interface OrbitControlsImpl {
  target: THREE.Vector3
  update: () => void
  addEventListener: (type: 'start', listener: () => void) => void
  removeEventListener: (type: 'start', listener: () => void) => void
}

const VIEWS: Record<CameraView, { pos: [number, number, number]; target: [number, number, number] }> = {
  threeQuarter: { pos: [5.55, 1.82, 5.95], target: [0, 0.6, 0] },
  front: { pos: [0.04, 1.24, 7.35], target: [0, 0.56, 0.08] },
  side: { pos: [8.55, 1.32, 0.02], target: [0, 0.56, 0] },
  rear: { pos: [-0.08, 1.3, -7.35], target: [0, 0.58, -0.08] },
  roof: { pos: [0.08, 8.9, 0.35], target: [0, 0.38, 0] },
}

export function isCaptureMode() {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('capture') === '1'
}

function framing(frame: StudioFrame, aspect: number) {
  if (frame === 'full') {
    if (aspect < 0.55) return { fov: 46, margin: 1.06, extraY: 0.04, targetY: 0.02 }
    if (aspect < 0.78) return { fov: 40, margin: 1.02, extraY: 0.03, targetY: 0.01 }
    return { fov: 34, margin: 1.1, extraY: 0.02, targetY: 0 }
  }
  if (frame === 'half') {
    return { fov: aspect < 1.05 ? 38 : 35, margin: 1.04, extraY: 0.02, targetY: 0.03 }
  }
  return { fov: 32, margin: aspect < 1.15 ? 1.03 : 1.02, extraY: 0.015, targetY: 0 }
}

function fitDistance(view: CameraView, model: ModelId, aspect: number, fov: number, margin: number) {
  const spec = MODELS[model]
  const vHalf = Math.tan((fov * Math.PI) / 360)
  const hHalf = vHalf * Math.max(aspect, 0.2)
  let spanX = spec.width
  let spanY = spec.height
  let depth = Math.hypot(spec.length, spec.width) * 0.34
  if (view === 'side') {
    spanX = spec.length * 1.04
    spanY = spec.height * 1.16
    depth = spec.width * 0.48
  } else if (view === 'front' || view === 'rear') {
    spanX = spec.width * 1.18
    spanY = spec.height * 1.18
    depth = spec.length * 0.46
  } else if (view === 'roof') {
    spanX = spec.width * 1.18
    spanY = spec.length * 1.08
    depth = spec.height * 0.32
  } else if (aspect < 0.7) {
    spanX = spec.length * 0.66 + spec.width * 0.48
    spanY = spec.height * 1.16
    depth = Math.hypot(spec.length, spec.width) * 0.22
  } else {
    spanX = spec.length * 0.68 + spec.width * 0.5
    spanY = spec.height * 1.12
  }
  const distW = (spanX * margin) / (2 * hHalf)
  const distH = (spanY * margin) / (2 * vHalf)
  return Math.max(distW, distH) + depth
}

function shotPose(view: CameraView, model: ModelId, frame: StudioFrame, aspect: number) {
  const lift = model === 'urus' ? 0.22 : 0
  const preset = VIEWS[view]
  const shot = framing(frame, aspect)
  const target = new THREE.Vector3(
    preset.target[0],
    preset.target[1] + lift * 0.4 + shot.targetY,
    preset.target[2],
  )
  const direction = new THREE.Vector3(preset.pos[0], preset.pos[1] + lift + shot.extraY, preset.pos[2]).sub(target)
  if (direction.lengthSq() < 0.0001) direction.set(0, 1, 0.2)
  direction.normalize()
  const distance = fitDistance(view, model, aspect, shot.fov, shot.margin)
  return {
    position: target.clone().addScaledVector(direction, distance),
    target,
    fov: shot.fov,
  }
}

function CameraRig({
  view,
  nonce,
  model,
  frame,
}: {
  view: CameraView
  nonce: number
  model: ModelId
  frame: StudioFrame
}) {
  const { camera, size, gl, invalidate } = useThree()
  const controls = useThree((state) => state.controls) as OrbitControlsImpl | null
  const capture = isCaptureMode()
  const hold = useRef(false)
  const lastSize = useRef('')
  const lastFrame = useRef(frame)
  const lastNonce = useRef(nonce)
  const lastView = useRef(view)
  const blendFrom = useRef(new THREE.Vector3())
  const blendTarget = useRef(new THREE.Vector3())
  const blendFov = useRef(34)
  const blendStart = useRef(0)
  const blending = useRef(true)

  useEffect(() => {
    if (!controls) return
    const onStart = () => {
      hold.current = true
      blending.current = false
    }
    controls.addEventListener('start', onStart)
    return () => controls.removeEventListener('start', onStart)
  }, [controls])

  useFrame(() => {
    if (!controls) return
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    const host = gl.domElement.closest('.config-screen')
    const live = host?.getAttribute('data-frame')
    const liveFrame: StudioFrame = live === 'half' || live === 'full' || live === 'desktop' ? live : frame
    const liveViewAttr = host?.getAttribute('data-view')
    const liveView: CameraView =
      liveViewAttr === 'front' || liveViewAttr === 'side' || liveViewAttr === 'rear' || liveViewAttr === 'roof' || liveViewAttr === 'threeQuarter'
        ? liveViewAttr
        : view
    const liveNonce = Number(host?.getAttribute('data-nonce') ?? nonce)
    const stage = gl.domElement.closest('.viewport')
    const width = stage?.clientWidth || gl.domElement.clientWidth || size.width
    const height = stage?.clientHeight || gl.domElement.clientHeight || size.height
    const sizeKey = `${Math.round(width)}x${Math.round(height)}`
    const frameChanged = liveFrame !== lastFrame.current || liveNonce !== lastNonce.current || liveView !== lastView.current
    const sizeChanged = sizeKey !== lastSize.current
    if (frameChanged || (sizeChanged && !blending.current)) {
      hold.current = false
      blendFrom.current.copy(camera.position)
      blendTarget.current.copy(controls.target)
      blendFov.current = camera.fov
      blendStart.current = performance.now()
      blending.current = true
      if (capture) invalidate()
    }
    if (frameChanged || sizeChanged) {
      lastFrame.current = liveFrame
      lastNonce.current = liveNonce
      lastView.current = liveView
      lastSize.current = sizeKey
    }
    const canvasLag = Math.abs(gl.domElement.clientWidth - width) > 2 || Math.abs(gl.domElement.clientHeight - height) > 2
    if (canvasLag) blending.current = true
    if (hold.current || !blending.current) {
      if (capture && canvasLag) invalidate()
      return
    }
    const aspect = width / Math.max(1, height)
    const shot = shotPose(liveView, model, liveFrame, aspect)
    const t = Math.min(1, (performance.now() - blendStart.current) / 680)
    const ease = t * t * (3 - 2 * t)
    if (t >= 1) {
      camera.position.copy(shot.position)
      controls.target.copy(shot.target)
      camera.fov = shot.fov
    } else {
      camera.position.lerpVectors(blendFrom.current, shot.position, ease)
      controls.target.lerpVectors(blendTarget.current, shot.target, ease)
      camera.fov = THREE.MathUtils.lerp(blendFov.current, shot.fov, ease)
    }
    camera.aspect = aspect
    if (liveView === 'roof') camera.up.set(0, 0, -1)
    else camera.up.set(0, 1, 0)
    camera.lookAt(controls.target)
    camera.updateProjectionMatrix()
    controls.update()
    if (t >= 1) blending.current = false
    else if (capture) invalidate()
  })

  return null
}

function CapturePump({ active }: { active: boolean }) {
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => invalidate(), 40)
    const onResize = () => invalidate()
    window.addEventListener('resize', onResize)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('resize', onResize)
    }
  }, [active, invalidate])
  return null
}

function Showroom({ capture }: { capture: boolean }) {
  const shadowSize = capture ? 512 : 2048
  return (
    <>
      <color attach="background" args={['#050505']} />
      <fog attach="fog" args={['#050505', 18, 36]} />
      <ambientLight intensity={capture ? 0.62 : 0.22} />
      <directionalLight
        castShadow={!capture}
        position={[4.8, 7.4, 3.2]}
        intensity={capture ? 2.4 : 1.85}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
      />
      <directionalLight position={[-5.2, 3.2, -2.2]} intensity={capture ? 0.85 : 0.5} color="#cfefff" />
      <spotLight position={[0, 7.2, 0.4]} intensity={capture ? 1.6 : 1.25} angle={0.72} penumbra={0.65} color="#ffffff" />
      {!capture && (
        <Environment resolution={256} environmentIntensity={1.2}>
          <Lightformer form="rect" intensity={5.4} position={[0, 6.2, 0]} scale={[11, 1.5, 1]} rotation-x={Math.PI / 2} />
          <Lightformer form="rect" intensity={2.6} position={[6.2, 2.3, 1]} scale={[1.2, 5.2, 1]} color="#f4f7ff" />
          <Lightformer form="rect" intensity={1.9} position={[-6.2, 2.1, -1]} scale={[1.2, 5.2, 1]} color="#d5f6ff" />
          <Lightformer form="rect" intensity={0.42} position={[0, 2.5, -7.2]} scale={[8.4, 1.2, 1]} color="#f4f1ea" />
          <Lightformer form="ring" intensity={0.85} position={[0, 1.25, 6.2]} scale={3.2} color="#00D9EA" />
        </Environment>
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[16, 80]} />
        <meshStandardMaterial color="#0b0b0d" metalness={0.78} roughness={0.28} envMapIntensity={1.1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[2.85, 2.92, 80]} />
        <meshBasicMaterial color="#00D9EA" transparent opacity={0.28} />
      </mesh>
      {!capture && <ContactShadows position={[0, 0.012, 0]} opacity={0.58} scale={13} blur={2.4} far={4.8} />}
    </>
  )
}

export function StudioScene({
  config,
  view,
  viewNonce,
  frame,
  onReady,
}: {
  config: ConfigState
  view: CameraView
  viewNonce: number
  frame: StudioFrame
  onReady?: () => void
}) {
  const capture = isCaptureMode()
  return (
    <Canvas
      frameloop={capture ? 'demand' : 'always'}
      shadows={!capture}
      dpr={capture ? 1 : [1, 1.6]}
      camera={{ position: [5.4, 1.85, 5.8], fov: 34, near: 0.1, far: 60 }}
      gl={{ antialias: !capture, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }}
      style={{ touchAction: 'none', width: '100%', height: '100%' }}
      onCreated={({ gl }) => {
        gl.domElement.style.touchAction = 'none'
        onReady?.()
      }}
    >
      <CapturePump active={capture} />
      <Showroom capture={capture} />
      <Suspense fallback={null}>
        <CarModel config={config} />
      </Suspense>
      <OrbitControls
        makeDefault
        enableDamping={!capture}
        dampingFactor={0.08}
        enablePan={false}
        minDistance={2.15}
        maxDistance={22}
        minPolarAngle={0}
        maxPolarAngle={Math.PI / 2 - 0.06}
        target={[0, 0.62, 0]}
      />
      <CameraRig view={view} nonce={viewNonce} model={config.model} frame={frame} />
    </Canvas>
  )
}
