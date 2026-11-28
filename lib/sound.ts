let ctx: AudioContext | null = null

function audio() {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, duration: number, type: OscillatorType, gain: number, delay = 0, slideTo?: number) {
  const a = audio()
  if (!a) return
  const t = a.currentTime + delay
  const osc = a.createOscillator()
  const g = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(g).connect(a.destination)
  osc.start(t)
  osc.stop(t + duration + 0.05)
}

export const sfx = {
  select: () => tone(880, 0.08, 'sine', 0.05),
  move: () => {
    tone(320, 0.14, 'triangle', 0.12, 0, 180)
    tone(640, 0.1, 'sine', 0.04, 0.02)
  },
  capture: () => {
    tone(180, 0.3, 'sawtooth', 0.08, 0, 60)
    tone(1200, 0.25, 'sine', 0.05, 0.03, 400)
  },
  check: () => {
    tone(660, 0.14, 'square', 0.05)
    tone(990, 0.2, 'square', 0.05, 0.12)
  },
  end: () => {
    ;[523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'sine', 0.07, i * 0.12))
  },
  pop: () => tone(1400, 0.08, 'sine', 0.05, 0, 700),
}
