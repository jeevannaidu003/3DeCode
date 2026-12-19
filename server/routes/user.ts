import { z } from 'zod'
import type { Db } from '../db.js'
import { body, HttpError, json, query } from '../http.js'
import { authenticate, rateLimit, verifyPassword } from '../security.js'

const theme = z.enum(['dark', 'light'])

export async function getProfile(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const r = await db.query<Record<string, unknown>>(
    `SELECT u.id, u.username, u.email, u.created_at, p.display_name, p.profile_image, p.bio, p.learning_goal, p.preferred_theme FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id WHERE u.id = $1`,
    [a.userId],
  )
  if (!r[0]) throw new HttpError(404, 'not_found', 'Account not found.')
  const x = r[0]
  return json(200, { user: { id: Number(x.id), username: x.username, email: x.email, createdAt: x.created_at }, profile: { displayName: x.display_name, profileImage: x.profile_image, bio: x.bio, learningGoal: x.learning_goal, preferredTheme: x.preferred_theme } })
}

export async function updateProfile(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const b = await body(
    req,
    z.object({
      displayName: z.string().trim().max(60).nullable().optional(),
      bio: z.string().trim().max(500).nullable().optional(),
      learningGoal: z.string().trim().max(200).nullable().optional(),
      profileImage: z.string().max(300_000).nullable().optional(),
      preferredTheme: theme.nullable().optional(),
      email: z.string().trim().toLowerCase().email().max(200).nullable().optional(),
    }),
  )
  if (b.email !== undefined) {
    if (b.email) {
      const taken = await db.query(`SELECT 1 FROM users WHERE lower(email) = $1 AND id <> $2`, [b.email, a.userId])
      if (taken.length) throw new HttpError(409, 'email_taken', 'That email is already used.')
    }
    await db.query(`UPDATE users SET email = $1, updated_at = now() WHERE id = $2`, [b.email, a.userId])
  }
  const f = (v: unknown) => (v === undefined ? null : v)
  await db.query(
    `INSERT INTO user_profiles (user_id, display_name, bio, learning_goal, profile_image, preferred_theme) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (user_id) DO UPDATE SET
       display_name = CASE WHEN $7 THEN EXCLUDED.display_name ELSE user_profiles.display_name END,
       bio = CASE WHEN $8 THEN EXCLUDED.bio ELSE user_profiles.bio END,
       learning_goal = CASE WHEN $9 THEN EXCLUDED.learning_goal ELSE user_profiles.learning_goal END,
       profile_image = CASE WHEN $10 THEN EXCLUDED.profile_image ELSE user_profiles.profile_image END,
       preferred_theme = CASE WHEN $11 THEN EXCLUDED.preferred_theme ELSE user_profiles.preferred_theme END,
       updated_at = now()`,
    [a.userId, f(b.displayName), f(b.bio), f(b.learningGoal), f(b.profileImage), f(b.preferredTheme), b.displayName !== undefined, b.bio !== undefined, b.learningGoal !== undefined, b.profileImage !== undefined, b.preferredTheme !== undefined],
  )
  return getProfile(db, req)
}

/** Deletes the account and, through ON DELETE CASCADE, every row that belongs to it. Needs the password. */
export async function deleteAccount(db: Db, req: Request) {
  const a = await authenticate(db, req)
  await rateLimit(db, `delete:${a.userId}`, 5, 900)
  const b = await body(req, z.object({ password: z.string().min(1).max(128) }))
  const u = (await db.query<{ password_hash: string }>(`SELECT password_hash FROM users WHERE id = $1`, [a.userId]))[0]
  if (!u || !(await verifyPassword(b.password, u.password_hash))) throw new HttpError(403, 'invalid_credentials', 'Password is wrong.')
  await db.query(`DELETE FROM users WHERE id = $1`, [a.userId])
  return json(200, { ok: true })
}

// ---- settings --------------------------------------------------------------

const settingsBody = z.object({
  theme: theme.nullable().optional(),
  playbackSpeed: z.number().min(0.1).max(10).nullable().optional(),
  editorPreferences: z.record(z.string(), z.unknown()).optional(),
  notificationPreferences: z.record(z.string(), z.unknown()).optional(),
  updatedAt: z.string().datetime().optional(),
})

export const settingsRow = (r: Record<string, unknown> | undefined) => ({
  theme: (r?.theme as string | null) ?? null,
  playbackSpeed: r?.playback_speed == null ? null : Number(r.playback_speed),
  editorPreferences: (r?.editor_preferences as object) ?? {},
  notificationPreferences: (r?.notification_preferences as object) ?? {},
  updatedAt: r?.updated_at ? new Date(r.updated_at as string).toISOString() : null,
})

export async function getSettings(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const r = await db.query(`SELECT * FROM user_settings WHERE user_id = $1`, [a.userId])
  return json(200, { settings: settingsRow(r[0]) })
}

