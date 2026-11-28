import { Chess } from 'chess.js'
import type { Side } from './room-types'

export const GLYPHS: Record<string, string> = {
  p: '♟',
  n: '♞',
  b: '♝',
  r: '♜',
  q: '♛',
  k: '♚',
}

const START_COUNTS: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 }
const ORDER = ['q', 'r', 'b', 'n', 'p']
const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 }

export function squareToPosition(square: string): [number, number] {
  const file = square.charCodeAt(0) - 97
  const rank = Number(square[1]) - 1
  return [file - 3.5, 3.5 - rank]
}

/** Pieces each side has captured, plus material advantage. */
export function capturedFromFen(fen: string) {
  const placement = fen.split(' ')[0]
  const counts: Record<Side, Record<string, number>> = { w: {}, b: {} }
  for (const ch of placement) {
    if (!/[pnbrqk]/i.test(ch)) continue
    const side: Side = ch === ch.toUpperCase() ? 'w' : 'b'
    const t = ch.toLowerCase()
    counts[side][t] = (counts[side][t] ?? 0) + 1
  }
  const takenBy = (side: Side) => {
    const opp: Side = side === 'w' ? 'b' : 'w'
    const list: string[] = []
    for (const t of ORDER) {
      const missing = Math.max(0, START_COUNTS[t] - (counts[opp][t] ?? 0))
      for (let i = 0; i < missing; i++) list.push(t)
    }
    return list
  }
  const material = (side: Side) => ORDER.reduce((s, t) => s + (counts[side][t] ?? 0) * VALUE[t], 0)
  return {
    w: takenBy('w'),
    b: takenBy('b'),
    advantage: material('w') - material('b'),
  }
}

export function checkSquare(chess: Chess): string | null {
  if (!chess.inCheck()) return null
  const turn = chess.turn()
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === 'k' && cell.color === turn) return cell.square
    }
  }
  return null
}
