import { NextResponse } from 'next/server'
import { addChat, loadRoom, normalizeCode, sanitizeName, saveRoom, sideForPlayer, systemMessage } from '@/lib/rooms'
import type { JoinResponse } from '@/lib/room-types'

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code)
  const body = await req.json().catch(() => ({}))
  const room = await loadRoom(code)
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 })

  const existing = sideForPlayer(room, body.playerId)
  if (existing) {
    return NextResponse.json<JoinResponse>({ code, playerId: body.playerId, side: existing })
  }

  const name = sanitizeName(body.name, 'Rival')
  const seat = !room.white ? 'w' : !room.black ? 'b' : null
  if (!seat) {
    return NextResponse.json<JoinResponse>({ code, playerId: '', side: 'spectator' })
  }

  const player = { id: crypto.randomUUID(), name }
  if (seat === 'w') room.white = player
  else room.black = player
  if (room.white && room.black && room.status === 'waiting') room.status = 'playing'
  room.version++
  await saveRoom(room)
  await addChat(code, systemMessage(`${name} entered the arena as ${seat === 'w' ? 'White' : 'Black'}. Let the duel begin.`))

  return NextResponse.json<JoinResponse>({ code, playerId: player.id, side: seat })
}
