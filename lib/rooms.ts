import { Redis } from '@upstash/redis'
import { Chess } from 'chess.js'
import type { ChatMessage, GameResult, MoveRecord, PublicRoom, RoomStatus, Seat, Side } from './room-types'

interface StoredPlayer {
  id: string
  name: string
}

export interface StoredRoom {
  code: string
  pgn: string
  fen: string
  moves: MoveRecord[]
  status: RoomStatus
  result: GameResult | null
  white: StoredPlayer | null
  black: StoredPlayer | null
  version: number
  round: number
  createdAt: number
}

const ROOM_TTL_SECONDS = 60 * 60 * 24
const PRESENCE_TTL_SECONDS = 8
const MAX_CHAT = 60
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

let client: Redis | null = null
let warnedAboutMemoryStore = false

const memoryRooms = new Map<string, StoredRoom>()
const memoryChats = new Map<string, ChatMessage[]>()
const memorySeen = new Map<string, number>()

function redisUrl() {
  return process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
}

function redisToken() {
  return process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
}

function hasRedisConfig() {
  return Boolean(redisUrl() && redisToken())
}

function redis() {
  if (!client) {
    const url = redisUrl()
    const token = redisToken()
    if (!url || !token) {
      if (!warnedAboutMemoryStore) {
        warnedAboutMemoryStore = true
        console.warn(
          'Redis is not configured. Using an in-memory room store; rooms will not persist across server restarts or deployments.',
        )
      }
      throw new Error('Redis is not configured')
    }
    client = new Redis({
      url,
      token,
    })
  }
  return client
}

const roomKey = (code: string) => `aether:room:${code}`
const chatKey = (code: string) => `aether:room:${code}:chat`
const seenKey = (code: string, side: Side) => `aether:room:${code}:seen:${side}`

export function normalizeCode(raw: unknown) {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)
}

export function sanitizeName(raw: unknown, fallback: string) {
  const name = String(raw ?? '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 18)
  return name || fallback
}

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
}

export function sideForPlayer(room: StoredRoom, playerId: unknown): Side | null {
  if (typeof playerId !== 'string' || !playerId) return null
  if (room.white?.id === playerId) return 'w'
  if (room.black?.id === playerId) return 'b'
  return null
}

export async function loadRoom(code: string) {
  if (!hasRedisConfig()) return memoryRooms.get(code) ?? null
  return redis().get<StoredRoom>(roomKey(code))
}

export async function saveRoom(room: StoredRoom) {
  if (!hasRedisConfig()) {
    memoryRooms.set(room.code, structuredClone(room))
    return
  }
  await redis().set(roomKey(room.code), room, { ex: ROOM_TTL_SECONDS })
}

export async function createRoom(name: string, preferred: Side | 'random') {
  const side: Side = preferred === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : preferred
  const player: StoredPlayer = { id: crypto.randomUUID(), name }
  const chess = new Chess()

  for (let attempt = 0; attempt < 6; attempt++) {
    const code = randomCode()
    const room: StoredRoom = {
      code,
      pgn: '',
      fen: chess.fen(),
      moves: [],
      status: 'waiting',
      result: null,
      white: side === 'w' ? player : null,
      black: side === 'b' ? player : null,
      version: 1,
      round: 1,
      createdAt: Date.now(),
    }
    let ok: unknown
    if (!hasRedisConfig()) {
      ok = !memoryRooms.has(code)
      if (ok) memoryRooms.set(code, structuredClone(room))
    } else {
      ok = await redis().set(roomKey(code), room, { ex: ROOM_TTL_SECONDS, nx: true })
    }
    if (ok) {
      await addChat(code, systemMessage(`${name} opened the portal. Share code ${code}.`))
      return { room, playerId: player.id, side }
    }
  }
  throw new Error('Could not allocate a room code')
}

export function systemMessage(text: string): ChatMessage {
  return { id: crypto.randomUUID(), side: 'system', name: 'Aether', text, kind: 'system', ts: Date.now() }
}

export async function addChat(code: string, message: ChatMessage) {
  if (!hasRedisConfig()) {
    const chat = memoryChats.get(code) ?? []
    chat.push(message)
    memoryChats.set(code, chat.slice(-MAX_CHAT))
    return
  }
  const r = redis()
  const p = r.pipeline()
  p.rpush(chatKey(code), message)
  p.ltrim(chatKey(code), -MAX_CHAT, -1)
  p.expire(chatKey(code), ROOM_TTL_SECONDS)
  await p.exec()
}

export async function getPublicRoom(code: string, playerId?: string | null): Promise<PublicRoom | null> {
  if (!hasRedisConfig()) {
    const room = memoryRooms.get(code)
    if (!room) return null
    const chat = memoryChats.get(code) ?? []
    const you: Seat = sideForPlayer(room, playerId) ?? 'spectator'
    if (you !== 'spectator') memorySeen.set(seenKey(code, you), Date.now())
    const seenW = memorySeen.get(seenKey(code, 'w'))
    const seenB = memorySeen.get(seenKey(code, 'b'))
    return toPublic(room, chat, {
      w: you === 'w' || (seenW !== undefined && Date.now() - seenW < PRESENCE_TTL_SECONDS * 1000),
      b: you === 'b' || (seenB !== undefined && Date.now() - seenB < PRESENCE_TTL_SECONDS * 1000),
    }, you)
  }

  const r = redis()
  const p = r.pipeline()
  p.get<StoredRoom>(roomKey(code))
  p.lrange<ChatMessage>(chatKey(code), 0, -1)
  p.get(seenKey(code, 'w'))
  p.get(seenKey(code, 'b'))
  const [room, chat, seenW, seenB] = (await p.exec()) as [StoredRoom | null, ChatMessage[], unknown, unknown]
  if (!room) return null

  const you: Seat = sideForPlayer(room, playerId) ?? 'spectator'
  if (you !== 'spectator') {
    await r.set(seenKey(code, you), Date.now(), { ex: PRESENCE_TTL_SECONDS })
  }

  return toPublic(room, chat ?? [], {
    w: you === 'w' || Boolean(seenW),
    b: you === 'b' || Boolean(seenB),
  }, you)
}

export function toPublic(
  room: StoredRoom,
  chat: ChatMessage[],
  online: { w: boolean; b: boolean },
  you: Seat,
): PublicRoom {
  return {
    code: room.code,
    fen: room.fen,
    moves: room.moves,
    status: room.status,
    result: room.result,
    white: room.white ? { name: room.white.name, online: online.w } : null,
    black: room.black ? { name: room.black.name, online: online.b } : null,
    chat,
    version: room.version,
    round: room.round,
    you,
  }
}

export function chessFromRoom(room: StoredRoom) {
  const chess = new Chess()
  if (room.pgn) chess.loadPgn(room.pgn)
  return chess
}

export function resultFor(chess: Chess, mover: Side): GameResult | null {
  if (!chess.isGameOver()) return null
  if (chess.isCheckmate()) return { winner: mover, reason: 'checkmate' }
  if (chess.isStalemate()) return { winner: null, reason: 'stalemate' }
  if (chess.isThreefoldRepetition()) return { winner: null, reason: 'threefold repetition' }
  if (chess.isInsufficientMaterial()) return { winner: null, reason: 'insufficient material' }
  return { winner: null, reason: '50-move rule' }
}
