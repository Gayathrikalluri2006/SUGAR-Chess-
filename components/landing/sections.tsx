import { Gauge, Link2, MessageCircleHeart, Smartphone, Sparkles, Zap } from 'lucide-react'
import { DIMENSIONS } from '@/lib/themes'

const MARQUEE = ['Holographic pieces', 'Real-time duels', 'Room codes', 'Emoji reactions', 'Oracle AI', 'Mobile-first', '5D Hologram', 'Ember Shrine', 'Nebula']

export function Marquee() {
  return (
    <div className="relative overflow-hidden border-y border-white/10 py-5" aria-hidden="true">
      <div className="flex w-max gap-10 whitespace-nowrap" style={{ animation: 'marquee 40s linear infinite' }}>
        {[...MARQUEE, ...MARQUEE].map((t, i) => (
          <span key={i} className="flex items-center gap-10 font-display text-3xl text-muted-foreground italic md:text-4xl">
            {t}
            <span className="text-aether-gold not-italic">✦</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function Dimensions() {
  return (
    <section id="dimensions" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24 md:py-32">
      <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs tracking-[0.3em] text-aether-gold uppercase">Realms</p>
          <h2 className="mt-3 font-display text-5xl text-balance md:text-7xl">
            Shift <span className="text-holo italic">dimensions</span>
            <br />
            mid-game.
          </h2>
        </div>
        <p className="max-w-sm text-muted-foreground">
          Every board can morph between three realms at any moment — lighting, materials and pieces transform in real time.
        </p>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {DIMENSIONS.map((d) => (
          <article
            key={d.id}
            className="group glass relative aspect-[4/5] overflow-hidden rounded-[2rem] p-6 transition duration-500 hover:-translate-y-2"
          >
            <div
              className="absolute inset-0 opacity-70 transition duration-700 group-hover:opacity-100"
              style={{ background: `radial-gradient(circle at 50% 30%, ${d.accent}55, transparent 60%), radial-gradient(circle at 80% 90%, ${d.accent2}33, transparent 50%)` }}
              aria-hidden="true"
            />
            <div
              className="absolute top-1/2 left-1/2 grid size-40 -translate-x-1/2 -translate-y-[65%] grid-cols-4 overflow-hidden rounded-xl transition duration-700 group-hover:scale-110"
              style={{ transform: 'translate(-50%, -65%) perspective(500px) rotateX(55deg) rotateZ(45deg)', boxShadow: `0 30px 80px ${d.accent}66` }}
              aria-hidden="true"
            >
              {Array.from({ length: 16 }).map((_, i) => (
                <span key={i} style={{ background: (Math.floor(i / 4) + i) % 2 === 0 ? d.lightSquare : d.darkSquare }} />
              ))}
            </div>
            <span
              className="absolute top-[30%] left-1/2 -translate-x-1/2 text-6xl transition duration-700 group-hover:-translate-y-3"
              style={{ color: d.whitePiece, textShadow: `0 0 30px ${d.accent}` }}
              aria-hidden="true"
            >
              ♛
            </span>
            <div className="relative flex h-full flex-col justify-between">
              <span className="glass self-start rounded-full px-3 py-1 font-mono text-xs" style={{ color: d.accent }}>
                {d.tag}
              </span>
              <div>
                <h3 className="font-display text-4xl italic">{d.name}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{d.blurb}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

const FEATURES = [
  { icon: Link2, title: 'One code, one duel', text: 'Create a room, share the 6-letter code or link. Your rival joins instantly from any browser.' },
  { icon: Smartphone, title: 'Built for mobiles', text: 'Tap to move, pinch to zoom, orbit the board with your thumb. Feels native on every phone.' },
  { icon: MessageCircleHeart, title: 'Emoji warfare', text: 'Fire floating reactions and chat mid-match. Taunt gracefully. Celebrate loudly.' },
  { icon: Gauge, title: 'The Oracle', text: 'A minimax AI running in a web worker — from playful novice to ruthless calculator.' },
  { icon: Sparkles, title: 'Cinematic effects', text: 'Bloom, chromatic shimmer, capture bursts and holographic shaders on every piece.' },
  { icon: Zap, title: 'Server-validated', text: 'Every move is verified on the server. No cheating, no desync, rematch with one tap.' },
]

export function Features() {
  return (
    <section id="features" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24 md:py-32">
      <div className="mb-14 text-center">
        <p className="text-xs tracking-[0.3em] text-primary uppercase">Crafted obsessively</p>
        <h2 className="mt-3 font-display text-5xl text-balance md:text-7xl">
          Every detail, <span className="text-holo italic">unreal.</span>
        </h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <article key={f.title} className="glass group rounded-3xl p-6 transition hover:bg-white/[0.07]">
            <span className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/30 to-aether-cyan/20 text-foreground transition group-hover:scale-110">
              <f.icon className="size-5" aria-hidden="true" />
            </span>
            <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 px-5 pt-24 pb-10">
      <div className="absolute inset-x-0 bottom-0 h-64 bg-[radial-gradient(ellipse_at_bottom,rgb(167_139_250/0.25),transparent_70%)]" aria-hidden="true" />
      <div className="relative mx-auto max-w-6xl text-center">
        <h2 className="font-display text-6xl text-balance md:text-8xl">
          Your move, <span className="text-holo italic">challenger.</span>
        </h2>
        <a
          href="#play"
          className="mt-10 inline-flex h-13 items-center rounded-full bg-white px-8 font-semibold text-black transition hover:bg-white/90"
        >
          Start a game
        </a>
        <p className="mt-20 text-xs text-muted-foreground">Aether Chess · Play anywhere, in any dimension.</p>
      </div>
    </footer>
  )
}
