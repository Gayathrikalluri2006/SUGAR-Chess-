'use client'

import Link from 'next/link'
import { Chess } from 'chess.js'
import { RotateCcw, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { MoveRecord, Side } from '@/lib/room-types'
import { DIMENSIONS, type Dimension } from '@/lib/themes'
import { DIFFICULTIES, type AiMove, type DifficultyId } from '@/lib/chess-ai'
import { capturedFromFen, checkSquare } from '@/lib/chess-utils'
import { sfx } from '@/lib/sound'
import { GameShell } from './game-shell'
import { useBoardInteraction } from './use-board-interaction'
import { MoveList, PlayerCard, ResultOverlay } from './hud'
import { PromotionPicker } from './promotion-picker'
import type { FloatingEmoji } from './floating-emojis'
import { cn } from '@/lib/utils'

const ORACLE_REPLIES: Record<string, string[]> = {
  default: ['🧠', '😎', '⚡', '👑'],
  '😂': ['😂', '😎'],
  '🔥': ['🔥', '⚡'],
  '💀': ['💀', '🫡'],
  '🤝': ['🤝', '🫡'],
}

function resultOf(chess: Chess): { winner: Side | null; reason: string } | null {
  if (chess.isCheckmate()) return { winner: chess.turn() === 'w' ? 'b' : 'w', reason: 'checkmate' }
  if (chess.isStalemate()) return { winner: null, reason: 'stalemate' }
  if (chess.isThreefoldRepetition()) return { winner: null, reason: 'repetition' }
  if (chess.isInsufficientMaterial()) return { winner: null, reason: 'insufficient material' }
  if (chess.isDraw()) return { winner: null, reason: 'the fifty-move rule' }
  return null
}

export function AiGame({ difficulty, playerSide }: { difficulty: DifficultyId; playerSide: Side }) {
  const level = DIFFICULTIES.find((d) => d.id === difficulty) ?? DIFFICULTIES[1]
  const [history, setHistory] = useState<{ fen: string; move: MoveRecord }[]>([])
  const [resigned, setResigned] = useState(false)
  const [thinking, setThinking] = useState(false)
  const [dimension, setDimension] = useState<Dimension>(DIMENSIONS[0])
  const [emojis, setEmojis] = useState<FloatingEmoji[]>([])
  const workerRef = useRef<Worker | null>(null)
  const requestRef = useRef(0)

  const startFen = useMemo(() => new Chess().fen(), [])
  const fen = history.at(-1)?.fen ?? startFen
  const chess = useMemo(() => new Chess(fen), [fen])
  const aiSide: Side = playerSide === 'w' ? 'b' : 'w'
  const gameResult = resigned ? { winner: aiSide, reason: 'resignation' } : resultOf(chess)

  useEffect(() => {
    const worker = new Worker(new URL('../../lib/ai.worker.ts', import.meta.url), { type: 'module' })
    workerRef.current = worker
    return () => worker.terminate()
  }, [])

  const spawn = (items: FloatingEmoji[]) => {
    setEmojis((list) => [...list.slice(-12), ...items])
    const ids = new Set(items.map((i) => i.id))
    setTimeout(() => setEmojis((list) => list.filter((e) => !ids.has(e.id))), 2800)
  }

  const apply = (from: string, to: string, promotion?: string) => {
    const next = new Chess(fen)
    let m
    try {
      m = next.move(promotion ? { from, to, promotion } : { from, to })
    } catch {
      return false
    }
    if (next.isGameOver()) sfx.end()
    else if (next.inCheck()) sfx.check()
    else if (m.captured) sfx.capture()
    else sfx.move()
    setHistory((h) => [
      ...h,
      { fen: next.fen(), move: { san: m.san, from: m.from, to: m.to, color: m.color, captured: m.captured, promotion: m.promotion } },
    ])
    return true
  }

  useEffect(() => {
    if (chess.turn() !== aiSide || chess.isGameOver() || resigned) return
    const worker = workerRef.current
    if (!worker) return
    const id = ++requestRef.current
    setThinking(true)
    const started = performance.now()
    const handler = (event: MessageEvent<{ id: number; move: AiMove | null }>) => {
      if (event.data.id !== id) return
      worker.removeEventListener('message', handler)
      const delay = Math.max(0, 550 - (performance.now() - started))
      setTimeout(() => {
        if (requestRef.current !== id) return
        setThinking(false)
        const mv = event.data.move
        if (mv) {
          apply(mv.from, mv.to, mv.promotion)
          if (Math.random() < 0.12) {
            const pool = ORACLE_REPLIES.default
            spawn([{ id: `ai-${Date.now()}`, emoji: pool[Math.floor(Math.random() * pool.length)], mine: false }])
          }
        }
      }, delay)
    }
    worker.addEventListener('message', handler)
    worker.postMessage({ id, fen, depth: level.depth, noise: level.noise })
    return () => {
      worker.removeEventListener('message', handler)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, aiSide, resigned, level.depth, level.noise])

  const interaction = useBoardInteraction(fen, gameResult || thinking ? null : playerSide, (f, t, p) => apply(f, t, p))

  const react = (emoji: string) => {
    sfx.pop()
    spawn([{ id: `me-${Date.now()}-${Math.random()}`, emoji, mine: true }])
    const pool = ORACLE_REPLIES[emoji] ?? ORACLE_REPLIES.default
    setTimeout(() => {
      sfx.pop()
      spawn([{ id: `ai-${Date.now()}`, emoji: pool[Math.floor(Math.random() * pool.length)], mine: false }])
    }, 900)
  }

  const reset = () => {
    requestRef.current++
    setThinking(false)
    setResigned(false)
    setHistory([])
  }

  const undo = () => {
    requestRef.current++
    setThinking(false)
    setHistory((h) => {
      let next = h.slice(0, -1)
      while (next.length && new Chess(next.at(-1)!.fen).turn() !== playerSide) next = next.slice(0, -1)
      return next
    })
  }

  const moves = history.map((h) => h.move)
  const last = moves.at(-1)
  const captured = capturedFromFen(fen)
  const adv = (s: Side) => (s === 'w' ? Math.max(0, captured.advantage) : Math.max(0, -captured.advantage))
  const turn = chess.turn()
  const victory = gameResult ? (gameResult.winner === null ? null : gameResult.winner === playerSide) : null

  return (
    <GameShell
      title={
        <div className="glass flex items-center gap-2 rounded-full px-4 py-2">
          <span className="size-2 rounded-full bg-aether-cyan shadow-[0_0_10px] shadow-aether-cyan" aria-hidden="true" />
          <span className="text-sm font-semibold">Oracle</span>
          <span className="hidden text-xs text-muted-foreground sm:inline">· {level.label}</span>
        </div>
      }
      dimension={dimension}
      onDimensionChange={setDimension}
      board={{
        fen,
        orientation: playerSide,
        selected: interaction.selected,
        targets: interaction.targets,
        lastMove: last ? { from: last.from, to: last.to, captured: last.captured } : null,
        checkSquare: checkSquare(chess),
        onSquareClick: interaction.onSquareClick,
      }}
      topCard={
        <PlayerCard
          name={`The Oracle · ${level.label}`}
          side={aiSide}
          active={!gameResult && turn === aiSide}
          thinking={thinking}
          captured={captured[aiSide]}
          advantage={adv(aiSide)}
          subtitle={level.description}
        />
      }
      bottomCard={
        <PlayerCard
          name="You"
          side={playerSide}
          active={!gameResult && turn === playerSide}
          captured={captured[playerSide]}
          advantage={adv(playerSide)}
        />
      }
      panelLabel="Moves and controls"
      panel={
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <section className="min-h-0 flex-1 overflow-y-auto">
            <h2 className="mb-2 text-xs tracking-[0.25em] text-muted-foreground uppercase">Moves</h2>
            <MoveList moves={moves} />
          </section>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={undo}
              disabled={history.length === 0}
              className="flex h-10 items-center justify-center gap-2 rounded-full bg-white/10 text-sm transition hover:bg-white/15 disabled:opacity-40"
            >
              <Undo2 className="size-4" aria-hidden="true" />
              Undo
            </button>
            <button
              type="button"
              onClick={reset}
              className="flex h-10 items-center justify-center gap-2 rounded-full bg-white/10 text-sm transition hover:bg-white/15"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Restart
            </button>
          </div>
          {!gameResult && (
            <button
              type="button"
              onClick={() => setResigned(true)}
              className="h-10 rounded-full border border-destructive/40 text-sm text-destructive transition hover:bg-destructive/10"
            >
              Resign
            </button>
          )}
          <div className="flex gap-1 rounded-full bg-white/5 p-1" role="group" aria-label="Difficulty">
            {DIFFICULTIES.map((d) => (
              <Link
                key={d.id}
                href={`/play/ai?level=${d.id}&side=${playerSide}`}
                className={cn(
                  'flex-1 rounded-full py-1.5 text-center text-xs transition',
                  d.id === level.id ? 'bg-white/15 text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
                aria-current={d.id === level.id ? 'page' : undefined}
              >
                {d.label}
              </Link>
            ))}
          </div>
        </div>
      }
      emojis={emojis}
      onReact={react}
      overlay={
        <>
          {interaction.pendingPromotion && <PromotionPicker onChoose={interaction.choosePromotion} />}
          {gameResult && (
            <ResultOverlay
              title={victory === null ? 'Draw' : victory ? 'Victory' : 'Defeat'}
              subtitle={`${gameResult.winner ? (gameResult.winner === playerSide ? 'You win' : 'The Oracle wins') : 'Balanced'} by ${gameResult.reason}`}
              victory={victory}
            >
              <button
                type="button"
                onClick={reset}
                className="h-12 rounded-full bg-gradient-to-r from-aether-gold via-primary to-aether-cyan font-semibold text-black transition hover:brightness-110"
              >
                Play again
              </button>
              <Link href="/" className="flex h-12 items-center justify-center rounded-full bg-white/10 text-sm transition hover:bg-white/15">
                Back to home
              </Link>
            </ResultOverlay>
          )}
        </>
      }
    />
  )
}