export async function putSettings(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const b = await body(req, settingsBody)
  await upsertSettings(db, a.userId, b)
  const r = await db.query(`SELECT * FROM user_settings WHERE user_id = $1`, [a.userId])
  return json(200, { settings: settingsRow(r[0]) })
}

/** Last write wins: a settings change older than what is stored is ignored. */
export async function upsertSettings(db: Db, userId: number, b: z.infer<typeof settingsBody>) {
  const at = clampTime(b.updatedAt)
  await db.query(
    `INSERT INTO user_settings (user_id, theme, playback_speed, editor_preferences, notification_preferences, updated_at) VALUES ($1,$2,$3,$4::jsonb,$5::jsonb,$6)
     ON CONFLICT (user_id) DO UPDATE SET
       theme = COALESCE(EXCLUDED.theme, user_settings.theme),
       playback_speed = COALESCE(EXCLUDED.playback_speed, user_settings.playback_speed),
       editor_preferences = user_settings.editor_preferences || EXCLUDED.editor_preferences,
       notification_preferences = user_settings.notification_preferences || EXCLUDED.notification_preferences,
       updated_at = EXCLUDED.updated_at
     WHERE EXCLUDED.updated_at >= user_settings.updated_at`,
    [userId, b.theme ?? null, b.playbackSpeed ?? null, JSON.stringify(b.editorPreferences ?? {}), JSON.stringify(b.notificationPreferences ?? {}), at],
  )
}

/** A device clock far in the future must not win every later conflict. */
export function clampTime(iso?: string): string {
  const max = Date.now() + 5 * 60_000
  const t = iso ? Date.parse(iso) : Date.now()
  return new Date(Number.isFinite(t) ? Math.min(t, max) : Date.now()).toISOString()
}

// ---- bookmarks -------------------------------------------------------------

const lessonId = z.string().regex(/^[a-z0-9-]{1,100}$/, 'is not a valid lesson id')

export async function listBookmarks(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const r = await db.query<{ lesson_id: string; created_at: string }>(`SELECT lesson_id, created_at FROM user_bookmarks WHERE user_id = $1 AND NOT is_removed ORDER BY created_at DESC`, [a.userId])
  return json(200, { bookmarks: r.map((x) => ({ lessonId: x.lesson_id, createdAt: x.created_at })) })
}

export async function addBookmark(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const b = await body(req, z.object({ lessonId }))
  await db.query(`INSERT INTO user_bookmarks (user_id, lesson_id) VALUES ($1,$2) ON CONFLICT (user_id, lesson_id) DO UPDATE SET is_removed = false, updated_at = now()`, [a.userId, b.lessonId])
  return json(201, { lessonId: b.lessonId })
}

export async function removeBookmark(db: Db, req: Request, id: string) {
  const a = await authenticate(db, req)
  const l = lessonId.safeParse(id)
  if (!l.success) throw new HttpError(400, 'invalid', 'Not a valid lesson id.')
  await db.query(`UPDATE user_bookmarks SET is_removed = true, updated_at = now() WHERE user_id = $1 AND lesson_id = $2`, [a.userId, id])
  return json(200, { ok: true })
}

// ---- practice --------------------------------------------------------------

export async function listSubmissions(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const q = query(new URL(req.url), z.object({ limit: z.coerce.number().int().min(1).max(100).default(20), offset: z.coerce.number().int().min(0).default(0), problemId: z.string().optional() }))
  const r = await db.query<Record<string, unknown>>(
    `SELECT problem_id, submission_status, attempts, execution_time, submitted_at FROM user_problem_submissions WHERE user_id = $1 AND ($2::text IS NULL OR problem_id = $2) ORDER BY submitted_at DESC LIMIT $3 OFFSET $4`,
    [a.userId, q.problemId ?? null, q.limit + 1, q.offset],
  )
  const items = r.slice(0, q.limit).map((x) => ({ problemId: x.problem_id, status: x.submission_status, attempts: x.attempts, executionTime: x.execution_time, submittedAt: x.submitted_at }))
  return json(200, { items, limit: q.limit, offset: q.offset, hasMore: r.length > q.limit })
}

export async function addSubmission(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const b = await body(
    req,
    z.object({ problemId: z.string().min(1).max(120), status: z.enum(['passed', 'failed', 'error']), attempts: z.number().int().min(1).max(10000).default(1), executionTime: z.number().int().min(0).max(3_600_000).optional(), clientId: z.string().max(80).optional(), submittedAt: z.string().datetime().optional() }),
  )
  // clientId makes a retried or offline-queued submission count once
  const r = await db.query<{ id: string }>(
    `INSERT INTO user_problem_submissions (user_id, problem_id, client_id, submission_status, attempts, execution_time, submitted_at) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (user_id, client_id) WHERE client_id IS NOT NULL DO NOTHING RETURNING id`,
    [a.userId, b.problemId, b.clientId ?? null, b.status, b.attempts, b.executionTime ?? null, clampTime(b.submittedAt)],
  )
  return json(r.length ? 201 : 200, { ok: true, duplicate: r.length === 0 })
}
