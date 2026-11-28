import type { Metadata } from 'next'
import { OnlineGame } from '@/components/game/online-game'
import { normalizeCode } from '@/lib/rooms'

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const code = normalizeCode((await params).code)
  return {
    title: `Room ${code} — Aether Chess`,
    description: `You have been challenged to a duel. Join room ${code} on Aether Chess.`,
  }
}

export default async function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code)
  return <OnlineGame code={code} />
}
