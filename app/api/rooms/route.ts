import { NextResponse } from 'next/server'
import { createRoom, sanitizeName } from '@/lib/rooms'

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const name = sanitizeName(body.name, 'Challenger')
  const side = body.side === 'w' || body.side === 'b' ? body.side : 'random'
  try {
    const { room, playerId, side: seat } = await createRoom(name, side)
    return NextResponse.json({ code: room.code, playerId, side: seat })
  } catch (error) {
    console.error('Could not create room:', error)
    return NextResponse.json({ error: 'Could not create room' }, { status: 500 })
  }
}
