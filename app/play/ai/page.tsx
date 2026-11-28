import type { Metadata } from 'next'
import { AiGame } from '@/components/game/ai-game'
import { DIFFICULTIES, type DifficultyId } from '@/lib/chess-ai'

export const metadata: Metadata = {
  title: 'Versus the Oracle — Aether Chess',
  description: 'Challenge the Oracle AI on a holographic 3D board.',
}

export default async function AiPage({ searchParams }: { searchParams: Promise<{ level?: string; side?: string }> }) {
  const sp = await searchParams
  const level = (DIFFICULTIES.some((d) => d.id === sp.level) ? sp.level : 'adept') as DifficultyId
  const side = sp.side === 'b' ? 'b' : 'w'
  return <AiGame key={`${level}-${side}`} difficulty={level} playerSide={side} />
}
