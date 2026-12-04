import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

type SceneProps = {
  progress: React.MutableRefObject<number>
  paused: React.MutableRefObject<boolean>
  approved: boolean
  team: boolean
  reduced: boolean
  tier: 'low' | 'mid' | 'high'
  onInvalidate: (invalidate: () => void) => void
  onFallback: () => void
  onReady: () => void
}

function Cards(props: SceneProps) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const boxGeometry = useMemo(() => new THREE.BoxGeometry(1.55, 0.62, 0.06), [])
  const cardMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#7786df',
    emissive: '#26339a',
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.72,
  }), [])
  const ringGeometry = useMemo(() => new THREE.TorusGeometry(1.15, 0.07, 8, 32), [])
  const ringMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: props.approved ? '#34d399' : '#6c7cff',
    emissive: props.approved ? '#34d399' : '#6c7cff',
    emissiveIntensity: 1,
  }), [props.approved])
  const nodeGeometry = useMemo(() => new THREE.BoxGeometry(0.26, 0.26, 0.26), [])
  const nodeMaterials = useMemo(() => [
    new THREE.MeshStandardMaterial({ color: '#34d399', emissive: '#26339a', emissiveIntensity: 0.7 }),
    new THREE.MeshStandardMaterial({ color: '#6c7cff', emissive: '#26339a', emissiveIntensity: 0.7 }),
  ], [])
  const count = props.tier === 'high' ? 40 : props.tier === 'mid' ? 24 : 16

  useFrame(() => {
    if (!mesh.current || props.paused.current) return
    const p = props.progress.current
    for (let i = 0; i < count; i += 1) {
      const lane = i % 7
      const row = Math.floor(i / 7)
      const x = p < 0.35
        ? ((i * 37) % 101) / 101 * 12 - 6
        : -5.2 + lane * 1.72
      const y = p < 0.35
        ? ((i * 61) % 103) / 103 * 8 - 4
        : 3 - row * 1.4
      dummy.position.set(x, y, -1)
      dummy.rotation.set(0, 0, lane * 0.012)
      dummy.scale.set(1, 0.58, 0.08)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={mesh} args={[boxGeometry, cardMaterial, count]} frustumCulled={false} />
      <mesh position={[4.6, -2.2, -2]} scale={props.approved ? 1.1 : 0.75} geometry={ringGeometry} material={ringMaterial} />
      <group position={[props.team ? 4.5 : 5.4, 1.8, -2]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[i * 0.8 - 0.8, i % 2 ? 0.35 : -0.35, 0]} geometry={nodeGeometry} material={nodeMaterials[i === 0 ? 0 : 1]} />
        ))}
      </group>
    </>
  )
}

export default function Scene(props: SceneProps) {
  return (
    <Canvas
      aria-hidden="true"
      dpr={props.tier === 'high' ? [1, 1.25] : 1}
      gl={{ antialias: props.tier === 'high', alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0, 9], fov: 42 }}
      frameloop="demand"
      onCreated={({ gl, invalidate }) => {
        props.onInvalidate(invalidate)
        props.onReady()
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault()
          props.onFallback()
        })
        invalidate()
      }}
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 5, 6]} intensity={1.1} />
      <Cards {...props} />
    </Canvas>
  )
}
