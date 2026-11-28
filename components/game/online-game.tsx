'use client'

import Link from 'next/link'
import useSWR from 'swr'
import { Chess } from 'chess.js'
import { Check, Copy, Share2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { JoinResponse, PublicRoom, Side } from '@/lib/room-types'
import { DIMENSIONS, type Dimension } from '@/lib/themes'
import { capturedFromFen, checkSquare } from '@/lib/chess-utils'
import { postJson, readName, readSession, writeSession, type RoomSession } from '@/lib/session'
import { sfx } from '@/lib/sound'
import { GameShell } from './game-shell'
import { useBoardInteraction } from './use-board-interaction'
import { MoveList, PlayerCard, ResultOverlay } from './hud'
import { ChatPanel } from './chat-panel'
import type { FloatingEmoji } from './floating-emojis'
import { PromotionPicker as PromotionPickerLazy } from './promotion-picker'
import { cn } from '@/lib/utils'

const fetcher = async (url: string) => {
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) throw Object.assign(new Error('Room unavailable'), { status: res.status })
  return (await res.json()) as PublicRoom
}

export function OnlineGame({ code }: { code: string }) {
  const [session, setSession] = useState<RoomSession | null | undefined>(undefined)

  useEffect(() => {
    setSession(readSession(code))
  }, [code])

  if (session === undefined) return <FullscreenLoader />
  if (!session) return <JoinGate code={code} onJoined={setSession} />
  return <OnlineBoard code={code} session={session} />
}

function FullscreenLoader() {
  return (
    <main className="flex h-dvh items-center justify-center">
      <div className="size-14 animate-spin rounded-full border-2 border-white/10 border-t-primary" aria-label="Loading" />
    </main>
  )
}

