import { createHash, createHmac, randomBytes, scrypt as scryptCb, scryptSync, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { config } from './config.js'
import type { Db } from './db.js'
import { HttpError } from './http.js'

const scrypt = promisify(scryptCb) as (pw: string, salt: string, len: number, opts: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>

const N = 2 ** 15
const OPTS = { N, r: 8, p: 1, maxmem: 128 * N * 8 * 2 }

/** scrypt with a random salt per user. Format: scrypt2$<log2 N>$<salt>$<hash>. The first version (scrypt$salt$hash) still verifies. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex')
  return `scrypt2$15$${salt}$${(await scrypt(password, salt, 64, OPTS)).toString('hex')}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  let salt: string, hash: string, opts = OPTS
  if (parts[0] === 'scrypt2' && parts.length === 4) {
    ;[, , salt, hash] = parts
  } else if (parts[0] === 'scrypt' && parts.length === 3) {
    ;[, salt, hash] = parts
    opts = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
  } else return false
  const a = Buffer.from(hash, 'hex')
  const b = await scrypt(password, salt, a.length, opts)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Compared against when a username does not exist, so a missing account takes as long as a wrong password. */
let dummy: Promise<string> | undefined
export const dummyHash = () => (dummy ??= hashPassword('not-a-real-password'))

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
export const randomToken = (bytes = 32) => randomBytes(bytes).toString('base64url')

async function secret(db: Db): Promise<string> {
  if (config.authSecret) return config.authSecret
  const rows = await db.query<{ value: string }>(`SELECT value FROM settings WHERE key = 'token_secret'`)
  if (rows[0]) return rows[0].value
  await db.query(`INSERT INTO settings (key, value) VALUES ('token_secret', $1) ON CONFLICT (key) DO NOTHING`, [randomBytes(32).toString('hex')])
  return (await db.query<{ value: string }>(`SELECT value FROM settings WHERE key = 'token_secret'`))[0].value
}

const b64 = (s: string) => Buffer.from(s).toString('base64url')

/** Short-lived signed access token: user id, session id, expiry. */
export async function signAccess(db: Db, userId: number, sessionId: string): Promise<{ token: string; expiresAt: number }> {
  const expiresAt = Date.now() + config.accessTokenMinutes * 60_000
  const body = b64(JSON.stringify({ u: userId, s: sessionId, exp: expiresAt }))
  const sig = createHmac('sha256', await secret(db)).update(body).digest('base64url')
  return { token: `${body}.${sig}`, expiresAt }
}

export interface Auth {
  userId: number
  sessionId: string
}

/** The signed-in user for a request, or a 401. Also checks the session was not revoked (logout, password change). */
export async function authenticate(db: Db, req: Request): Promise<Auth> {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const [body, sig] = token.split('.')
  const fail = () => new HttpError(401, 'unauthorized', 'Not signed in.')
  if (!body || !sig) throw fail()
  const want = createHmac('sha256', await secret(db)).update(body).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(want)
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw fail()
  let p: { u: number; s: string; exp: number }
  try {
    p = JSON.parse(Buffer.from(body, 'base64url').toString())
  } catch {
    throw fail()
  }
  if (typeof p.u !== 'number' || typeof p.s !== 'string' || p.exp <= Date.now()) throw new HttpError(401, 'token_expired', 'Session expired.')
  const rows = await db.query(`SELECT 1 FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = $1 AND s.user_id = $2 AND s.revoked_at IS NULL AND s.expires_at > now() AND u.account_status = 'active'`, [p.s, p.u])
  if (!rows.length) throw fail()
  return { userId: p.u, sessionId: p.s }
}

/** Starts a session and returns the pair of tokens. The refresh token is stored only as a hash. */
export async function startSession(db: Db, userId: number, userAgent: string | null, familyId?: string) {
  const sessionId = randomToken(12)
  const secretPart = randomToken(32)
  await db.query(`INSERT INTO sessions (id, user_id, family_id, refresh_hash, user_agent, expires_at) VALUES ($1, $2, $3, $4, $5, now() + ($6 || ' days')::interval)`, [sessionId, userId, familyId ?? randomToken(12), sha256(secretPart), userAgent?.slice(0, 200) ?? null, String(config.refreshTokenDays)])
  const access = await signAccess(db, userId, sessionId)
  return { accessToken: access.token, accessExpiresAt: access.expiresAt, refreshToken: `${sessionId}.${secretPart}` }
}

/** Fixed-window rate limit kept in the database, so it holds across serverless instances. */
export async function rateLimit(db: Db, key: string, max: number, windowSeconds: number) {
  const windowStart = Math.floor(Date.now() / 1000 / windowSeconds) * windowSeconds
  const rows = await db.query<{ count: number }>(`INSERT INTO rate_limits (key, window_start, count) VALUES ($1, $2, 1) ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limits.count + 1 RETURNING count`, [key, windowStart])
  if (Math.random() < 0.02) await db.query(`DELETE FROM rate_limits WHERE window_start < $1`, [Math.floor(Date.now() / 1000) - 86400]).catch(() => undefined)
  if (rows[0].count > max) {
    const retry = windowStart + windowSeconds - Math.floor(Date.now() / 1000)
    throw new HttpError(429, 'rate_limited', 'Too many attempts. Try again later.', { 'retry-after': String(Math.max(1, retry)) })
  }
}

export const clientIp = (req: Request) => (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'

// kept for tests that need a synchronous hash
export const _scryptSync = scryptSync
