'use client'

import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls, Sparkles, Stars } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { Chess } from 'chess.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { Dimension } from '@/lib/themes'
import type { Side } from '@/lib/room-types'
import { squareToPosition } from '@/lib/chess-utils'
import { getPieceGeometry } from './piece-geometry'
import { createHoloMaterial } from './holo-material'

export interface BoardTarget {
  to: string
  capture: boolean
}

export interface LastMoveInfo {
  from: string
  to: string
  captured?: string
}

interface Board3DProps {
  fen: string
  orientation: Side
  dimension: Dimension
  selected: string | null
  targets: BoardTarget[]
  lastMove: LastMoveInfo | null
  checkSquare: string | null
  onSquareClick: (square: string) => void
}

interface PieceState {
  id: string
  type: string
  color: Side
  square: string
}

const FILES = 'abcdefgh'
const SQUARES = Array.from({ length: 64 }, (_, i) => `${FILES[i % 8]}${Math.floor(i / 8) + 1}`)
let pieceCounter = 0

function reconcile(prev: PieceState[], fen: string): PieceState[] {
  const next: Omit<PieceState, 'id'>[] = []
  for (const row of new Chess(fen).board()) {
    for (const cell of row) if (cell) next.push({ type: cell.type, color: cell.color, square: cell.square })
  }
  const used = new Set<string>()
  const result: PieceState[] = []
  const unmatched: Omit<PieceState, 'id'>[] = []

  for (const n of next) {
    const same = prev.find((p) => !used.has(p.id) && p.square === n.square && p.type === n.type && p.color === n.color)
    if (same) {
      used.add(same.id)
      result.push(same)
    } else unmatched.push(n)
  }

  const dist = (a: string, b: string) => {
    const [ax, az] = squareToPosition(a)
    const [bx, bz] = squareToPosition(b)
    return Math.hypot(ax - bx, az - bz)
  }

  for (const n of unmatched) {
    const pool = prev.filter((p) => !used.has(p.id) && p.color === n.color)
    const candidates = pool.filter((p) => p.type === n.type)
    const fallback = candidates.length ? candidates : pool.filter((p) => p.type === 'p')
    const best = fallback.sort((a, b) => dist(a.square, n.square) - dist(b.square, n.square))[0]
    if (best) {
      used.add(best.id)
      result.push({ ...n, id: best.id })
    } else {
      result.push({ ...n, id: `piece-${pieceCounter++}` })
    }
  }
  return result
}

function usePieceMaterials(dimension: Dimension) {
  const materials = useMemo(() => {
    if (dimension.hologram) {
      return {
        w: createHoloMaterial(dimension.whitePiece, '#ffffff', 1.1),
        b: createHoloMaterial(dimension.blackPiece, '#fde68a', 1.1),
      }
    }
    return {
      w: new THREE.MeshPhysicalMaterial({
        color: dimension.whitePiece,
        roughness: 0.12,
        metalness: 0.15,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        iridescence: 0.9,
        iridescenceIOR: 1.35,
        sheen: 0.6,
        sheenColor: new THREE.Color(dimension.accent2),
        emissive: new THREE.Color(dimension.accent),
        emissiveIntensity: 0.05,
      }),
      b: new THREE.MeshPhysicalMaterial({
        color: dimension.blackPiece,
        roughness: 0.18,
        metalness: 0.75,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        iridescence: 0.5,
        emissive: new THREE.Color(dimension.accent),
        emissiveIntensity: 0.12,
      }),
    }
  }, [dimension])

  useEffect(() => () => {
    materials.w.dispose()
    materials.b.dispose()
  }, [materials])

  useFrame((state) => {
    for (const m of [materials.w, materials.b]) {
      if (m instanceof THREE.ShaderMaterial) m.uniforms.uTime.value = state.clock.elapsedTime
    }
  })

  return materials
}