function JoinGate({ code, onJoined }: { code: string; onJoined: (s: RoomSession) => void }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => setName(readName()), [])

  const join = async () => {
    setBusy(true)
    setError('')
    try {
      const res = await postJson<JoinResponse>(`/api/rooms/${code}/join`, { name })
      if (res.side === 'spectator') {
        setError('This arena is full. Both seats are taken.')
        return
      }
      const s = { playerId: res.playerId, name: name.trim() || 'Rival' }
      writeSession(code, s)
      onJoined(s)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not join')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden p-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgb(167_139_250/0.25),transparent_60%)]" aria-hidden="true" />
      <form
        className="glass holo-border relative w-full max-w-sm rounded-3xl p-8 text-center"
        onSubmit={(e) => {
          e.preventDefault()
          join()
        }}
      >
        <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase">You have been challenged</p>
        <h1 className="mt-3 font-display text-5xl italic">Enter the arena</h1>
        <p className="mt-4 font-mono text-3xl tracking-[0.4em] text-holo">{code}</p>
        <label htmlFor="join-name" className="sr-only">
          Your name
        </label>
        <input
          id="join-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={24}
          placeholder="Your name"
          className="mt-6 h-12 w-full rounded-full border border-white/10 bg-white/5 px-5 text-center outline-none placeholder:text-muted-foreground focus:border-primary"
        />
        {error && (
          <p className="mt-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="mt-4 h-12 w-full rounded-full bg-gradient-to-r from-aether-gold via-primary to-aether-cyan font-semibold text-black transition hover:brightness-110 disabled:opacity-60"
        >
          {busy ? 'Opening portal…' : 'Join duel'}
        </button>
        <Link href="/" className="mt-4 inline-block text-sm text-muted-foreground hover:text-foreground">
          Back to home
        </Link>
      </form>
    </main>
  )
}

function OnlineBoard({ code, session }: { code: string; session: RoomSession }) {
  const { data: room, error, mutate } = useSWR(`/api/rooms/${code}?pid=${session.playerId}`, fetcher, {
    refreshInterval: 1000,
    dedupingInterval: 500,
    keepPreviousData: true,
  })
  const [dimension, setDimension] = useState<Dimension>(DIMENSIONS[0])
  const [optimisticFen, setOptimisticFen] = useState<string | null>(null)
  const [emojis, setEmojis] = useState<FloatingEmoji[]>([])
  const [copied, setCopied] = useState(false)
  const seenChat = useRef<Set<string> | null>(null)
  const prevFen = useRef<string | null>(null)
  const prevStatus = useRef<string | null>(null)

  const you = room?.you ?? 'spectator'
  const mySide: Side | null = you === 'spectator' ? null : you
  const fen = optimisticFen ?? room?.fen ?? new Chess().fen()
  const chess = useMemo(() => new Chess(fen), [fen])

  useEffect(() => {
    if (!room) return
    if (seenChat.current === null) {
      seenChat.current = new Set(room.chat.map((m) => m.id))
      return
    }
    const fresh = room.chat.filter((m) => !seenChat.current!.has(m.id))
    fresh.forEach((m) => seenChat.current!.add(m.id))
    const incoming = fresh.filter((m) => m.kind === 'emoji' && m.side !== you)
    if (incoming.length) {
      sfx.pop()
      spawn(incoming.map((m) => ({ id: m.id, emoji: m.text, mine: false })))
    }
  }, [room, you])

  useEffect(() => {
    if (!room) return
    if (optimisticFen && room.fen !== optimisticFen && room.moves.length === 0) setOptimisticFen(null)
    if (optimisticFen && room.fen === optimisticFen) setOptimisticFen(null)
    if (prevFen.current && prevFen.current !== room.fen) {
      const last = room.moves.at(-1)
      if (last && last.color !== mySide) {
        if (new Chess(room.fen).inCheck()) sfx.check()
        else if (last.captured) sfx.capture()
        else sfx.move()
      }
    }
    if (prevStatus.current && prevStatus.current !== 'over' && room.status === 'over') sfx.end()
    prevFen.current = room.fen
    prevStatus.current = room.status
  }, [room, optimisticFen, mySide])

  const spawn = (items: FloatingEmoji[]) => {
    setEmojis((list) => [...list.slice(-12), ...items])
    const ids = new Set(items.map((i) => i.id))
    setTimeout(() => setEmojis((list) => list.filter((e) => !ids.has(e.id))), 2800)
  }

  const canMove = room?.status === 'playing' ? mySide : null

  const makeMove = async (from: string, to: string, promotion?: string) => {
    const preview = new Chess(fen)
    try {
      const m = preview.move(promotion ? { from, to, promotion } : { from, to })
      if (preview.inCheck()) sfx.check()
      else if (m.captured) sfx.capture()
      else sfx.move()
    } catch {
      return
    }
    setOptimisticFen(preview.fen())
    try {
      const updated = await postJson<PublicRoom>(`/api/rooms/${code}/move`, { playerId: session.playerId, from, to, promotion })
      await mutate(updated, { revalidate: false })
    } catch {
      await mutate()
    } finally {
      setOptimisticFen(null)
    }
  }

  const interaction = useBoardInteraction(fen, canMove, makeMove)

  const react = async (emoji: string) => {
    sfx.pop()
    const id = `local-${Date.now()}-${Math.random()}`
    spawn([{ id, emoji, mine: true }])
    try {
      const updated = await postJson<PublicRoom>(`/api/rooms/${code}/chat`, { playerId: session.playerId, text: emoji, kind: 'emoji' })
      updated.chat.forEach((m) => seenChat.current?.add(m.id))
      mutate(updated, { revalidate: false })
    } catch {}
  }

  const sendText = async (text: string) => {
    try {
      const updated = await postJson<PublicRoom>(`/api/rooms/${code}/chat`, { playerId: session.playerId, text, kind: 'text' })
      updated.chat.forEach((m) => seenChat.current?.add(m.id))
      mutate(updated, { revalidate: false })
    } catch {}
  }

  const act = async (action: 'resign' | 'rematch') => {
    try {
      const updated = await postJson<PublicRoom>(`/api/rooms/${code}/action`, { playerId: session.playerId, action })
      mutate(updated, { revalidate: false })
    } catch {}
  }

  const share = async () => {
    const url = `${window.location.origin}/room/${code}`
    const text = `Duel me in Aether Chess. Room code: ${code}`
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Aether Chess', text, url })
        return
      } catch {}
    }
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  if (error && !room) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-4">
        <div className="glass rounded-3xl p-8 text-center">
          <h1 className="font-display text-4xl italic">Portal closed</h1>
          <p className="mt-2 text-sm text-muted-foreground">Room {code} does not exist or has expired.</p>
          <Link href="/" className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
            Create a new duel
          </Link>
        </div>
      </main>
    )
  }
  if (!room) return <FullscreenLoader />

  const orientation: Side = mySide ?? 'w'
  const opponentSide: Side = orientation === 'w' ? 'b' : 'w'
  const players = { w: room.white, b: room.black }
  const captured = capturedFromFen(fen)
  const adv = (s: Side) => (s === 'w' ? Math.max(0, captured.advantage) : Math.max(0, -captured.advantage))
  const last = room.moves.at(-1)
  const turn = chess.turn()

  const card = (side: Side, isYou: boolean) => (
    <PlayerCard
      name={players[side] ? `${players[side]!.name}${isYou ? ' (you)' : ''}` : 'Waiting for rival…'}
      side={side}
      online={players[side]?.online ?? false}
      active={room.status === 'playing' && turn === side}
      captured={captured[side]}
      advantage={adv(side)}
    />
  )

  const result = room.result
  const victory = result ? (result.winner === null ? null : result.winner === mySide) : null

  return (
    <GameShell
      title={
        <div className="glass flex items-center gap-2 rounded-full py-1.5 pr-1.5 pl-4">
          <span className="hidden text-xs text-muted-foreground sm:inline">Room</span>
          <span className="font-mono text-sm font-bold tracking-[0.25em]">{code}</span>
          <button
            type="button"
            onClick={share}
            className="flex size-7 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
            aria-label="Share invite link"
          >
            {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Share2 className="size-3.5" aria-hidden="true" />}
          </button>
        </div>
      }
      dimension={dimension}
      onDimensionChange={setDimension}
      board={{
        fen,
        orientation,
        selected: interaction.selected,
        targets: interaction.targets,
        lastMove: optimisticFen ? null : last ? { from: last.from, to: last.to, captured: last.captured } : null,
        checkSquare: checkSquare(chess),
        onSquareClick: interaction.onSquareClick,
      }}
      topCard={card(opponentSide, false)}
      bottomCard={card(orientation, true)}
      status={room.status === 'waiting' ? <WaitingCard code={code} onShare={share} copied={copied} /> : null}
      panelLabel="Moves and chat"
      panel={
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <section className="max-h-[35%] min-h-0 overflow-y-auto">
            <h2 className="mb-2 text-xs tracking-[0.25em] text-muted-foreground uppercase">Moves</h2>
            <MoveList moves={room.moves} />
          </section>
          <section className="flex min-h-0 flex-1 flex-col border-t border-white/10 pt-4">
            <h2 className="mb-2 text-xs tracking-[0.25em] text-muted-foreground uppercase">Chat</h2>
            <ChatPanel messages={room.chat} you={you} onSend={sendText} />
          </section>
          {room.status === 'playing' && mySide && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Resign this game?')) act('resign')
              }}
              className="h-10 rounded-full border border-destructive/40 text-sm text-destructive transition hover:bg-destructive/10"
            >
              Resign
            </button>
          )}
        </div>
      }
      emojis={emojis}
      onReact={react}
      overlay={
        <>
          {interaction.pendingPromotion && <PromotionPickerLazy onChoose={interaction.choosePromotion} />}
          {result && (
            <ResultOverlay
              title={victory === null ? 'Stalemate' : victory ? 'Victory' : 'Defeat'}
              subtitle={`${result.winner ? (result.winner === 'w' ? 'White' : 'Black') + ' wins' : 'Draw'} by ${result.reason}`}
              victory={victory}
            >
              <button
                type="button"
                onClick={() => act('rematch')}
                className="h-12 rounded-full bg-gradient-to-r from-aether-gold via-primary to-aether-cyan font-semibold text-black transition hover:brightness-110"
              >
                Rematch (swap colors)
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

function WaitingCard({ code, onShare, copied }: { code: string; onShare: () => void; copied: boolean }) {
  return (
    <div className="glass holo-border pointer-events-auto mx-4 w-full max-w-xs rounded-3xl p-6 text-center">
      <div className="mx-auto mb-4 flex size-12 items-center justify-center">
        <span className="absolute size-12 animate-ping rounded-full bg-primary/30" />
        <span className="size-4 rounded-full bg-primary shadow-[0_0_20px] shadow-primary" />
      </div>
      <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase">Waiting for rival</p>
      <p className="mt-2 font-mono text-4xl font-bold tracking-[0.3em] text-holo">{code}</p>
      <p className="mt-2 text-sm text-muted-foreground">Share this code or link. They can join from any device, anywhere.</p>
      <button
        type="button"
        onClick={onShare}
        className={cn(
          'mt-4 inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition',
          copied ? 'bg-emerald-400 text-black' : 'bg-white text-black hover:bg-white/90',
        )}
      >
        {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
        {copied ? 'Link copied' : 'Share invite'}
      </button>
    </div>
  )
}
