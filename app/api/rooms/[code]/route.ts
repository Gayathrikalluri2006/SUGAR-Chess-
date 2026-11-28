import { NextResponse } from 'next/server'
import { getPublicRoom, normalizeCode } from '@/lib/rooms'

export const dynamic = 'force-dynamic'

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code)
  const pid = new URL(req.url).searchParams.get('pid')
  const room = await getPublicRoom(code, pid)
  if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 })
  return NextResponse.json(room, { headers: { 'Cache-Control': 'no-store' } })
}