function Piece({
  piece,
  material,
  selected,
  onClick,
}: {
  piece: PieceState
  material: THREE.Material
  selected: boolean
  onClick: (e: ThreeEvent<MouseEvent>) => void
}) {
  const ref = useRef<THREE.Group>(null)
  const [tx, tz] = squareToPosition(piece.square)
  const baseRotation = piece.type === 'n' ? (piece.color === 'w' ? Math.PI / 2 : -Math.PI / 2) : 0
  const anim = useRef({
    from: new THREE.Vector3(tx, 5 + Math.random() * 3, tz),
    to: new THREE.Vector3(tx, 0.1, tz),
    t: 0,
    hop: 0,
    delay: Math.random() * 0.6,
  })

  useEffect(() => {
    const a = anim.current
    if (a.to.x === tx && a.to.z === tz) return
    const current = ref.current?.position ?? a.to
    a.from.set(current.x, 0.1, current.z)
    a.to.set(tx, 0.1, tz)
    a.hop = Math.min(1.4, 0.35 + a.from.distanceTo(a.to) * 0.18)
    a.t = 0
    a.delay = 0
  }, [tx, tz])

  useFrame((state, dt) => {
    const g = ref.current
    if (!g) return
    const a = anim.current
    if (a.delay > 0) {
      a.delay -= dt
      g.position.copy(a.from)
      return
    }
    a.t = Math.min(1, a.t + dt * 2.4)
    const e = a.t < 0.5 ? 4 * a.t ** 3 : 1 - (-2 * a.t + 2) ** 3 / 2
    g.position.lerpVectors(a.from, a.to, e)
    g.position.y += Math.sin(Math.PI * a.t) * a.hop
    const time = state.clock.elapsedTime
    const lift = selected ? 0.28 + Math.sin(time * 4) * 0.06 : 0
    g.position.y += lift
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, selected ? time * 1.6 : baseRotation, selected ? 1 : 0.1)
  })

  return (
    <group ref={ref} onClick={onClick}>
      <mesh geometry={getPieceGeometry(piece.type)} material={material} castShadow receiveShadow />
      {selected && (
        <pointLight position={[0, 1.4, 0]} intensity={4} distance={3} color="#ffffff" />
      )}
    </group>
  )
}

function Square({
  square,
  dimension,
  onClick,
}: {
  square: string
  dimension: Dimension
  onClick: (e: ThreeEvent<MouseEvent>) => void
}) {
  const [x, z] = squareToPosition(square)
  const file = square.charCodeAt(0) - 97
  const rank = Number(square[1]) - 1
  const light = (file + rank) % 2 === 1
  return (
    <mesh position={[x, -0.05, z]} receiveShadow onClick={onClick}>
      <boxGeometry args={[1, 0.2, 1]} />
      <meshPhysicalMaterial
        color={light ? dimension.lightSquare : dimension.darkSquare}
        roughness={light ? 0.25 : 0.4}
        metalness={0.4}
        clearcoat={1}
        clearcoatRoughness={0.2}
        emissive={light ? dimension.accent : dimension.accent2}
        emissiveIntensity={light ? 0.04 : 0.02}
      />
    </mesh>
  )
}

const noRaycast = () => null

function Overlay({ square, color, opacity, pulse = false }: { square: string; color: string; opacity: number; pulse?: boolean }) {
  const ref = useRef<THREE.MeshBasicMaterial>(null)
  const [x, z] = squareToPosition(square)
  useFrame((state) => {
    if (pulse && ref.current) ref.current.opacity = opacity * (0.6 + Math.sin(state.clock.elapsedTime * 6) * 0.4)
  })
  return (
    <mesh position={[x, 0.056, z]} rotation-x={-Math.PI / 2} raycast={noRaycast}>
      <planeGeometry args={[0.98, 0.98]} />
      <meshBasicMaterial ref={ref} color={color} transparent opacity={opacity} toneMapped={false} depthWrite={false} />
    </mesh>
  )
}

function TargetMarker({ target, color }: { target: BoardTarget; color: string }) {
  const ref = useRef<THREE.Mesh>(null)
  const [x, z] = squareToPosition(target.to)
  useFrame((state) => {
    if (!ref.current) return
    const s = 1 + Math.sin(state.clock.elapsedTime * 5 + x + z) * 0.12
    ref.current.scale.setScalar(s)
    ref.current.rotation.z = state.clock.elapsedTime
  })
  return (
    <mesh ref={ref} position={[x, 0.08, z]} rotation-x={-Math.PI / 2} raycast={noRaycast}>
      {target.capture ? <torusGeometry args={[0.4, 0.035, 12, 48]} /> : <circleGeometry args={[0.13, 32]} />}
      <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.95} />
    </mesh>
  )
}

