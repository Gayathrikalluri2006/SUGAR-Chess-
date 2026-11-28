import { NextResponse } from 'next/server'
import {
  chessFromRoom,
  getPublicRoom,
  loadRoom,
  normalizeCode,
  resultFor,
  saveRoom,
  sideForPlayer,
} from '@/lib/rooms'

const SQUARE = /^[a-h][1-8]$/
const PROMOTION = /^[qrbn]$/

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code)
  const body = await req.json().catch(() => ({}))
  const { playerId, from, to, promotion } = body

  if (!SQUARE.test(String(from)) || !SQUARE.test(String(to))) {
    return NextResponse.json({ error: 'Invalid squares' }, { status: 400 })
  }
  if (promotion !== undefined && !PROMOTION.test(String(promotion))) {
    return NextResponse.json({ error: 'Invalid promotion' }, { status: 400 })
  }

  const room = await loadRoom(code)
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 })
  if (room.status !== 'playing') return NextResponse.json({ error: 'Game is not active' }, { status: 409 })

  const side = sideForPlayer(room, playerId)
  if (!side) return NextResponse.json({ error: 'Not a player in this room' }, { status: 403 })

  const chess = chessFromRoom(room)
  if (chess.turn() !== side) return NextResponse.json({ error: 'Not your turn' }, { status: 409 })

  let move
  try {
    move = chess.move(promotion ? { from, to, promotion } : { from, to })
  } catch {
    return NextResponse.json({ error: 'Illegal move' }, { status: 400 })
  }

  room.pgn = chess.pgn()
  room.fen = chess.fen()
  room.moves.push({
    san: move.san,
    from: move.from,
    to: move.to,
    color: move.color,
    captured: move.captured,
    promotion: move.promotion,
  })
  const result = resultFor(chess, side)
  if (result) {
    room.status = 'over'
    room.result = result
  }
  room.version++
  await saveRoom(room)

  return NextResponse.json(await getPublicRoom(code, playerId))
}
