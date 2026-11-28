'use client'

import type { CSSProperties } from 'react'

export interface FloatingEmoji {
  id: string
  emoji: string
  mine: boolean
}

export function FloatingEmojis({ items }: { items: FloatingEmoji[] }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      {items.map((item) => {
        const seed = [...item.id].reduce((s, c) => s + c.charCodeAt(0), 0)
        const left = item.mine ? 55 + (seed % 30) : 15 + (seed % 30)
        const style = {
          left: `${left}%`,
          bottom: '12%',
          '--drift-a': `${(seed % 7) * 6 - 18}px`,
          '--drift-b': `${(seed % 11) * 10 - 50}px`,
          animation: 'float-emoji 2.6s cubic-bezier(.2,.7,.3,1) forwards',
          filter: 'drop-shadow(0 0 18px rgb(167 139 250 / 0.8))',
        } as CSSProperties
        return (
          <span key={item.id} className="absolute text-6xl md:text-7xl" style={style}>
            {item.emoji}
          </span>
        )
      })}
    </div>
  )
}