function Shockwave({ square, color }: { square: string; color: string }) {
  const ref = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const t = useRef(0)
  const [x, z] = squareToPosition(square)
  useFrame((_, dt) => {
    t.current = Math.min(1, t.current + dt * 1.6)
    if (ref.current) ref.current.scale.setScalar(0.3 + t.current * 2.2)
    if (mat.current) mat.current.opacity = (1 - t.current) * 0.9
  })
  return (
    <mesh ref={ref} position={[x, 0.07, z]} rotation-x={-Math.PI / 2} raycast={noRaycast}>
      <ringGeometry args={[0.42, 0.5, 64]} />
      <meshBasicMaterial ref={mat} color={color} toneMapped={false} transparent depthWrite={false} />
    </mesh>
  )
}

function Burst({ square, colors }: { square: string; colors: [string, string] }) {
  const count = 90
  const points = useRef<THREE.Points>(null)
  const mat = useRef<THREE.PointsMaterial>(null)
  const life = useRef(0)
  const [x, z] = squareToPosition(square)
  const { positions, velocities, colorArray } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const velocities = new Float32Array(count * 3)
    const colorArray = new Float32Array(count * 3)
    const a = new THREE.Color(colors[0])
    const b = new THREE.Color(colors[1])
    for (let i = 0; i < count; i++) {
      positions.set([0, 0.4, 0], i * 3)
      const theta = Math.random() * Math.PI * 2
      const speed = 1.5 + Math.random() * 3
      velocities.set([Math.cos(theta) * speed, 2 + Math.random() * 4, Math.sin(theta) * speed], i * 3)
      const c = a.clone().lerp(b, Math.random())
      colorArray.set([c.r, c.g, c.b], i * 3)
    }
    return { positions, velocities, colorArray }
  }, [colors])

  useFrame((_, dt) => {
    life.current += dt
    const geo = points.current?.geometry
    if (!geo) return
    const pos = geo.attributes.position.array as Float32Array
    for (let i = 0; i < count; i++) {
      velocities[i * 3 + 1] -= 9 * dt
      pos[i * 3] += velocities[i * 3] * dt
      pos[i * 3 + 1] = Math.max(0.05, pos[i * 3 + 1] + velocities[i * 3 + 1] * dt)
      pos[i * 3 + 2] += velocities[i * 3 + 2] * dt
    }
    geo.attributes.position.needsUpdate = true
    if (mat.current) mat.current.opacity = Math.max(0, 1 - life.current / 1.4)
  })

  return (
    <points ref={points} position={[x, 0, z]} raycast={noRaycast}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colorArray, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={mat} size={0.09} vertexColors transparent toneMapped={false} depthWrite={false} />
    </points>
  )
}

function Frame({ dimension }: { dimension: Dimension }) {
  const ringA = useRef<THREE.Mesh>(null)
  const ringB = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (ringA.current) ringA.current.rotation.z = t * 0.15
    if (ringB.current) ringB.current.rotation.z = -t * 0.1
  })
  const rim = { color: dimension.accent, toneMapped: false } as const
  return (
    <group>
      <mesh position={[0, -0.25, 0]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[9.1, 0.3, 9.1]} />
        <meshPhysicalMaterial color={dimension.frame} metalness={0.9} roughness={0.25} clearcoat={1} />
      </mesh>
      {[
        [0, 4.55, 9.1, 0.04],
        [0, -4.55, 9.1, 0.04],
        [4.55, 0, 0.04, 9.1],
        [-4.55, 0, 0.04, 9.1],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, -0.09, z]} raycast={noRaycast}>
          <boxGeometry args={[w, 0.03, d]} />
          <meshBasicMaterial {...rim} />
        </mesh>
      ))}
      <mesh ref={ringA} position={[0, -1.2, 0]} rotation-x={-Math.PI / 2} raycast={noRaycast}>
        <torusGeometry args={[7.2, 0.015, 8, 160]} />
        <meshBasicMaterial color={dimension.accent2} toneMapped={false} transparent opacity={0.7} />
      </mesh>
      <mesh ref={ringB} position={[0, -2, 0]} rotation-x={-Math.PI / 2} raycast={noRaycast}>
        <torusGeometry args={[9.5, 0.01, 8, 200]} />
        <meshBasicMaterial color={dimension.accent} toneMapped={false} transparent opacity={0.5} />
      </mesh>
    </group>
  )
}

