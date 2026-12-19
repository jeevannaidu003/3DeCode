import { z } from 'zod'
import type { Db } from '../db.js'
import { body, HttpError, json, query } from '../http.js'
import { authenticate, clientIp, dummyHash, hashPassword, rateLimit, sha256, signAccess, startSession, verifyPassword } from '../security.js'

const username = z.string().trim().regex(/^[A-Za-z0-9_.-]{3,32}$/, 'must be 3 to 32 characters: letters, digits, dot, dash or underscore')
const COMMON = new Set(['password', '12345678', '123456789', 'qwertyui', 'iloveyou', 'password1', '11111111', 'abcd1234', 'qwerty123'])

/** Password rules for new passwords. Existing accounts may still sign in with an older, shorter one. */
const newPassword = (name?: string) =>
  z
    .string()
    .min(8, 'must be at least 8 characters')
    .max(128, 'must be at most 128 characters')
    .refine((p) => /[A-Za-z]/.test(p) && /[0-9]/.test(p), 'must contain a letter and a digit')
    .refine((p) => !COMMON.has(p.toLowerCase()), 'is too common')
    .refine((p) => !name || p.toLowerCase() !== name.toLowerCase(), 'must differ from the username')

const publicUser = (r: { id: string | number; username: string }) => ({ id: Number(r.id), username: r.username })
const ua = (req: Request) => req.headers.get('user-agent')

