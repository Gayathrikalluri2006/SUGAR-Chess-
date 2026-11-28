'use client'

import { useRouter } from 'next/navigation'
import { ArrowRight, Bot, Globe2, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { DIFFICULTIES, type DifficultyId } from '@/lib/chess-ai'
import type { JoinResponse } from '@/lib/room-types'
import { postJson, readName, writeSession } from '@/lib/session'
import { cn } from '@/lib/utils'

type SidePick = 'w' | 'b' | 'random'

function SidePicker({ value, onChange, idPrefix }: { value: SidePick; onChange: (v: SidePick) => void; idPrefix: string }) {
  const options: { id: SidePick; label: string; glyph: string }[] = [
    { id: 'w', label: 'White', glyph: '♔' },
    { id: 'random', label: 'Random', glyph: '✦' },
    { id: 'b', label: 'Black', glyph: '♚' },
  ]
  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Your color">
      {options.map((o) => (
        <button
          key={o.id}
          id={`${idPrefix}-${o.id}`}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            'flex flex-col items-center gap-1 rounded-2xl border py-3 text-xs transition',
            value === o.id ? 'border-primary bg-primary/15 text-foreground' : 'border-white/10 text-muted-foreground hover:border-white/25',
          )}
        >
          <span className="text-2xl leading-none" aria-hidden="true">
            {o.glyph}
          </span>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function PlayPanel() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [side, setSide] = useState<SidePick>('random')
  const [joinCode, setJoinCode] = useState('')
  const [busy, setBusy] = useState<'create' | 'join' | null>(null)
  const [error, setError] = useState('')
  const [level, setLevel] = useState<DifficultyId>('adept')
  const [aiSide, setAiSide] = useState<SidePick>('w')

  useEffect(() => setName(readName()), [])

  const create = async () => {
    setBusy('create')
    setError('')
    try {
      const res = await postJson<JoinResponse>('/api/rooms', { name, side })
      writeSession(res.code, { playerId: res.playerId, name: name.trim() || 'Challenger' })
      router.push(`/room/${res.code}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create room')
      setBusy(null)
    }
  }

  const join = async () => {
    const code = joinCode.trim().toUpperCase()
    if (code.length < 4) {
      setError('Enter the room code your friend shared.')
      return
    }
    setBusy('join')
    setError('')
    try {
      const res = await postJson<JoinResponse>(`/api/rooms/${code}/join`, { name })
      if (res.side === 'spectator') throw new Error('That arena is already full.')
      writeSession(code, { playerId: res.playerId, name: name.trim() || 'Rival' })
      router.push(`/room/${code}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not join room')
      setBusy(null)
    }
  }

  const startAi = () => {
    const s = aiSide === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : aiSide
    router.push(`/play/ai?level=${level}&side=${s}`)
  }

  return (
    <section id="play" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 py-24 md:py-32">
      <div className="mb-14 text-center">
        <p className="text-xs tracking-[0.3em] text-aether-cyan uppercase">Choose your path</p>
        <h2 className="mt-3 font-display text-5xl text-balance md:text-7xl">
          Two portals. <span className="text-holo italic">One board.</span>
        </h2>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <article className="glass holo-border relative overflow-hidden rounded-[2rem] p-6 md:p-8">
          <div className="absolute -top-24 -right-24 size-64 rounded-full bg-primary/30 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/20 text-primary">
                <Globe2 className="size-6" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-xl font-semibold">Online duel</h3>
                <p className="text-sm text-muted-foreground">Two players · any device · anywhere</p>
              </div>
            </div>

            <label htmlFor="player-name" className="mt-7 block text-xs tracking-[0.2em] text-muted-foreground uppercase">
              Your name
            </label>
            <input
              id="player-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={24}
              placeholder="Grandmaster"
              autoComplete="nickname"
              className="mt-2 h-12 w-full rounded-2xl border border-white/10 bg-white/5 px-4 outline-none placeholder:text-muted-foreground/60 focus:border-primary"
            />

            <p className="mt-6 text-xs tracking-[0.2em] text-muted-foreground uppercase">Play as</p>
            <div className="mt-2">
              <SidePicker value={side} onChange={setSide} idPrefix="duel" />
            </div>

            <button
              type="button"
              onClick={create}
              disabled={busy !== null}
              className="mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-aether-gold via-primary to-aether-cyan font-semibold text-black transition hover:brightness-110 disabled:opacity-60"
            >
              {busy === 'create' ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Create room & get code
            </button>

            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-white/10" />
              or join with a code
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                join()
              }}
            >
              <label htmlFor="join-code" className="sr-only">
                Room code
              </label>
              <input
                id="join-code"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                maxLength={8}
                placeholder="CODE"
                autoCapitalize="characters"
                className="h-13 min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 text-center font-mono text-lg tracking-[0.4em] uppercase outline-none placeholder:text-muted-foreground/50 focus:border-aether-cyan"
              />
              <button
                type="submit"
                disabled={busy !== null}
                className="flex h-13 items-center gap-2 rounded-2xl bg-white px-5 font-semibold text-black transition hover:bg-white/90 disabled:opacity-60"
              >
                {busy === 'join' ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="size-4" aria-hidden="true" />}
                Join
              </button>
            </form>
            {error && (
              <p className="mt-3 text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
          </div>
        </article>

        <article className="glass relative overflow-hidden rounded-[2rem] p-6 md:p-8">
          <div className="absolute -bottom-24 -left-24 size-64 rounded-full bg-aether-cyan/25 blur-3xl" aria-hidden="true" />
          <div className="relative flex h-full flex-col">
            <div className="flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-aether-cyan/15 text-aether-cyan">
                <Bot className="size-6" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-xl font-semibold">Versus the Oracle</h3>
                <p className="text-sm text-muted-foreground">Solo · on-device AI · no waiting</p>
              </div>
            </div>

            <p className="mt-7 text-xs tracking-[0.2em] text-muted-foreground uppercase">Difficulty</p>
            <div className="mt-2 grid gap-2" role="radiogroup" aria-label="Difficulty">
              {DIFFICULTIES.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  role="radio"
                  aria-checked={level === d.id}
                  onClick={() => setLevel(d.id)}
                  className={cn(
                    'flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition',
                    level === d.id ? 'border-aether-cyan bg-aether-cyan/10' : 'border-white/10 hover:border-white/25',
                  )}
                >
                  <span>
                    <span className="block font-semibold">{d.label}</span>
                    <span className="text-xs text-muted-foreground">{d.description}</span>
                  </span>
                  <span className="flex gap-1" aria-hidden="true">
                    {[0, 1, 2].map((n) => (
                      <span key={n} className={cn('h-4 w-1.5 rounded-full', n <= i ? 'bg-aether-cyan' : 'bg-white/10')} />
                    ))}
                  </span>
                </button>
              ))}
            </div>

            <p className="mt-6 text-xs tracking-[0.2em] text-muted-foreground uppercase">Play as</p>
            <div className="mt-2">
              <SidePicker value={aiSide} onChange={setAiSide} idPrefix="ai" />
            </div>

            <button
              type="button"
              onClick={startAi}
              className="mt-auto flex h-13 w-full items-center justify-center gap-2 rounded-2xl border border-aether-cyan/40 bg-aether-cyan/10 pt-0 font-semibold text-aether-cyan transition hover:bg-aether-cyan/20 lg:mt-8"
            >
              Enter the Oracle&apos;s realm
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </article>
      </div>
    </section>
  )
}
