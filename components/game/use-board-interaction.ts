'use client'

import { Chess, type Square } from 'chess.js'
import { useMemo, useState } from 'react'
import type { Side } from '@/lib/room-types'
import type { BoardTarget } from '@/components/three/board-3d'
import { sfx } from '@/lib/sound'

export interface PendingPromotion {
  from: string
  to: string
}

export function useBoardInteraction(
  fen: string,
  canMoveSide: Side | null,
  onMove: (from: string, to: string, promotion?: string) => void,
) {
  const [selected, setSelected] = useState<string | null>(null)
  const [selectedFen, setSelectedFen] = useState(fen)
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null)
  const chess = useMemo(() => new Chess(fen), [fen])

  const activeSelected = selectedFen === fen ? selected : null

  const targets: BoardTarget[] = useMemo(() => {
    if (!activeSelected) return []
    return chess
      .moves({ square: activeSelected as Square, verbose: true })
      .filter((m, i, list) => list.findIndex((x) => x.to === m.to) === i)
      .map((m) => ({ to: m.to, capture: Boolean(m.captured) }))
  }, [chess, activeSelected])

  const select = (square: string | null) => {
    setSelected(square)
    setSelectedFen(fen)
  }

  const onSquareClick = (square: string) => {
    if (!canMoveSide || chess.turn() !== canMoveSide || chess.isGameOver()) return
    const piece = chess.get(square as Square)

    if (activeSelected) {
      const legal = chess
        .moves({ square: activeSelected as Square, verbose: true })
        .filter((m) => m.to === square)
      if (legal.length > 0) {
        if (legal.some((m) => m.promotion)) {
          setPendingPromotion({ from: activeSelected, to: square })
        } else {
          onMove(activeSelected, square)
        }
        select(null)
        return
      }
    }

    if (piece && piece.color === canMoveSide) {
      if (square === activeSelected) {
        select(null)
      } else {
        sfx.select()
        select(square)
      }
    } else {
      select(null)
    }
  }

  const choosePromotion = (piece: string | null) => {
    if (pendingPromotion && piece) onMove(pendingPromotion.from, pendingPromotion.to, piece)
    setPendingPromotion(null)
  }

  return { selected: activeSelected, targets, onSquareClick, pendingPromotion, choosePromotion }
}
