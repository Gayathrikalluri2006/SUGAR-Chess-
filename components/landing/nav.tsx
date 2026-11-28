import Link from 'next/link'

export function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4">
      <nav className="glass mx-auto flex max-w-6xl items-center justify-between rounded-full py-2 pr-2 pl-5" aria-label="Main">
        <Link href="/" className="flex items-center gap-2">
          <span
            className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-aether-gold via-primary to-aether-cyan text-lg text-black"
            aria-hidden="true"
          >
            ♚
          </span>
          <span className="font-display text-2xl italic">Aether</span>
        </Link>
        <div className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <a href="#play" className="transition hover:text-foreground">
            Play
          </a>
          <a href="#dimensions" className="transition hover:text-foreground">
            Dimensions
          </a>
          <a href="#features" className="transition hover:text-foreground">
            Features
          </a>
        </div>
        <a
          href="#play"
          className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-black transition hover:bg-white/90"
        >
          Play now
        </a>
      </nav>
    </header>
  )
}
