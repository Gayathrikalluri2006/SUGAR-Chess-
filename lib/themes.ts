export interface Dimension {
  id: 'nebula' | 'ember' | 'hologram'
  name: string
  tag: string
  blurb: string
  bg: string
  lightSquare: string
  darkSquare: string
  frame: string
  accent: string
  accent2: string
  whitePiece: string
  blackPiece: string
  hologram: boolean
}

export const DIMENSIONS: Dimension[] = [
  {
    id: 'nebula',
    name: 'Nebula',
    tag: '3D',
    blurb: 'Pearl and obsidian adrift in a violet galaxy.',
    bg: '#07060f',
    lightSquare: '#4a3d7a',
    darkSquare: '#15102b',
    frame: '#0c0a1a',
    accent: '#a78bfa',
    accent2: '#22d3ee',
    whitePiece: '#f1ecff',
    blackPiece: '#1b1233',
    hologram: false,
  },
  {
    id: 'ember',
    name: 'Ember Shrine',
    tag: '4D',
    blurb: 'Candlelit gold forged in an ancient ash kingdom.',
    bg: '#0a0604',
    lightSquare: '#6b4626',
    darkSquare: '#1e120a',
    frame: '#120a05',
    accent: '#f5b94a',
    accent2: '#ff6b3d',
    whitePiece: '#fbeacb',
    blackPiece: '#1c100a',
    hologram: false,
  },
  {
    id: 'hologram',
    name: 'Hologram',
    tag: '5D',
    blurb: 'Pure light. Pieces rendered as living holograms.',
    bg: '#02080b',
    lightSquare: '#0f3e48',
    darkSquare: '#041519',
    frame: '#030c10',
    accent: '#5eead4',
    accent2: '#f0abfc',
    whitePiece: '#67e8f9',
    blackPiece: '#f472b6',
    hologram: true,
  },
]

export function getDimension(id: string | null | undefined) {
  return DIMENSIONS.find((d) => d.id === id) ?? DIMENSIONS[0]
}
