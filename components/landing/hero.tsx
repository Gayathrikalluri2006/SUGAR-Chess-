'use client'

import dynamic from 'next/dynamic'
import { ArrowDown, Bot, Swords } from 'lucide-react'

const HeroScene = dynamic(() => import('@/components/three/hero-scene'), { ssr: false })

export function Hero() {
  return (
    <section className="relative h-dvh min-h-[640px] w-full overflow-hidden">
      <div className="absolute inset-0" aria-hidden="true">
        <HeroScene />
      </div>
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_55%,var(--background)_100%)]"
        aria-hidden="true"
      />

      <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-6xl flex-col items-center justify-end px-5 pb-16 text-center md:pb-20">
        <p className="glass pointer-events-auto mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs tracking-[0.25em] text-muted-foreground uppercase">
          <span className="size-1.5 animate-pulse rounded-full bg-aether-cyan" aria-hidden="true" />
          Multiplayer · 3D · 4D · 5D
        </p>
        <h1 className="font-display text-6xl leading-[0.9] text-balance sm:text-7xl md:text-8xl lg:text-9xl">
          Chess beyond
          <br />
          <span className="text-holo italic">dimensions</span>
        </h1>
        <p className="mt-6 max-w-xl text-base text-pretty text-muted-foreground md:text-lg">
          Holographic pieces. Living boards. Duel a friend across the planet with a single code, or face the Oracle — an AI
          that sees futures you cannot.
        </p>
        <div className="pointer-events-auto mt-8 flex flex-col gap-3 sm:flex-row">
          <a
            href="#play"
            className="group inline-flex h-13 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-aether-gold via-primary to-aether-cyan px-8 font-semibold text-black shadow-[0_0_60px_-10px] shadow-primary transition hover:brightness-110"
          >
            <Swords className="size-4" aria-hidden="true" />
            Duel a friend
          </a>
          <a
            href="#play"
            className="glass inline-flex h-13 items-center justify-center gap-2 rounded-full px-8 font-semibold transition hover:bg-white/10"
          >
            <Bot className="size-4" aria-hidden="true" />
            Face the Oracle
          </a>
        </div>
        <ArrowDown className="mt-10 size-5 animate-bounce text-muted-foreground" aria-hidden="true" />
      </div>
    </section>
  )
}
