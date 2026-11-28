export type Side = 'w' | 'b'
export type Seat = Side | 'spectator'

export interface MoveRecord {
  san: string
  from: string
  to: string
  color: Side
  captured?: string
  promotion?: string
}

export interface ChatMessage {
  id: string
  side: Seat | 'system'
  name: string
  text: string
  kind: 'text' | 'emoji' | 'system'
  ts: number
}

export interface GameResult {
  winner: Side | null
  reason: string
}

export interface PublicPlayer {
  name: string
  online: boolean
}

export type RoomStatus = 'waiting' | 'playing' | 'over'

export interface PublicRoom {
  code: string
  fen: string
  moves: MoveRecord[]
  status: RoomStatus
  result: GameResult | null
  white: PublicPlayer | null
  black: PublicPlayer | null
  chat: ChatMessage[]
  version: number
  round: number
  you: Seat
}

export interface JoinResponse {
  code: string
  playerId: string
  side: Seat
}

export const EMOJI_REACTIONS = ['🔥', '😂', '😱', '👑', '🤝', '💀', '😎', '🧠', '⚡', '🫡']
