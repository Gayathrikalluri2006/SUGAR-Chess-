import { Chess, type Move, type PieceSymbol } from 'chess.js'

const VALUES: Record<PieceSymbol, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }

// Piece-square tables from White's perspective, index 0 = a8.
const PST: Record<PieceSymbol, number[]> = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0,
    0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15,
    20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10,
    5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10,
    -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0,
    0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0,
    -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10,
    -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40,
    -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20,
    -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20,
  ],
}

const MATE = 100000

function evaluate(chess: Chess) {
  let score = 0
  const board = chess.board()
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c]
      if (!piece) continue
      const idx = piece.color === 'w' ? r * 8 + c : (7 - r) * 8 + c
      const value = VALUES[piece.type] + PST[piece.type][idx]
      score += piece.color === 'w' ? value : -value
    }
  }
  return chess.turn() === 'w' ? score : -score
}

function orderMoves(moves: Move[]) {
  return moves.sort((a, b) => scoreMove(b) - scoreMove(a))
}

function scoreMove(m: Move) {
  let s = 0
  if (m.captured) s += 10 * VALUES[m.captured] - VALUES[m.piece]
  if (m.promotion) s += VALUES[m.promotion]
  if (m.san.includes('+')) s += 50
  return s
}

function negamax(chess: Chess, depth: number, alpha: number, beta: number, ply: number): number {
  const moves = chess.moves({ verbose: true })
  if (moves.length === 0) return chess.inCheck() ? -MATE + ply : 0
  if (depth === 0) return evaluate(chess)
  if (chess.isDraw()) return 0

  let best = -Infinity
  for (const m of orderMoves(moves)) {
    chess.move({ from: m.from, to: m.to, promotion: m.promotion })
    const score = -negamax(chess, depth - 1, -beta, -alpha, ply + 1)
    chess.undo()
    if (score > best) best = score
    if (score > alpha) alpha = score
    if (alpha >= beta) break
  }
  return best
}

export interface AiMove {
  from: string
  to: string
  promotion?: string
}

export function findBestMove(fen: string, depth: number, noise = 0): AiMove | null {
  const chess = new Chess(fen)
  const moves = orderMoves(chess.moves({ verbose: true }))
  if (moves.length === 0) return null

  let bestMove = moves[0]
  let bestScore = -Infinity
  let alpha = -Infinity
  for (const m of moves) {
    chess.move({ from: m.from, to: m.to, promotion: m.promotion })
    const score = -negamax(chess, depth - 1, -Infinity, -alpha, 1) + (noise ? (Math.random() - 0.5) * noise : 0)
    chess.undo()
    if (score > bestScore) {
      bestScore = score
      bestMove = m
    }
    if (score > alpha) alpha = score
  }
  return { from: bestMove.from, to: bestMove.to, promotion: bestMove.promotion }
}

export const DIFFICULTIES = [
  { id: 'novice', label: 'Novice', description: 'Playful & forgiving', depth: 1, noise: 180 },
  { id: 'adept', label: 'Adept', description: 'Sees two moves ahead', depth: 2, noise: 30 },
  { id: 'oracle', label: 'Oracle', description: 'Ruthless calculation', depth: 3, noise: 0 },
] as const

export type DifficultyId = (typeof DIFFICULTIES)[number]['id']
