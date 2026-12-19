import { z } from 'zod'
import type { Db } from '../db.js'
import { body, HttpError, json, query } from '../http.js'
import { authenticate } from '../security.js'
import { clampTime, settingsRow, upsertSettings } from './user.js'

const lessonId = z.string().regex(/^[a-z0-9-]{1,100}$/, 'is not a valid lesson id')
const iso = z.string().datetime()

/**
 * The state a device holds. Every item carries the time it changed, and the server keeps the newest per item, so sending the
 * same state twice, sending it late, or sending it from two devices at once can never undo newer work (last write wins per lesson).
 */
const syncBody = z.object({
  completed: z.record(lessonId, iso).default({}),
  removed: z.record(lessonId, iso).default({}),
  visited: z.record(lessonId, iso).default({}),
  categories: z.record(lessonId, z.string().max(100)).default({}),
  timeSpent: z.record(lessonId, z.number().int().min(0).max(1_000_000)).default({}),
  days: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(800).default([]),
  bookmarks: z.record(lessonId, z.object({ at: iso, removed: z.boolean().optional() })).default({}),
  settings: z
    .object({ theme: z.enum(['dark', 'light']).nullable().optional(), playbackSpeed: z.number().min(0.1).max(10).nullable().optional(), editorPreferences: z.record(z.string(), z.unknown()).optional(), notificationPreferences: z.record(z.string(), z.unknown()).optional(), updatedAt: iso.optional() })
    .optional(),
})

const MAX_IDS = 600

export async function sync(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const b = await body(req, syncBody)
  await applySync(db, a.userId, b)
  return json(200, { progress: await readState(db, a.userId), serverTime: new Date().toISOString() })
}

type SyncBody = z.infer<typeof syncBody>

export async function applySync(db: Db, userId: number, b: SyncBody) {
  const ids = new Set([...Object.keys(b.completed), ...Object.keys(b.removed), ...Object.keys(b.visited), ...Object.keys(b.timeSpent)])
  if (ids.size > MAX_IDS) throw new HttpError(400, 'too_many', 'Too many lessons in one sync.')
  const rows = [...ids].map((id) => {
    const c = b.completed[id]
    const r = b.removed[id]
    const changed = c || r ? (c && (!r || c >= r) ? c : r) : null
    const status = changed ? (c && (!r || c >= r) ? 'completed' : 'in_progress') : 'in_progress'
    return { id, cat: b.categories[id] ?? null, status, completedAt: status === 'completed' ? clampTime(c) : null, changed: changed ? clampTime(changed) : null, visited: b.visited[id] ? clampTime(b.visited[id]) : null, time: b.timeSpent[id] ?? 0 }
  })
  await db.tx(async (q) => {
    if (rows.length) {
      await q(
        `INSERT INTO user_progress (user_id, lesson_id, category_id, completion_status, completion_percentage, completed_at, completion_changed_at, last_position, time_spent)
         SELECT $1, t.lesson_id, t.category_id, t.status, CASE WHEN t.status = 'completed' THEN 100 ELSE 0 END, t.completed_at, t.changed_at,
                CASE WHEN t.visited_at IS NULL THEN NULL ELSE jsonb_build_object('at', to_char(t.visited_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) END, t.time_spent
         FROM unnest($2::text[], $3::text[], $4::text[], $5::timestamptz[], $6::timestamptz[], $7::timestamptz[], $8::int[]) AS t(lesson_id, category_id, status, completed_at, changed_at, visited_at, time_spent)
         ON CONFLICT (user_id, lesson_id) DO UPDATE SET
           completion_status = CASE WHEN EXCLUDED.completion_changed_at IS NOT NULL AND (user_progress.completion_changed_at IS NULL OR EXCLUDED.completion_changed_at > user_progress.completion_changed_at) THEN EXCLUDED.completion_status ELSE user_progress.completion_status END,
           completion_percentage = CASE WHEN EXCLUDED.completion_changed_at IS NOT NULL AND (user_progress.completion_changed_at IS NULL OR EXCLUDED.completion_changed_at > user_progress.completion_changed_at) THEN EXCLUDED.completion_percentage ELSE user_progress.completion_percentage END,
           completed_at = CASE WHEN EXCLUDED.completion_changed_at IS NOT NULL AND (user_progress.completion_changed_at IS NULL OR EXCLUDED.completion_changed_at > user_progress.completion_changed_at) THEN EXCLUDED.completed_at ELSE user_progress.completed_at END,
           completion_changed_at = CASE WHEN EXCLUDED.completion_changed_at IS NOT NULL AND (user_progress.completion_changed_at IS NULL OR EXCLUDED.completion_changed_at > user_progress.completion_changed_at) THEN EXCLUDED.completion_changed_at ELSE user_progress.completion_changed_at END,
           last_position = CASE WHEN EXCLUDED.last_position IS NOT NULL AND (user_progress.last_position IS NULL OR EXCLUDED.last_position->>'at' > user_progress.last_position->>'at') THEN EXCLUDED.last_position ELSE user_progress.last_position END,
           time_spent = GREATEST(user_progress.time_spent, EXCLUDED.time_spent),
           category_id = COALESCE(EXCLUDED.category_id, user_progress.category_id),
           updated_at = now()`,
        [userId, rows.map((r) => r.id), rows.map((r) => r.cat), rows.map((r) => r.status), rows.map((r) => r.completedAt), rows.map((r) => r.changed), rows.map((r) => r.visited), rows.map((r) => r.time)],
      )
    }
    if (b.days.length) {
      const days = [...new Set(b.days)].sort().slice(-400)
      await q(`INSERT INTO user_activity (user_id, activity_type, activity_date) SELECT $1, 'study_day', d::date FROM unnest($2::text[]) d ON CONFLICT DO NOTHING`, [userId, days])
    }
    const bm = Object.entries(b.bookmarks)
    if (bm.length) {
      await q(
        `INSERT INTO user_bookmarks (user_id, lesson_id, is_removed, updated_at) SELECT $1, t.l, t.r, t.u FROM unnest($2::text[], $3::boolean[], $4::timestamptz[]) AS t(l, r, u)
         ON CONFLICT (user_id, lesson_id) DO UPDATE SET is_removed = EXCLUDED.is_removed, updated_at = EXCLUDED.updated_at WHERE EXCLUDED.updated_at > user_bookmarks.updated_at`,
        [userId, bm.map(([l]) => l), bm.map(([, v]) => !!v.removed), bm.map(([, v]) => clampTime(v.at))],
      )
    }
  })
  if (b.settings) await upsertSettings(db, userId, b.settings)
  await refreshStreak(db, userId)
}

