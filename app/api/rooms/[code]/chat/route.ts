import { NextResponse } from 'next/server'
import { addChat, getPublicRoom, loadRoom, normalizeCode, sideForPlayer } from '@/lib/rooms'
import { EMOJI_REACTIONS } from '@/lib/room-types'

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code)
  const body = await req.json().catch(() => ({}))
  const room = await loadRoom(code)
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 })

  const side = sideForPlayer(room, body.playerId)
  if (!side) return NextResponse.json({ error: 'Only players can chat' }, { status: 403 })

  const kind = body.kind === 'emoji' ? 'emoji' : 'text'
  const text = String(body.text ?? '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 200)
  if (!text) return NextResponse.json({ error: 'Empty message' }, { status: 400 })
  if (kind === 'emoji' && !EMOJI_REACTIONS.includes(text)) {
    return NextResponse.json({ error: 'Unknown reaction' }, { status: 400 })
  }

  const player = side === 'w' ? room.white : room.black
  await addChat(code, {
    id: crypto.randomUUID(),
    side,
    name: player?.name ?? 'Player',
    text,
    kind,
    ts: Date.now(),
  })

  return NextResponse.json(await getPublicRoom(code, body.playerId))
}
