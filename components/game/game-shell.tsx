'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { ArrowLeft, MessageCircle, X } from 'lucide-react'
import { useState } from 'react'
import { EMOJI_REACTIONS, type Side } from '@/lib/room-types'
import type { Dimension } from '@/lib/themes'
import type { BoardTarget, LastMoveInfo } from '@/components/three/board-3d'
import { DimensionSwitcher } from './hud'
import { FloatingEmojis, type FloatingEmoji } from './floating-emojis'
import { cn } from '@/lib/utils'

const Board3D = dynamic(() => import('@/components/three/board-3d'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="size-14 animate-spin rounded-full border-2 border-white/10 border-t-primary" aria-label="Loading board" />
    </div>
  ),
})

interface GameShellProps {
  title: React.ReactNode
  headerExtra?: React.ReactNode
  dimension: Dimension
  onDimensionChange: (d: Dimension) => void
  board: {
    fen: string
    orientation: Side
    selected: string | null
    targets: BoardTarget[]
    lastMove: LastMoveInfo | null
    checkSquare: string | null
    onSquareClick: (square: string) => void
  }
  topCard: React.ReactNode
  bottomCard: React.ReactNode
  status?: React.ReactNode
  panel: React.ReactNode
  panelLabel: string
  emojis: FloatingEmoji[]
  onReact: (emoji: string) => void
  overlay?: React.ReactNode
}

export function GameShell(props: GameShellProps) {
  const [panelOpen, setPanelOpen] = useState(false)

  return (
    <main className="relative h-dvh w-full overflow-hidden" style={{ background: props.dimension.bg }}>
      <div className="absolute inset-0">
        <Board3D dimension={props.dimension} {...props.board} />
      </div>

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at top, ${props.dimension.accent}1f, transparent 55%)`,
        }}
        aria-hidden="true"
      />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between gap-2 p-3 md:p-4">
        <div className="pointer-events-auto flex min-w-0 items-center gap-2">
          <Link
            href="/"
            className="glass flex size-10 shrink-0 items-center justify-center rounded-full transition hover:bg-white/10"
            aria-label="Back to home"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
          <div className="min-w-0">{props.title}</div>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          {props.headerExtra}
          <div className="hidden sm:block">
            <DimensionSwitcher value={props.dimension} onChange={props.onDimensionChange} />
          </div>
          <button
            type="button"
            onClick={() => setPanelOpen((v) => !v)}
            className="glass flex size-10 items-center justify-center rounded-full transition hover:bg-white/10 lg:hidden"
            aria-label={panelOpen ? `Close ${props.panelLabel}` : `Open ${props.panelLabel}`}
            aria-expanded={panelOpen}
          >
            {panelOpen ? <X className="size-4" aria-hidden="true" /> : <MessageCircle className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </header>

      <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center px-3 sm:hidden">
        <div className="pointer-events-auto">
          <DimensionSwitcher value={props.dimension} onChange={props.onDimensionChange} />
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-28 z-10 px-3 sm:top-20 md:px-4 lg:right-[22rem]">
        <div className="pointer-events-auto mx-auto max-w-md">{props.topCard}</div>
      </div>

      {props.status && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 justify-center lg:right-[22rem]">
          {props.status}
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 space-y-2 px-3 pb-3 md:px-4 md:pb-4 lg:right-[22rem]">
        <div className="pointer-events-auto mx-auto max-w-md">{props.bottomCard}</div>
        <div className="pointer-events-auto mx-auto flex max-w-md justify-center">
          <div className="glass flex max-w-full gap-0.5 overflow-x-auto rounded-full p-1" role="group" aria-label="Send a reaction">
            {EMOJI_REACTIONS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => props.onReact(e)}
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-xl transition hover:scale-125 hover:bg-white/10 active:scale-95"
                aria-label={`React with ${e}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      </div>

      <aside
        className={cn(
          'glass absolute top-0 right-0 bottom-0 z-30 flex w-full max-w-[22rem] flex-col rounded-l-3xl p-4 pt-20 transition-transform duration-500 lg:translate-x-0 lg:rounded-none lg:pt-20',
          panelOpen ? 'translate-x-0' : 'translate-x-full',
        )}
        aria-label={props.panelLabel}
      >
        {props.panel}
      </aside>

      <FloatingEmojis items={props.emojis} />
      {props.overlay}
    </main>
  )
}
