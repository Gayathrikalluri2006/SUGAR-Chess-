import { findBestMove } from './chess-ai'

interface WorkerScope {
  onmessage: ((event: MessageEvent<{ id: number; fen: string; depth: number; noise: number }>) => void) | null
  postMessage: (data: unknown) => void
}

const ctx = self as unknown as WorkerScope

ctx.onmessage = (event) => {
  const { id, fen, depth, noise } = event.data
  ctx.postMessage({ id, move: findBestMove(fen, depth, noise) })
}
