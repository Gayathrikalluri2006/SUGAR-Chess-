'use client'

import { Crown, Sparkles } from 'lucide-react'
import { DIMENSIONS, type Dimension } from '@/lib/themes'
import { GLYPHS } from '@/lib/chess-utils'
import type { MoveRecord, Side } from '@/lib/room-types'
import { cn } from '@/lib/utils'

export function PlayerCard({
  name,
  side,
  active,
  online = true,
  captured,
  advantage,
  subtitle,
  thinking = false,
}: {
  name: string
  side: Side
  active: boolean
  online?: boolean
  captured: string[]
  advantage: number
  subtitle?: string
  thinking?: boolean
}) {
  return (
    <div
      className={cn(
        'glass flex min-w-0 items-center gap-3 rounded-2xl px-3 py-2 transition-all duration-500',
        active && 'holo-border shadow-[0_0_40px_-8px] shadow-primary/60',
      )}
    >
      <div
        className={cn(
          'relative flex size-10 shrink-0 items-center justify-center rounded-xl text-xl',
          side === 'w' ? 'bg-white/90 text-black' : 'bg-black/80 text-white ring-1 ring-white/20',
        )}
        aria-hidden="true"
      >
        {GLYPHS.k}
        <span
          className={cn(
            'absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-background',
            online ? 'bg-emerald-400' : 'bg-zinc-500',
          )}
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold">{name}</p>
          {advantage > 0 && <span className="text-xs font-medium text-aether-gold">+{advantage}</span>}
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {thinking ? (
            <span className="inline-flex items-center gap-1 text-aether-cyan">
              <Sparkles className="size-3 animate-pulse" aria-hidden="true" />
              Calculating futures…
            </span>
          ) : active ? (
            <span className="text-primary">To move</span>
          ) : (
            subtitle ?? (side === 'w' ? 'White' : 'Black')
          )}
        </p>
      </div>
      <div className="hidden max-w-[40%] flex-wrap justify-end text-base leading-none opacity-80 sm:flex" aria-label="Captured pieces">
        {captured.map((p, i) => (
          <span key={i} aria-hidden="true">
            {GLYPHS[p]}
          </span>
        ))}
      </div>
    </div>
  )
}

export function DimensionSwitcher({ value, onChange }: { value: Dimension; onChange: (d: Dimension) => void }) {
  return (
    <div className="glass flex items-center gap-1 rounded-full p-1" role="radiogroup" aria-label="Board dimension">
      {DIMENSIONS.map((d) => (
        <button
          key={d.id}
          type="button"
          role="radio"
          aria-checked={value.id === d.id}
          onClick={() => onChange(d)}
          className={cn(
            'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition',
            value.id === d.id ? 'bg-white/15 text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
          title={d.blurb}
        >
          <span className="size-2 rounded-full" style={{ background: d.accent, boxShadow: `0 0 10px ${d.accent}` }} />
          <span className="font-semibold">{d.tag}</span>
          <span className="hidden md:inline">{d.name}</span>
        </button>
      ))}
    </div>
  )
}

export function MoveList({ moves }: { moves: MoveRecord[] }) {
  const pairs: [MoveRecord, MoveRecord | undefined][] = []
  for (let i = 0; i < moves.length; i += 2) pairs.push([moves[i], moves[i + 1]])
  if (pairs.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">The board awaits the first move.</p>
  }
  return (
    <ol className="grid grid-cols-[auto_1fr_1fr] gap-x-3 gap-y-1 font-mono text-sm">
      {pairs.map(([w, b], i) => (
        <li key={i} className="contents">
          <span className="text-muted-foreground">{i + 1}.</span>
          <span className={cn(i === pairs.length - 1 && !b && 'text-primary')}>{w.san}</span>
          <span className={cn(i === pairs.length - 1 && b && 'text-primary')}>{b?.san ?? ''}</span>
        </li>
      ))}
    </ol>
  )
}

export function ResultOverlay({
  title,
  subtitle,
  victory,
  children,
}: {
  title: string
  subtitle: string
  victory: boolean | null
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <div className="glass holo-border w-full max-w-sm rounded-3xl p-8 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-aether-gold via-primary to-aether-cyan shadow-[0_0_60px] shadow-primary/50">
          <Crown className="size-8 text-black" aria-hidden="true" />
        </div>
        <h2 id="result-title" className={cn('mt-5 font-display text-5xl italic', victory !== false && 'text-holo')}>
          {title}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
        <div className="mt-6 flex flex-col gap-2">{children}</div>
      </div>
    </div>
  )
}
