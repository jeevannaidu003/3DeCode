import { create } from 'zustand'
import { ApiError, configProblem, request, requestBlob } from '../api/client'
import { secureGet, secureRemove, secureSet } from '../native/secureStorage'
import { emptyProgress, useProgress } from './progress'

const KEY = 'decode-session-v2'

export interface User {
  id: number
  username: string
}

interface Tokens {
  user: User
  accessToken: string
  accessExpiresAt: number
  refreshToken: string
}

/** The refresh token and user are kept in secure storage. The short-lived access token stays in memory only. */
let access: { token: string; expiresAt: number } | null = null
let refreshToken: string | null = null
let refreshing: Promise<boolean> | null = null

interface AuthState {
  user: User | null
  /** restoring: reading the saved sign-in at startup. */
  status: 'restoring' | 'out' | 'in'
  busy: boolean
  restore: () => Promise<void>
  register: (username: string, password: string) => Promise<void>
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

async function persist(t: Tokens) {
  access = { token: t.accessToken, expiresAt: t.accessExpiresAt }
  refreshToken = t.refreshToken
  await secureSet(KEY, JSON.stringify({ user: t.user, refreshToken: t.refreshToken }))
}

async function forget() {
  access = null
  refreshToken = null
  await secureRemove(KEY)
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  status: 'restoring',
  busy: false,

  restore: async () => {
    const raw = await secureGet(KEY)
    if (!raw) return set({ status: 'out' })
    try {
      const s = JSON.parse(raw) as { user: User; refreshToken: string }
      refreshToken = s.refreshToken
      // signed in as far as this device knows; the session is renewed in the background and works offline meanwhile
      set({ user: s.user, status: 'in' })
      await ensureAccess(true).catch(() => undefined)
    } catch {
      await forget()
      set({ status: 'out' })
    }
  },

  register: async (username, password) => {
    set({ busy: true })
    try {
      const r = await request<Tokens>('/api/auth/register', { body: { username, password } })
      await begin(r)
    } finally {
      set({ busy: false })
    }
  },

  login: async (username, password) => {
    set({ busy: true })
    try {
      const r = await request<Tokens>('/api/auth/login', { body: { username, password } })
      await begin(r)
    } finally {
      set({ busy: false })
    }
  },

  logout: async () => {
    const rt = refreshToken
    const token = access?.token
    if (rt) await request('/api/auth/logout', { body: { refreshToken: rt }, token, timeoutMs: 6000 }).catch(() => undefined) // best effort: the local sign-in is removed either way
    await forget()
    set({ user: null, status: 'out' })
    // a shared device must not carry the previous learner's progress into the next account
    useProgress.getState().replace(emptyProgress)
  },
}))

async function begin(r: Tokens) {
  await persist(r)
  useAuth.setState({ user: r.user, status: 'in' })
  // bring the account's progress here and merge it with what this device already has
  window.dispatchEvent(new CustomEvent('decode-signed-in'))
}

/** A valid access token, renewing it first if needed. Concurrent callers share one refresh. */
async function ensureAccess(force = false): Promise<string | null> {
  if (!force && access && access.expiresAt - 30_000 > Date.now()) return access.token
  if (!refreshToken) return null
  refreshing ??= (async () => {
    try {
      const r = await request<Tokens>('/api/auth/refresh', { body: { refreshToken }, timeoutMs: 15000 })
      await persist(r)
      useAuth.setState({ user: r.user, status: 'in' })
      return true
    } catch (e) {
      // the server said this sign-in is no longer valid: sign out. Network problems keep the user signed in.
      if (e instanceof ApiError && e.status === 401) {
        await forget()
        useAuth.setState({ user: null, status: 'out' })
      }
      throw e
    } finally {
      refreshing = null
    }
  })()
  await refreshing
  return access?.token ?? null
}

/** Calls an endpoint that needs sign-in, renewing the session once if the token expired. */
export async function authed<T>(path: string, body?: unknown, method?: string): Promise<T> {
  const bad = configProblem()
  if (bad) throw new ApiError(bad, 'not_configured')
  const token = await ensureAccess()
  if (!token) throw new ApiError('Not signed in.', 'client', 401, 'unauthorized')
  try {
    return await request<T>(path, { body, method, token })
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      const t2 = await ensureAccess(true)
      if (t2) return request<T>(path, { body, method, token: t2 })
    }
    throw e
  }
}

/** Like authed(), for a file download. */
export async function authedBlob(path: string): Promise<Blob> {
  const bad = configProblem()
  if (bad) throw new ApiError(bad, 'not_configured')
  const token = await ensureAccess()
  if (!token) throw new ApiError('Not signed in.', 'client', 401, 'unauthorized')
  try {
    return await requestBlob(path, token)
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      const t2 = await ensureAccess(true)
      if (t2) return requestBlob(path, t2)
    }
    throw e
  }
}
