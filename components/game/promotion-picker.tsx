'use client'

import { GLYPHS } from '@/lib/chess-utils'

const OPTIONS = [
  { id: 'q', label: 'Queen' },
  { id: 'r', label: 'Rook' },
  { id: 'b', label: 'Bishop' },
  { id: 'n', label: 'Knight' },
]

export function PromotionPicker({ onChoose }: { onChoose: (piece: string | null) => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-title"
      onClick={() => onChoose(null)}
    >
      <div className="glass holo-border rounded-3xl p-6 text-center" onClick={(e) => e.stopPropagation()}>
        <h2 id="promo-title" className="font-display text-3xl italic">
          Ascend your pawn
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Choose its new form</p>
        <div className="mt-5 grid grid-cols-4 gap-3">
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => onChoose(o.id)}
              className="glass flex size-16 flex-col items-center justify-center rounded-2xl text-3xl transition hover:scale-110 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span aria-hidden="true">{GLYPHS[o.id]}</span>
              <span className="sr-only">{o.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
