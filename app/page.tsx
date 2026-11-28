import { Nav } from '@/components/landing/nav'
import { Hero } from '@/components/landing/hero'
import { PlayPanel } from '@/components/landing/play-panel'
import { Dimensions, Features, Footer, Marquee } from '@/components/landing/sections'

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <PlayPanel />
        <Dimensions />
        <Features />
      </main>
      <Footer />
    </>
  )
}