const dayStr = (d: Date) => d.toISOString().slice(0, 10)

/** Streak figures are computed from the stored study days, never trusted from a device. */
export async function refreshStreak(db: Db, userId: number) {
  const r = await db.query<{ d: string }>(`SELECT to_char(activity_date, 'YYYY-MM-DD') AS d FROM user_activity WHERE user_id = $1 AND activity_type = 'study_day' ORDER BY activity_date`, [userId])
  const days = r.map((x) => x.d)
  const set = new Set(days)
  let longest = 0
  let run = 0
  let prev: string | null = null
  for (const d of days) {
    run = prev && Date.parse(d) - Date.parse(prev) === 86400000 ? run + 1 : 1
    longest = Math.max(longest, run)
    prev = d
  }
  // the streak is "alive" if the latest study day is today or yesterday (UTC; devices show their own local-time streak)
  const last = days[days.length - 1] ?? null
  let current = 0
  if (last) {
    const today = dayStr(new Date())
    const yesterday = dayStr(new Date(Date.now() - 86400000))
    if (last === today || last === yesterday) {
      const cur = new Date(last + 'T00:00:00Z')
      while (set.has(dayStr(cur))) {
        current++
        cur.setUTCDate(cur.getUTCDate() - 1)
      }
    }
  }
  await db.query(
    `INSERT INTO user_streaks (user_id, current_streak, longest_streak, last_activity_date) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id) DO UPDATE SET current_streak = EXCLUDED.current_streak, longest_streak = EXCLUDED.longest_streak, last_activity_date = EXCLUDED.last_activity_date, updated_at = now()`,
    [userId, current, longest, last],
  )
  return { current, longest, lastActivityDate: last }
}

