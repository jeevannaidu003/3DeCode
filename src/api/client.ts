import { Capacitor } from '@capacitor/core'

/**
 * Where the backend lives.
 * - Website: the same origin that served the page (empty base), unless VITE_API_BASE is set.
 * - Android app: the page is served from https://localhost inside the app, so the API must be an absolute https URL
 *   set at build time with VITE_API_BASE. No secret belongs here; it is only the public address.
 */
const configured = ((import.meta.env.VITE_API_BASE as string | undefined) ?? '').trim().replace(/\/+$/, '')
export const API_BASE = configured
export const isNativeApp = () => Capacitor.isNativePlatform()

export type ApiProblem = 'not_configured' | 'insecure' | 'offline' | 'timeout' | 'wrong_server' | 'server' | 'client'

export class ApiError extends Error {
  constructor(message: string, public problem: ApiProblem, public status = 0, public code = '') {
    super(message)
  }
}

/** A clear reason the backend cannot be used from this build, or null when it can. */
export function configProblem(): string | null {
  if (isNativeApp() && !configured) return 'This app was built without a server address. Rebuild it with VITE_API_BASE set to your deployed 3DeCode backend (see the README).'
  if (isNativeApp() && !configured.startsWith('https://')) return 'The server address must start with https:// (Android blocks plain http).'
  return null
}

export interface RequestOptions {
  method?: string
  body?: unknown
  token?: string | null
  timeoutMs?: number
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const bad = configProblem()
  if (bad) throw new ApiError(bad, configured ? 'insecure' : 'not_configured')
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 20000)
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: opts.method ?? (opts.body === undefined ? 'GET' : 'POST'),
      headers: { ...(opts.body === undefined ? {} : { 'content-type': 'application/json' }), ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}) },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: ctl.signal,
    })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new ApiError('The server took too long to answer. Try again.', 'timeout')
    throw new ApiError(navigator.onLine === false ? 'You are offline.' : 'Cannot reach the server. Check your connection.', 'offline')
  } finally {
    clearTimeout(timer)
  }
  const text = await res.text()
  let data: Record<string, unknown>
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    // an HTML page instead of JSON means this address is not the API (for example the app's own page)
    throw new ApiError('The server address is not a 3DeCode backend. Check VITE_API_BASE.', 'wrong_server', res.status)
  }
  if (!res.ok) throw new ApiError(typeof data.error === 'string' ? data.error : `Request failed (${res.status})`, res.status >= 500 ? 'server' : 'client', res.status, typeof data.code === 'string' ? data.code : '')
  return data as T
}

/** Downloads a binary response (the certificate PDF). Errors come back as the same readable ApiError as request(). */
export async function requestBlob(path: string, token: string): Promise<Blob> {
  const bad = configProblem()
  if (bad) throw new ApiError(bad, configured ? 'insecure' : 'not_configured')
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 30000)
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { headers: { authorization: `Bearer ${token}` }, signal: ctl.signal })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new ApiError('The server took too long to answer. Try again.', 'timeout')
    throw new ApiError(navigator.onLine === false ? 'You are offline.' : 'Cannot reach the server. Check your connection.', 'offline')
  } finally {
    clearTimeout(timer)
  }
  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    let code = ''
    try {
      const j = (await res.json()) as { error?: string; code?: string }
      if (j.error) msg = j.error
      code = j.code ?? ''
    } catch {
      /* not JSON */
    }
    throw new ApiError(msg, res.status >= 500 ? 'server' : 'client', res.status, code)
  }
  if (!(res.headers.get('content-type') ?? '').includes('pdf')) throw new ApiError('The server did not return a PDF. Check VITE_API_BASE.', 'wrong_server', res.status)
  return res.blob()
}
