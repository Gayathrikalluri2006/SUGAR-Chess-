import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Profile = [number, number][]

const BASE: Profile = [
  [0, 0],
  [0.36, 0],
  [0.37, 0.04],
  [0.35, 0.08],
  [0.29, 0.1],
  [0.28, 0.14],
]

function lathe(points: Profile) {
  return new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    40,
  )
}

function sphere(r: number, y: number, x = 0, z = 0) {
  const g = new THREE.SphereGeometry(r, 24, 16)
  g.translate(x, y, z)
  return g
}

function box(w: number, h: number, d: number, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d)
  g.translate(x, y, z)
  return g
}

function knightHead() {
  const s = new THREE.Shape()
  s.moveTo(-0.2, 0.28)
  s.lineTo(0.18, 0.28)
  s.quadraticCurveTo(0.12, 0.42, 0.16, 0.52)
  s.lineTo(0.33, 0.62)
  s.quadraticCurveTo(0.38, 0.7, 0.32, 0.77)
  s.lineTo(0.14, 0.92)
  s.lineTo(0.08, 1.06)
  s.lineTo(0.0, 0.98)
  s.quadraticCurveTo(-0.2, 0.9, -0.24, 0.72)
  s.quadraticCurveTo(-0.28, 0.5, -0.2, 0.28)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 3,
    curveSegments: 10,
  })
  g.translate(0, 0, -0.11)
  return g
}

function build(type: string): THREE.BufferGeometry[] {
  switch (type) {
    case 'p':
      return [
        lathe([...BASE, [0.21, 0.18], [0.13, 0.3], [0.1, 0.44], [0.18, 0.49], [0.18, 0.52], [0.08, 0.55], [0, 0.55]]),
        sphere(0.16, 0.66),
      ]
    case 'r': {
      const parts: THREE.BufferGeometry[] = [
        lathe([...BASE, [0.25, 0.18], [0.2, 0.3], [0.2, 0.62], [0.28, 0.68], [0.28, 0.84], [0, 0.84]]),
      ]
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4
        parts.push(box(0.12, 0.12, 0.12, Math.cos(a) * 0.2, 0.9, Math.sin(a) * 0.2))
      }
      return parts
    }
    case 'n':
      return [lathe([...BASE, [0.26, 0.18], [0.22, 0.26], [0.2, 0.3], [0, 0.3]]), knightHead()]
    case 'b':
      return [
        lathe([
          ...BASE,
          [0.24, 0.18],
          [0.15, 0.3],
          [0.11, 0.6],
          [0.21, 0.66],
          [0.21, 0.69],
          [0.12, 0.72],
          [0.18, 0.82],
          [0.17, 0.94],
          [0.1, 1.03],
          [0.03, 1.07],
          [0, 1.07],
        ]),
        sphere(0.055, 1.12),
      ]
    case 'q': {
      const parts = [
        lathe([
          ...BASE,
          [0.27, 0.18],
          [0.16, 0.32],
          [0.12, 0.72],
          [0.23, 0.78],
          [0.23, 0.81],
          [0.14, 0.84],
          [0.21, 1.06],
          [0.12, 1.08],
          [0, 1.08],
        ]),
        sphere(0.075, 1.16),
      ]
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        parts.push(sphere(0.045, 1.09, Math.cos(a) * 0.2, Math.sin(a) * 0.2))
      }
      return parts
    }
    case 'k':
    default:
      return [
        lathe([
          ...BASE,
          [0.28, 0.18],
          [0.17, 0.32],
          [0.13, 0.8],
          [0.24, 0.86],
          [0.24, 0.89],
          [0.15, 0.92],
          [0.22, 1.12],
          [0, 1.14],
        ]),
        box(0.08, 0.32, 0.08, 0, 1.3, 0),
        box(0.24, 0.08, 0.08, 0, 1.34, 0),
      ]
  }
}

const cache = new Map<string, THREE.BufferGeometry>()

export function getPieceGeometry(type: string) {
  let geometry = cache.get(type)
  if (!geometry) {
    const parts = build(type).map((g) => {
      const ni = g.index ? g.toNonIndexed() : g
      ni.deleteAttribute('uv')
      return ni
    })
    geometry = mergeGeometries(parts) ?? parts[0]
    geometry.computeVertexNormals()
    cache.set(type, geometry)
  }
  return geometry
}
