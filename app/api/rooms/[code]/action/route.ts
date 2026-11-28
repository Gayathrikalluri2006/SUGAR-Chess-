import { NextResponse } from 'next/server'
import { Chess } from 'chess.js'
import { addChat, getPublicRoom, loadRoom, normalizeCode, saveRoom, sideForPlayer, systemMessage } from '@/lib/rooms'

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code)
  const body = await req.json().catch(() => ({}))
  const room = await loadRoom(code)
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 })

  const side = sideForPlayer(room, body.playerId)
  if (!side) return NextResponse.json({ error: 'Not a player in this room' }, { status: 403 })
  const me = side === 'w' ? room.white : room.black

  if (body.action === 'resign') {
    if (room.status !== 'playing') return NextResponse.json({ error: 'Game is not active' }, { status: 409 })
    room.status = 'over'
    room.result = { winner: side === 'w' ? 'b' : 'w', reason: 'resignation' }
    room.version++
    await saveRoom(room)
    await addChat(code, systemMessage(`${me?.name} resigned.`))
  } else if (body.action === 'rematch') {
    if (room.status !== 'over') return NextResponse.json({ error: 'Game still running' }, { status: 409 })
    const chess = new Chess()
    const previousWhite = room.white
    room.white = room.black
    room.black = previousWhite
    room.pgn = ''
    room.fen = chess.fen()
    room.moves = []
    room.result = null
    room.status = room.white && room.black ? 'playing' : 'waiting'
    room.round++
    room.version++
    await saveRoom(room)
    await addChat(code, systemMessage(`Round ${room.round} begins. Colors have been swapped.`))
  } else {
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  }

  return NextResponse.json(await getPublicRoom(code, body.playerId))
}
