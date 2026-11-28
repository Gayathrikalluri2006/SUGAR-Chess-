'use client'

import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Float, Lightformer, Sparkles, Stars } from '@react-three/drei'
import { Bloom, ChromaticAberration, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getPieceGeometry } from './piece-geometry'
import { createHoloMaterial } from './holo-material'

const ORBIT = ['q', 'n', 'b', 'r', 'p', 'n', 'b', 'r']

function HoloKing() {
  const ref = useRef<THREE.Group>(null)
  const holo = useMemo(() => createHoloMaterial('#a78bfa', '#22d3ee', 1.3), [])
  const core = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#120c26',
        metalness: 1,
        roughness: 0.15,
        iridescence: 1,
        iridescenceIOR: 1.6,
        clearcoat: 1,
        emissive: new THREE.Color('#7c3aed'),
        emissiveIntensity: 0.25,
      }),
    [],
  )
  useEffect(() => () => {
    holo.dispose()
    core.dispose()
  }, [holo, core])

  useFrame((state) => {
    holo.uniforms.uTime.value = state.clock.elapsedTime
    if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.35
  })

  const geometry = getPieceGeometry('k')
  return (
    <group ref={ref} position={[0, -1.6, 0]} scale={2.6}>
      <mesh geometry={geometry} material={core} />
      <mesh geometry={geometry} material={holo} scale={1.035} />
    </group>
  )
}

function OrbitingPieces() {
  const group = useRef<THREE.Group>(null)
  const materials = useMemo(
    () => [createHoloMaterial('#22d3ee', '#f0abfc', 1.2), createHoloMaterial('#f5b94a', '#ff6b3d', 1.1)],
    [],
  )
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    materials.forEach((m) => (m.uniforms.uTime.value = t))
    if (!group.current) return
    group.current.rotation.y = t * 0.18
    group.current.children.forEach((child, i) => {
      child.position.y = Math.sin(t * 0.8 + i) * 0.35 - 0.3
      child.rotation.y = t * (0.6 + (i % 3) * 0.2)
    })
  })

  return (
    <group ref={group} rotation-x={0.25}>
      {ORBIT.map((type, i) => {
        const a = (i / ORBIT.length) * Math.PI * 2
        return (
          <mesh
            key={i}
            geometry={getPieceGeometry(type)}
            material={materials[i % 2]}
            position={[Math.cos(a) * 4.2, 0, Math.sin(a) * 4.2]}
            scale={0.9}
          />
        )
      })}
    </group>
  )
}

function Rings() {
  const a = useRef<THREE.Mesh>(null)
  const b = useRef<THREE.Mesh>(null)
  const c = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (a.current) a.current.rotation.set(Math.PI / 2 + Math.sin(t * 0.3) * 0.2, t * 0.2, 0)
    if (b.current) b.current.rotation.set(Math.PI / 2.4, -t * 0.15, t * 0.1)
    if (c.current) c.current.rotation.set(Math.PI / 1.8, t * 0.1, -t * 0.12)
  })
  return (
    <group position={[0, 0.2, 0]}>
      <mesh ref={a}>
        <torusGeometry args={[3, 0.012, 8, 200]} />
        <meshBasicMaterial color="#a78bfa" toneMapped={false} />
      </mesh>
      <mesh ref={b}>
        <torusGeometry args={[3.6, 0.008, 8, 200]} />
        <meshBasicMaterial color="#22d3ee" toneMapped={false} />
      </mesh>
      <mesh ref={c}>
        <torusGeometry args={[5.4, 0.006, 8, 240]} />
        <meshBasicMaterial color="#f5b94a" toneMapped={false} transparent opacity={0.7} />
      </mesh>
    </group>
  )
}

function FloatingBoard() {
  const tiles = useMemo(() => {
    const list: { x: number; z: number; light: boolean }[] = []
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) list.push({ x: c - 3.5, z: r - 3.5, light: (r + c) % 2 === 0 })
    return list
  }, [])
  const ref = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = -state.clock.elapsedTime * 0.05
  })
  return (
    <group ref={ref} position={[0, -2.2, 0]}>
      {tiles.map((t, i) => (
        <mesh key={i} position={[t.x, 0, t.z]}>
          <boxGeometry args={[0.96, 0.06, 0.96]} />
          <meshPhysicalMaterial
            color={t.light ? '#3b2f6b' : '#0d0a1c'}
            metalness={0.6}
            roughness={0.2}
            clearcoat={1}
            transparent
            opacity={0.85}
            emissive={t.light ? '#7c3aed' : '#0e7490'}
            emissiveIntensity={0.12}
          />
        </mesh>
      ))}
    </group>
  )
}

function MouseRig() {
  useFrame((state) => {
    const { camera, pointer } = state
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 1.6, 0.04)
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.2 + pointer.y * 0.8, 0.04)
    camera.lookAt(0, 0, 0)
  })
  return null
}

export default function HeroScene() {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 1.2, 11], fov: 40 }} gl={{ antialias: true }}>
      <color attach="background" args={['#05040b']} />
      <fog attach="fog" args={['#05040b', 12, 26]} />
      <ambientLight intensity={0.3} />
      <pointLight position={[4, 4, 4]} intensity={40} color="#a78bfa" />
      <pointLight position={[-5, 2, -2]} intensity={30} color="#22d3ee" />
      <pointLight position={[0, -2, 4]} intensity={20} color="#f5b94a" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={4} color="#a78bfa" position={[0, 5, -6]} scale={[10, 3, 1]} />
        <Lightformer form="ring" intensity={3} color="#22d3ee" position={[-6, 2, 2]} scale={3} />
        <Lightformer form="rect" intensity={2} color="#f5b94a" position={[6, 0, 3]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
      </Environment>
      <Float speed={1.4} rotationIntensity={0.25} floatIntensity={0.8}>
        <HoloKing />
      </Float>
      <OrbitingPieces />
      <Rings />
      <FloatingBoard />
      <Sparkles count={140} scale={[18, 10, 10]} size={3} speed={0.35} color="#c4b5fd" />
      <Sparkles count={60} scale={[14, 8, 8]} size={4} speed={0.2} color="#f5b94a" />
      <Stars radius={60} depth={40} count={2500} factor={4} saturation={0} fade speed={0.8} />
      <MouseRig />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.55} luminanceSmoothing={0.3} intensity={1.3} />
        <ChromaticAberration offset={new THREE.Vector2(0.0012, 0.0012)} radialModulation={false} modulationOffset={0} />
        <Vignette offset={0.2} darkness={0.85} />
      </EffectComposer>
    </Canvas>
  )
}
