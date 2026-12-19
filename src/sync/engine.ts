import { create } from 'zustand'
import { ApiError } from '../api/client'
import { authed, useAuth } from '../store/auth'
import { mergeProgress, onProgressSaved, useProgress, type Persisted } from '../store/progress'
import { useTheme } from '../theme/theme'

export type SyncStatus = 'guest' | 'synced' | 'pending' | 'syncing' | 'offline' | 'error'

interface SyncState {
  status: SyncStatus
  lastSyncAt: string | null
  error: string | null
  /** True while this device has changes the server has not confirmed. */
  dirty: boolean
}

const KEY = 'decode-sync-v1'

function load(): Pick<SyncState, 'lastSyncAt' | 'dirty'> {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { lastSyncAt?: string; dirty?: boolean }
    return { lastSyncAt: p.lastSyncAt ?? null, dirty: !!p.dirty }
  } catch {
    return { lastSyncAt: null, dirty: false }
  }
}
const save = (s: Pick<SyncState, 'lastSyncAt' | 'dirty'>) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* not saved */
  }
}

export const useSync = create<SyncState>(() => ({ status: 'guest', error: null, ...load() }))
const patch = (p: Partial<SyncState>) => {
  useSync.setState(p)
  const s = useSync.getState()
  save({ lastSyncAt: s.lastSyncAt, dirty: s.dirty })
}

/** The local state in the shape the server expects. */
export function toBody(p: Persisted) {
  const visited: Record<string, string> = {}
  for (const r of p.recent) visited[r.id] = r.at
  return { completed: p.completed, removed: p.removed, visited, days: p.days, bookmarks: p.bookmarks, settings: p.settings.theme ? { theme: p.settings.theme, updatedAt: p.settings.updatedAt } : undefined }
}

interface ServerState {
  completed: Record<string, string>
  removed: Record<string, string>
  visited: Record<string, string>
  days: string[]
  bookmarks: Persisted['bookmarks']
  settings: { theme: 'dark' | 'light' | null; updatedAt: string | null }
}

export function fromServer(s: ServerState): Persisted {
  return {
    completed: s.completed ?? {},
    removed: s.removed ?? {},
    recent: Object.entries(s.visited ?? {}).map(([id, at]) => ({ id, at })).sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 20),
    days: s.days ?? [],
    bookmarks: s.bookmarks ?? {},
    settings: s.settings?.theme ? { theme: s.settings.theme, updatedAt: s.settings.updatedAt ?? undefined } : {},
  }
}

let running = false
let again = false
let timer: ReturnType<typeof setTimeout> | undefined
let remoteTheme = false

/**
 * Sends this device's state, merges what the server returns, and stores the result. Safe to call at any time and any
 * number of times: the server merges per lesson by timestamp, so repeats, retries and two devices at once cannot lose work.
 */
export async function syncNow(): Promise<void> {
  if (useAuth.getState().status !== 'in') return patch({ status: 'guest', error: null })
  if (navigator.onLine === false) return patch({ status: 'offline' })
  if (running) {
    again = true
    return
  }
  running = true
  patch({ status: 'syncing', error: null })
  try {
    const local = useProgress.getState()
    const sent: Persisted = { completed: local.completed, removed: local.removed, recent: local.recent, days: local.days, bookmarks: local.bookmarks, settings: local.settings }
    const r = await authed<{ progress: ServerState }>('/api/progress/sync', toBody(sent))
    const now = useProgress.getState()
    // changes made while the request was in flight are merged in, not overwritten
    const merged = mergeProgress({ completed: now.completed, removed: now.removed, recent: now.recent, days: now.days, bookmarks: now.bookmarks, settings: now.settings }, fromServer(r.progress))
    useProgress.getState().applyRemote(merged)
    if (merged.settings.theme && merged.settings.theme !== useTheme.getState().theme) {
      remoteTheme = true
      useTheme.getState().set(merged.settings.theme)
      remoteTheme = false
    }
    const changedDuring = JSON.stringify(toBody(sent)) !== JSON.stringify(toBody({ ...now, recent: now.recent }))
    patch({ status: changedDuring ? 'pending' : 'synced', dirty: changedDuring, lastSyncAt: new Date().toISOString(), error: null })
    if (changedDuring) again = true
  } catch (e) {
    const offline = e instanceof ApiError && (e.problem === 'offline' || e.problem === 'timeout')
    patch({ status: offline ? 'offline' : 'error', error: e instanceof Error ? e.message : String(e), dirty: true })
  } finally {
    running = false
    if (again) {
      again = false
      schedule(1500)
    }
  }
}

function schedule(ms = 1200) {
  clearTimeout(timer)
  timer = setTimeout(() => void syncNow(), ms)
}

let started = false
/** Wires up the triggers: local changes, sign-in, coming back online, returning to the app, and a slow heartbeat. */
export function initSync() {
  if (started) return
  started = true
  onProgressSaved(() => {
    patch({ dirty: true, status: useAuth.getState().status === 'in' ? (navigator.onLine === false ? 'offline' : 'pending') : 'guest' })
    if (useAuth.getState().status === 'in') schedule()
  })
  useTheme.subscribe((s, prev) => {
    if (s.theme !== prev.theme && !remoteTheme) useProgress.getState().setSettings({ theme: s.theme })
  })
  window.addEventListener('decode-signed-in', () => {
    // first sync after sign-in: this device's guest progress is uploaded and the account's progress comes down
    patch({ dirty: true })
    void syncNow()
  })
  window.addEventListener('online', () => void syncNow())
  window.addEventListener('offline', () => patch({ status: useAuth.getState().status === 'in' ? 'offline' : 'guest' }))
  window.addEventListener('app-resume', () => void syncNow())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncNow()
  })
  window.addEventListener('app-pause', () => {
    if (useSync.getState().dirty) void syncNow() // push what we have before the system may suspend the app
  })
  setInterval(() => {
    if (useSync.getState().dirty || useSync.getState().status === 'error') void syncNow()
  }, 5 * 60_000)
  useAuth.subscribe((s, prev) => {
    if (s.status === 'in' && prev.status !== 'in') void syncNow()
    if (s.status === 'out') patch({ status: 'guest', dirty: false, error: null })
  })
  void useAuth.getState().restore().then(() => syncNow())
}
