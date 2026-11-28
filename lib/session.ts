export interface RoomSession {
  playerId: string
  name: string
}

const key = (code: string) => `aether:room:${code}`

export function readSession(code: string): RoomSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key(code))
    return raw ? (JSON.parse(raw) as RoomSession) : null
  } catch {
    return null
  }
}

export function writeSession(code: string, session: RoomSession) {
  window.localStorage.setItem(key(code), JSON.stringify(session))
  window.localStorage.setItem('aether:name', session.name)
}

export function readName() {
  if (typeof window === 'undefined') return ''
  return window.localStorage.getItem('aether:name') ?? ''
}

export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? 'Request failed')
  return data as T
}