export async function register(db: Db, req: Request) {
  const ip = clientIp(req)
  await rateLimit(db, `register:${ip}`, 10, 3600)
  const b = await body(req, z.object({ username, password: z.string().max(128) }))
  const pw = newPassword(b.username).safeParse(b.password)
  if (!pw.success) throw new HttpError(400, 'weak_password', `Password ${pw.error.issues[0].message}.`)
  const taken = await db.query(`SELECT 1 FROM users WHERE username_lower = $1`, [b.username.toLowerCase()])
  if (taken.length) throw new HttpError(409, 'username_taken', 'That username is already taken.')
  const hash = await hashPassword(b.password)
  let id: number
  try {
    const rows = await db.query<{ id: string }>(`INSERT INTO users (username, username_lower, password_hash, last_login) VALUES ($1, $2, $3, now()) RETURNING id`, [b.username, b.username.toLowerCase(), hash])
    id = Number(rows[0].id)
  } catch {
    throw new HttpError(409, 'username_taken', 'That username is already taken.') // two requests raced on the unique index
  }
  await db.query(`INSERT INTO user_profiles (user_id, display_name) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [id, b.username])
  const s = await startSession(db, id, ua(req))
  return json(201, { user: { id, username: b.username }, ...s })
}

export async function login(db: Db, req: Request) {
  const ip = clientIp(req)
  const b = await body(req, z.object({ username: z.string().trim().min(1).max(64), password: z.string().min(1).max(128) }))
  const lower = b.username.toLowerCase()
  await rateLimit(db, `login:ip:${ip}`, 30, 900)
  await rateLimit(db, `login:user:${lower}`, 8, 900)
  const rows = await db.query<{ id: string; username: string; password_hash: string; account_status: string }>(`SELECT id, username, password_hash, account_status FROM users WHERE username_lower = $1`, [lower])
  const u = rows[0]
  const ok = await verifyPassword(b.password, u ? u.password_hash : await dummyHash())
  // one message for "no such user" and "wrong password"
  if (!u || !ok || u.account_status !== 'active') throw new HttpError(401, 'invalid_credentials', 'Wrong username or password.')
  await db.query(`UPDATE users SET last_login = now() WHERE id = $1`, [u.id])
  const s = await startSession(db, Number(u.id), ua(req))
  return json(200, { user: publicUser(u), ...s })
}

/** Exchanges a refresh token for a new pair and retires the old one. Reusing a retired token revokes the whole login family. */
export async function refresh(db: Db, req: Request) {
  const b = await body(req, z.object({ refreshToken: z.string().min(10).max(200) }))
  await rateLimit(db, `refresh:ip:${clientIp(req)}`, 120, 900)
  const [sid, secretPart] = b.refreshToken.split('.')
  const bad = () => new HttpError(401, 'invalid_refresh', 'Please sign in again.')
  if (!sid || !secretPart) throw bad()
  const rows = await db.query<{ user_id: string; family_id: string; refresh_hash: string; revoked_at: string | null; expired: boolean }>(`SELECT user_id, family_id, refresh_hash, revoked_at, expires_at <= now() AS expired FROM sessions WHERE id = $1`, [sid])
  const s = rows[0]
  if (!s || s.refresh_hash !== sha256(secretPart)) throw bad()
  if (s.revoked_at) {
    await db.query(`UPDATE sessions SET revoked_at = now() WHERE family_id = $1 AND revoked_at IS NULL`, [s.family_id]) // token reuse: assume theft
    throw bad()
  }
  if (s.expired) throw bad()
  const u = await db.query<{ id: string; username: string; account_status: string }>(`SELECT id, username, account_status FROM users WHERE id = $1`, [s.user_id])
  if (!u[0] || u[0].account_status !== 'active') throw bad()
  await db.query(`UPDATE sessions SET revoked_at = now(), last_used_at = now() WHERE id = $1`, [sid])
  const next = await startSession(db, Number(s.user_id), ua(req), s.family_id)
  return json(200, { user: publicUser(u[0]), ...next })
}

export async function logout(db: Db, req: Request) {
  const a = await authenticate(db, req).catch(() => null)
  const b = await body(req, z.object({ refreshToken: z.string().optional(), allDevices: z.boolean().optional() }).default({})).catch(() => ({}) as { refreshToken?: string; allDevices?: boolean })
  if (a) {
    if (b.allDevices) await db.query(`UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`, [a.userId])
    else await db.query(`UPDATE sessions SET revoked_at = now() WHERE family_id = (SELECT family_id FROM sessions WHERE id = $1) AND revoked_at IS NULL`, [a.sessionId])
  } else if (b.refreshToken) {
    const sid = b.refreshToken.split('.')[0]
    await db.query(`UPDATE sessions SET revoked_at = now() WHERE family_id = (SELECT family_id FROM sessions WHERE id = $1) AND revoked_at IS NULL`, [sid])
  }
  return json(200, { ok: true })
}

export async function me(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const r = await db.query<{ id: string; username: string; email: string | null; created_at: string }>(`SELECT id, username, email, created_at FROM users WHERE id = $1`, [a.userId])
  if (!r[0]) throw new HttpError(401, 'unauthorized', 'Not signed in.')
  return json(200, { user: { ...publicUser(r[0]), email: r[0].email, createdAt: r[0].created_at } })
}

export async function usernameAvailable(db: Db, req: Request) {
  await rateLimit(db, `avail:${clientIp(req)}`, 60, 600)
  const q = query(new URL(req.url), z.object({ username }))
  const r = await db.query(`SELECT 1 FROM users WHERE username_lower = $1`, [q.username.toLowerCase()])
  return json(200, { username: q.username, available: r.length === 0 })
}

export async function changePassword(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const b = await body(req, z.object({ currentPassword: z.string().min(1).max(128), newPassword: z.string().max(128) }))
  const u = (await db.query<{ username: string; password_hash: string }>(`SELECT username, password_hash FROM users WHERE id = $1`, [a.userId]))[0]
  await rateLimit(db, `pw:${a.userId}`, 10, 900)
  if (!u || !(await verifyPassword(b.currentPassword, u.password_hash))) throw new HttpError(403, 'invalid_credentials', 'Current password is wrong.')
  const pw = newPassword(u.username).safeParse(b.newPassword)
  if (!pw.success) throw new HttpError(400, 'weak_password', `Password ${pw.error.issues[0].message}.`)
  await db.query(`UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2`, [await hashPassword(b.newPassword), a.userId])
  await db.query(`UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND id <> $2 AND revoked_at IS NULL`, [a.userId, a.sessionId]) // other devices must sign in again
  return json(200, { ok: true })
}

export { signAccess }