function ResponsiveCamera({ orientation }: { orientation: Side }) {
  const { camera, size } = useThree()
  useEffect(() => {
    const aspect = size.width / size.height
    const distance = aspect < 0.7 ? 17 : aspect < 1 ? 14 : 11.5
    const dir = orientation === 'w' ? 1 : -1
    camera.position.set(0, distance * 0.82, distance * 0.62 * dir)
    camera.lookAt(0, 0, 0)
  }, [camera, size.width, size.height, orientation])
  return null
}

function Scene(props: Board3DProps) {
  const { fen, dimension, selected, targets, lastMove, checkSquare, onSquareClick, orientation } = props
  const prevPieces = useRef<PieceState[]>([])
  const pieces = useMemo(() => {
    const next = reconcile(prevPieces.current, fen)
    prevPieces.current = next
    return next
  }, [fen])
  const materials = usePieceMaterials(dimension)

  const [effects, setEffects] = useState<{ id: string; square: string; capture: boolean }[]>([])
  useEffect(() => {
    if (!lastMove) return
    const id = `${fen}-${Date.now()}`
    setEffects((list) => [...list.slice(-4), { id, square: lastMove.to, capture: Boolean(lastMove.captured) }])
    const timer = setTimeout(() => setEffects((list) => list.filter((e) => e.id !== id)), 1600)
    return () => clearTimeout(timer)
    // Effects are keyed to a new position only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen])

  const click = (square: string) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 8) return
    onSquareClick(square)
  }

  return (
    <>
      <color attach="background" args={[dimension.bg]} />
      <fog attach="fog" args={[dimension.bg, 16, 34]} />
      <ResponsiveCamera orientation={orientation} />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[6, 12, 6]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <pointLight position={[-6, 4, -6]} color={dimension.accent} intensity={30} distance={20} />
      <pointLight position={[6, 3, -4]} color={dimension.accent2} intensity={20} distance={18} />
      <Environment key={dimension.id} resolution={256}>
        <Lightformer form="rect" intensity={3} color={dimension.accent} position={[0, 6, -8]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={2} color={dimension.accent2} position={[-8, 3, 0]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="ring" intensity={4} color="#ffffff" position={[0, 8, 4]} scale={4} />
        <Lightformer form="rect" intensity={1.5} color="#ffffff" position={[8, 2, 4]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} />
      </Environment>

      <Frame dimension={dimension} />
      {SQUARES.map((sq) => (
        <Square key={sq} square={sq} dimension={dimension} onClick={click(sq)} />
      ))}

      {lastMove && (
        <>
          <Overlay square={lastMove.from} color={dimension.accent} opacity={0.22} />
          <Overlay square={lastMove.to} color={dimension.accent} opacity={0.38} />
        </>
      )}
      {selected && <Overlay square={selected} color={dimension.accent2} opacity={0.55} />}
      {checkSquare && <Overlay square={checkSquare} color="#ff2e5b" opacity={0.85} pulse />}
      {targets.map((t) => (
        <TargetMarker key={t.to} target={t} color={t.capture ? '#ff4d7d' : dimension.accent2} />
      ))}

      {pieces.map((p) => (
        <Piece
          key={p.id}
          piece={p}
          material={materials[p.color]}
          selected={selected === p.square}
          onClick={click(p.square)}
        />
      ))}

      {effects.map((e) =>
        e.capture ? (
          <group key={e.id}>
            <Burst square={e.square} colors={[dimension.accent, '#ff4d7d']} />
            <Shockwave square={e.square} color="#ff4d7d" />
          </group>
        ) : (
          <Shockwave key={e.id} square={e.square} color={dimension.accent2} />
        ),
      )}

      <Sparkles count={70} scale={[16, 6, 16]} position={[0, 2, 0]} size={2.5} speed={0.3} color={dimension.accent} />
      <Stars radius={50} depth={40} count={1800} factor={3} saturation={0} fade speed={0.6} />

      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={7}
        maxDistance={22}
        minPolarAngle={0.15}
        maxPolarAngle={Math.PI / 2.25}
        enableDamping
      />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.75} luminanceSmoothing={0.2} intensity={0.9} />
        <Vignette offset={0.25} darkness={0.75} />
      </EffectComposer>
    </>
  )
}

export default function Board3D(props: Board3DProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [0, 9, 7], fov: 42 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      className="touch-none"
    >
      <Scene {...props} />
    </Canvas>
  )
}
