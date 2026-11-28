'use client'

import { Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ChatMessage, Seat } from '@/lib/room-types'
import { cn } from '@/lib/utils'

export function ChatPanel({
  messages,
  you,
  onSend,
}: {
  messages: ChatMessage[]
  you: Seat
  onSend: (text: string) => void
}) {
  const [text, setText] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length])

  const submit = () => {
    const value = text.trim()
    if (!value) return
    onSend(value)
    setText('')
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1" aria-live="polite">
        {messages.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Say hello to your rival.</p>}
        {messages.map((m) => {
          if (m.kind === 'system') {
            return (
              <p key={m.id} className="text-center text-xs text-muted-foreground">
                {m.text}
              </p>
            )
          }
          const mine = m.side === you
          return (
            <div key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
              <span className="mb-0.5 text-[10px] tracking-wide text-muted-foreground uppercase">{m.name}</span>
              <span
                className={cn(
                  'max-w-[85%] rounded-2xl px-3 py-1.5 text-sm break-words',
                  m.kind === 'emoji' && 'bg-transparent px-0 text-3xl',
                  m.kind === 'text' && (mine ? 'bg-primary text-primary-foreground' : 'bg-white/10'),
                )}
              >
                {m.text}
              </span>
            </div>
          )
        })}
      </div>
      <form
        className="mt-3 flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <input
          id="chat-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault()
          }}
          maxLength={200}
          placeholder="Send a message…"
          className="h-10 min-w-0 flex-1 rounded-full border border-white/10 bg-white/5 px-4 text-sm outline-none placeholder:text-muted-foreground focus:border-primary"
        />
        <button
          type="submit"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:scale-105"
          aria-label="Send message"
        >
          <Send className="size-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  )
}
