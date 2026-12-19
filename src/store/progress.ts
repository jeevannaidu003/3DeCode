import { create } from 'zustand'

const KEY = 'dsa-lab-progress-v1'

export interface Settings {
  theme?: 'dark' | 'light'
  updatedAt?: string
}

/**
 * Everything kept per learner. Each lesson or bookmark carries the time it last changed, which is what lets two devices
 * (and the server) merge without losing newer work: the latest change to an item wins.
 */
interface Persisted {
  /** lesson id -> when it was marked completed */
  completed: Record<string, string>
  /** lesson id -> when it was marked not completed again (so the undo also syncs) */
  removed: Record<string, string>
  recent: { id: string; at: string }[]
  days: string[]
  bookmarks: Record<string, { at: string; removed?: boolean }>
  settings: Settings
}

const empty: Persisted = { completed: {}, removed: {}, recent: [], days: [], bookmarks: {}, settings: {} }
const obj = <T,>(v: unknown): Record<string, T> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, T>) : {})

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty
    const p = JSON.parse(raw) as Partial<Persisted>
    return {
      completed: obj(p.completed),
      removed: obj(p.removed),
      recent: Array.isArray(p.recent) ? p.recent.slice(0, 20) : [],
      days: Array.isArray(p.days) ? p.days.slice(-400) : [],
      bookmarks: obj(p.bookmarks),
      settings: obj(p.settings),
    }
  } catch {
    return empty
  }
}

const listeners: ((p: Persisted) => void)[] = []
/** Called after every local save; the account sync uses it to upload progress. */
export function onProgressSaved(fn: (p: Persisted) => void) {
  listeners.push(fn)
}
export type { Persisted }
export { empty as emptyProgress }

/** Merge two progress records. Per lesson and per bookmark the latest change wins; nothing else is ever dropped. */
export function mergeProgress(a: Partial<Persisted>, b: Partial<Persisted>): Persisted {
  const completed: Record<string, string> = {}
  const removed: Record<string, string> = {}
  const ids = new Set([...Object.keys(a.completed ?? {}), ...Object.keys(b.completed ?? {}), ...Object.keys(a.removed ?? {}), ...Object.keys(b.removed ?? {})])
  const latest = (x?: string, y?: string) => (x && y ? (x >= y ? x : y) : (x ?? y))
  for (const id of ids) {
    const c = latest(a.completed?.[id], b.completed?.[id])
    const r = latest(a.removed?.[id], b.removed?.[id])
    if (c && (!r || c >= r)) completed[id] = c
    else if (r) removed[id] = r
  }
  const seen = new Map<string, { id: string; at: string }>()
  for (const r of [...(a.recent ?? []), ...(b.recent ?? [])]) if (!seen.has(r.id) || r.at > seen.get(r.id)!.at) seen.set(r.id, r)
  const recent = [...seen.values()].sort((x, y) => (x.at < y.at ? 1 : -1)).slice(0, 20)
  const days = [...new Set([...(a.days ?? []), ...(b.days ?? [])])].sort().slice(-400)
  const bookmarks: Persisted['bookmarks'] = { ...(a.bookmarks ?? {}) }
  for (const [id, v] of Object.entries(b.bookmarks ?? {})) if (!bookmarks[id] || v.at > bookmarks[id].at) bookmarks[id] = v
  const sa = a.settings ?? {}
  const sb = b.settings ?? {}
  const settings = (sb.updatedAt ?? '') > (sa.updatedAt ?? '') ? { ...sa, ...sb } : { ...sb, ...sa }
  return { completed, removed, recent, days, bookmarks, settings }
}

function save(p: Persisted, notify = true) {
  if (notify) listeners.forEach((f) => f(p))
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    /* storage can be blocked; progress then lasts for this visit only */
  }
}

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Consecutive study days ending today, or ending yesterday if today has no activity yet. */
export function streakOf(days: string[], now = new Date()): number {
  const set = new Set(days)
  const d = new Date(now)
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (set.has(dayKey(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

export type FireStatus = 'unlit' | 'burning' | 'waiting' | 'out'
/**
 * The campfire. burning: studied today. waiting: studied yesterday but not yet today (still alive, needs wood today).
 * out: there was a streak once but a whole day was missed. unlit: never studied.
 */
export function fireOf(days: string[], now = new Date()): { status: FireStatus; streak: number; best: number } {
  const set = new Set(days)
  const today = dayKey(now)
  const streak = streakOf(days, now)
  let best = 0
  let run = 0
  let prev: Date | null = null
  for (const k of [...set].sort()) {
    const [y, m, d] = k.split('-').map(Number)
    const cur = new Date(y, m - 1, d)
    run = prev && Math.round((cur.getTime() - prev.getTime()) / 86400000) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    prev = cur
  }
  if (set.size === 0) return { status: 'unlit', streak: 0, best: 0 }
  if (set.has(today)) return { status: 'burning', streak, best: Math.max(best, streak) }
  if (streak > 0) return { status: 'waiting', streak, best: Math.max(best, streak) }
  return { status: 'out', streak: 0, best }
}

interface ProgressState extends Persisted {
  /** Replace everything (used on login and logout). */
  replace: (p: Persisted) => void
  /** Apply state that came from the server: saved locally, but not counted as a local change to upload. */
  applyRemote: (p: Persisted) => void
  toggleBookmark: (id: string) => void
  setSettings: (s: Settings) => void
  visit: (id: string) => void
  setComplete: (id: string, done: boolean) => void
}

const pick = (s: Persisted): Persisted => ({ completed: s.completed, removed: s.removed, recent: s.recent, days: s.days, bookmarks: s.bookmarks, settings: s.settings })

export const useProgress = create<ProgressState>((set, get) => ({
  ...load(),
  replace: (p) => {
    save(p)
    set(p)
  },
  applyRemote: (p) => {
    save(p, false)
    set(p)
  },
  toggleBookmark: (id) => {
    const s = get()
    const on = !!s.bookmarks[id] && !s.bookmarks[id].removed
    const next: Persisted = { ...pick(s), bookmarks: { ...s.bookmarks, [id]: { at: new Date().toISOString(), ...(on ? { removed: true } : {}) } } }
    save(next)
    set(next)
  },
  setSettings: (patch) => {
    const s = get()
    const next: Persisted = { ...pick(s), settings: { ...s.settings, ...patch, updatedAt: new Date().toISOString() } }
    save(next)
    set(next)
  },
  visit: (id) => {
    const s = get()
    const today = dayKey()
    const next: Persisted = {
      ...pick(s),
      recent: [{ id, at: new Date().toISOString() }, ...s.recent.filter((r) => r.id !== id)].slice(0, 20),
      days: s.days.includes(today) ? s.days : [...s.days, today],
    }
    save(next)
    set(next)
  },
  setComplete: (id, done) => {
    const s = get()
    const completed = { ...s.completed }
    const removed = { ...s.removed }
    const now = new Date().toISOString()
    if (done) {
      completed[id] = now
      delete removed[id]
    } else {
      delete completed[id]
      removed[id] = now
    }
    const today = dayKey()
    const next: Persisted = { ...pick(s), completed, removed, days: done && !s.days.includes(today) ? [...s.days, today] : s.days }
    save(next)
    set(next)
  },
}))