/** The merged state, in the same shape the app keeps locally. */
export async function readState(db: Db, userId: number) {
  const [prog, days, bms, settings, streak] = await Promise.all([
    db.query<{ lesson_id: string; completion_status: string; completed_at: string | null; completion_changed_at: string | null; last_position: { at?: string } | null; time_spent: number; category_id: string | null }>(`SELECT lesson_id, completion_status, completed_at, completion_changed_at, last_position, time_spent, category_id FROM user_progress WHERE user_id = $1`, [userId]),
    db.query<{ d: string }>(`SELECT to_char(activity_date, 'YYYY-MM-DD') AS d FROM user_activity WHERE user_id = $1 AND activity_type = 'study_day' ORDER BY activity_date DESC LIMIT 400`, [userId]),
    db.query<{ lesson_id: string; is_removed: boolean; updated_at: string }>(`SELECT lesson_id, is_removed, updated_at FROM user_bookmarks WHERE user_id = $1`, [userId]),
    db.query(`SELECT * FROM user_settings WHERE user_id = $1`, [userId]),
    db.query<{ current_streak: number; longest_streak: number; last_activity_date: string | null }>(`SELECT current_streak, longest_streak, last_activity_date FROM user_streaks WHERE user_id = $1`, [userId]),
  ])
  const completed: Record<string, string> = {}
  const removed: Record<string, string> = {}
  const visited: Record<string, string> = {}
  const timeSpent: Record<string, number> = {}
  const categories: Record<string, string> = {}
  for (const r of prog) {
    if (r.completion_status === 'completed' && r.completed_at) completed[r.lesson_id] = new Date(r.completed_at).toISOString()
    else if (r.completion_changed_at) removed[r.lesson_id] = new Date(r.completion_changed_at).toISOString()
    if (r.last_position?.at) visited[r.lesson_id] = r.last_position.at
    if (r.time_spent) timeSpent[r.lesson_id] = r.time_spent
    if (r.category_id) categories[r.lesson_id] = r.category_id
  }
  const bookmarks: Record<string, { at: string; removed?: boolean }> = {}
  for (const r of bms) bookmarks[r.lesson_id] = { at: new Date(r.updated_at).toISOString(), ...(r.is_removed ? { removed: true } : {}) }
  const s = streak[0]
  return {
    completed,
    removed,
    visited,
    timeSpent,
    categories,
    days: days.map((d) => d.d).sort(),
    bookmarks,
    settings: settingsRow(settings[0]),
    streak: { current: s?.current_streak ?? 0, longest: s?.longest_streak ?? 0, lastActivityDate: s?.last_activity_date ?? null },
    totalTimeSpent: Object.values(timeSpent).reduce((x, y) => x + y, 0),
  }
}

export async function listProgress(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const q = query(new URL(req.url), z.object({ limit: z.coerce.number().int().min(1).max(500).default(300), offset: z.coerce.number().int().min(0).default(0) }))
  const r = await db.query<Record<string, unknown>>(`SELECT lesson_id, category_id, completion_status, completion_percentage, last_position, time_spent, completed_at, updated_at FROM user_progress WHERE user_id = $1 ORDER BY lesson_id LIMIT $2 OFFSET $3`, [a.userId, q.limit + 1, q.offset])
  const items = r.slice(0, q.limit).map((x) => ({ lessonId: x.lesson_id, categoryId: x.category_id, status: x.completion_status, percentage: x.completion_percentage, lastPosition: x.last_position, timeSpent: x.time_spent, completedAt: x.completed_at, updatedAt: x.updated_at }))
  return json(200, { items, limit: q.limit, offset: q.offset, hasMore: r.length > q.limit })
}

export async function putLesson(db: Db, req: Request, id: string) {
  const a = await authenticate(db, req)
  const l = lessonId.safeParse(id)
  if (!l.success) throw new HttpError(400, 'invalid', 'Not a valid lesson id.')
  const b = await body(req, z.object({ completed: z.boolean().optional(), categoryId: z.string().max(100).optional(), at: iso.optional(), timeSpent: z.number().int().min(0).max(1_000_000).optional() }))
  const at = clampTime(b.at)
  await applySync(db, a.userId, {
    completed: b.completed === true ? { [id]: at } : {},
    removed: b.completed === false ? { [id]: at } : {},
    visited: { [id]: at },
    categories: b.categoryId ? { [id]: b.categoryId } : {},
    timeSpent: b.timeSpent !== undefined ? { [id]: b.timeSpent } : {},
    days: [dayStr(new Date(at))],
    bookmarks: {},
  })
  const st = await readState(db, a.userId)
  return json(200, { lessonId: id, completed: id in st.completed, completedAt: st.completed[id] ?? null })
}

export async function summary(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const [c, t] = await Promise.all([
    db.query<{ n: string }>(`SELECT count(*) AS n FROM user_progress WHERE user_id = $1 AND completion_status = 'completed'`, [a.userId]),
    db.query<{ s: string | null; last: string | null }>(`SELECT sum(time_spent) AS s, (SELECT lesson_id FROM user_progress WHERE user_id = $1 AND last_position IS NOT NULL ORDER BY last_position->>'at' DESC LIMIT 1) AS last FROM user_progress WHERE user_id = $1`, [a.userId]),
  ])
  const streak = await refreshStreak(db, a.userId)
  return json(200, { completedLessons: Number(c[0].n), totalTimeSpent: Number(t[0].s ?? 0), lastVisitedLesson: t[0].last, streak })
}

export async function streaks(db: Db, req: Request) {
  const a = await authenticate(db, req)
  return json(200, { streak: await refreshStreak(db, a.userId) })
}
