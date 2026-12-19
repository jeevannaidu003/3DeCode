import { beforeAll, describe, expect, it } from 'vitest'

process.env.DB_MEMORY = '1'
process.env.LOG_REQUESTS = '0'
if (!process.env.TEST_DATABASE_URL) delete process.env.DATABASE_URL
else process.env.DATABASE_URL = process.env.TEST_DATABASE_URL

const { handle } = await import('../server/handlers')
const { getDb } = await import('../server/db')

type J = Record<string, any>
async function call(method: string, path: string, opts: { body?: unknown; token?: string; ip?: string; origin?: string } = {}): Promise<{ status: number; json: J; headers: Headers }> {
  const headers: Record<string, string> = { 'content-type': 'application/json', 'x-forwarded-for': opts.ip ?? '10.0.0.1' }
  if (opts.token) headers.authorization = `Bearer ${opts.token}`
  if (opts.origin) headers.origin = opts.origin
  const r = await handle(new Request(`https://api.test${path}`, { method, headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) }))
  const text = await r.text()
  return { status: r.status, json: text ? JSON.parse(text) : {}, headers: r.headers }
}
let n = 0
const fresh = async (ip?: string) => {
  const username = `user${++n}x`
  const r = await call('POST', '/api/auth/register', { body: { username, password: 'goodpass123' }, ip: ip ?? `10.1.${n}.1` })
  return { username, ...r.json } as { username: string; accessToken: string; refreshToken: string; user: { id: number } }
}
const T1 = '2026-12-01T10:00:00.000Z'
const T2 = '2026-12-02T10:00:00.000Z'
const T3 = '2026-12-03T10:00:00.000Z'

beforeAll(async () => {
  await getDb()
})

describe('authentication', () => {
  it('registers a user, stores only a hash, and returns tokens (no recovery code)', async () => {
    const u = await fresh()
    expect(u.accessToken).toBeTruthy()
    expect(u.refreshToken).toBeTruthy()
    expect((u as Record<string, unknown>).recoveryCode).toBeUndefined()
    const rows = await (await getDb()).query<{ password_hash: string; recovery_hash: string | null }>(`SELECT password_hash, recovery_hash FROM users WHERE id = $1`, [u.user.id])
    expect(rows[0].password_hash).toMatch(/^scrypt2\$/)
    expect(rows[0].password_hash).not.toContain('goodpass123')
    expect(rows[0].recovery_hash).toBeNull()
  })

  it('rejects a duplicate username (case-insensitive), bad usernames and weak passwords', async () => {
    const u = await fresh()
    expect((await call('POST', '/api/auth/register', { body: { username: u.username.toUpperCase(), password: 'goodpass123' }, ip: '10.9.0.1' })).status).toBe(409)
    expect((await call('POST', '/api/auth/register', { body: { username: 'a b', password: 'goodpass123' }, ip: '10.9.0.1' })).status).toBe(400)
    const weak = await call('POST', '/api/auth/register', { body: { username: 'weakling1', password: 'short1' }, ip: '10.9.0.1' })
    expect(weak.status).toBe(400)
    expect(weak.json.code).toBe('weak_password')
    expect((await call('POST', '/api/auth/register', { body: { username: 'weakling2', password: 'onlyletters' }, ip: '10.9.0.1' })).status).toBe(400)
  })

  it('logs in, and gives the same answer for a wrong password and an unknown user', async () => {
    const u = await fresh()
    const ok = await call('POST', '/api/auth/login', { body: { username: u.username.toUpperCase(), password: 'goodpass123' }, ip: '10.2.0.1' })
    expect(ok.status).toBe(200)
    expect(ok.json.accessToken).toBeTruthy()
    const wrong = await call('POST', '/api/auth/login', { body: { username: u.username, password: 'wrongpass999' }, ip: '10.2.0.2' })
    const none = await call('POST', '/api/auth/login', { body: { username: 'nobody-here', password: 'wrongpass999' }, ip: '10.2.0.3' })
    expect(wrong.status).toBe(401)
    expect(none.status).toBe(401)
    expect(wrong.json).toEqual(none.json)
  })

  it('rate-limits repeated failed logins', async () => {
    const u = await fresh()
    let last = 0
    for (let i = 0; i < 12; i++) last = (await call('POST', '/api/auth/login', { body: { username: u.username, password: 'nope-nope-1' }, ip: '10.3.0.1' })).status
    expect(last).toBe(429)
    const r = await call('POST', '/api/auth/login', { body: { username: u.username, password: 'nope-nope-1' }, ip: '10.3.0.1' })
    expect(r.headers.get('retry-after')).toBeTruthy()
  })

  it('rejects invalid and tampered tokens, accepts a valid one', async () => {
    const u = await fresh()
    expect((await call('GET', '/api/auth/me')).status).toBe(401)
    expect((await call('GET', '/api/auth/me', { token: 'garbage' })).status).toBe(401)
    expect((await call('GET', '/api/auth/me', { token: u.accessToken.slice(0, -3) + 'abc' })).status).toBe(401)
    const me = await call('GET', '/api/auth/me', { token: u.accessToken })
    expect(me.status).toBe(200)
    expect(me.json.user.username).toBe(u.username)
    expect(JSON.stringify(me.json)).not.toMatch(/hash|password/i)
  })

  it('treats an expired access token as expired, and a refresh brings a new one', async () => {
    const u = await fresh()
    const db = await getDb()
    // age the session out from under the token
    const expired = { ...(await import('../server/security')) }
    const { signAccess } = expired
    const sid = u.refreshToken.split('.')[0]
    const old = await signAccess(db, u.user.id, sid)
    const realNow = Date.now
    Date.now = () => realNow() + 16 * 60_000
    try {
      expect((await call('GET', '/api/auth/me', { token: old.token })).status).toBe(401)
    } finally {
      Date.now = realNow
    }
    const r = await call('POST', '/api/auth/refresh', { body: { refreshToken: u.refreshToken } })
    expect(r.status).toBe(200)
    expect((await call('GET', '/api/auth/me', { token: r.json.accessToken })).status).toBe(200)
  })

  it('rotates refresh tokens and revokes the whole login if an old one is replayed', async () => {
    const u = await fresh()
    const r1 = await call('POST', '/api/auth/refresh', { body: { refreshToken: u.refreshToken } })
    expect(r1.status).toBe(200)
    const replay = await call('POST', '/api/auth/refresh', { body: { refreshToken: u.refreshToken } })
    expect(replay.status).toBe(401)
    // the replay revoked the family, so the newest token is dead too
    expect((await call('POST', '/api/auth/refresh', { body: { refreshToken: r1.json.refreshToken } })).status).toBe(401)
    expect((await call('GET', '/api/auth/me', { token: r1.json.accessToken })).status).toBe(401)
  })

  it('logs out: the session and its refresh token stop working', async () => {
    const u = await fresh()
    expect((await call('POST', '/api/auth/logout', { token: u.accessToken, body: {} })).status).toBe(200)
    expect((await call('GET', '/api/auth/me', { token: u.accessToken })).status).toBe(401)
    expect((await call('POST', '/api/auth/refresh', { body: { refreshToken: u.refreshToken } })).status).toBe(401)
  })

  it('checks username availability', async () => {
    const u = await fresh()
    expect((await call('GET', `/api/auth/username-available?username=${u.username}`)).json.available).toBe(false)
    expect((await call('GET', '/api/auth/username-available?username=totally-free-name')).json.available).toBe(true)
  })

  it('changes the password: old one stops working, new one works, other devices are signed out, this one stays signed in', async () => {
    const u = await fresh()
    const second = await call('POST', '/api/auth/login', { body: { username: u.username, password: 'goodpass123' }, ip: '10.4.0.1' })
    expect((await call('POST', '/api/auth/password', { token: u.accessToken, body: { currentPassword: 'wrong-one-1', newPassword: 'newpass4567' } })).status).toBe(403)
    const weak = await call('POST', '/api/auth/password', { token: u.accessToken, body: { currentPassword: 'goodpass123', newPassword: 'short1' } })
    expect(weak.status).toBe(400)
    expect(weak.json.code).toBe('weak_password')
    expect((await call('POST', '/api/auth/password', { token: u.accessToken, body: { currentPassword: 'goodpass123', newPassword: 'newpass4567' } })).status).toBe(200)
    expect((await call('GET', '/api/auth/me', { token: second.json.accessToken })).status).toBe(401)
    expect((await call('GET', '/api/auth/me', { token: u.accessToken })).status).toBe(200)
    expect((await call('POST', '/api/auth/login', { body: { username: u.username, password: 'goodpass123' }, ip: '10.4.0.6' })).status).toBe(401)
    expect((await call('POST', '/api/auth/login', { body: { username: u.username, password: 'newpass4567' }, ip: '10.4.0.2' })).status).toBe(200)
  })

  it('has no password-recovery endpoint any more', async () => {
    const u = await fresh()
    const r = await call('POST', '/api/auth/recover', { body: { username: u.username, recoveryCode: 'AAAA-BBBB-CCCC-DDDD', newPassword: 'recovered789' }, ip: '10.4.0.3' })
    expect(r.status).toBe(404)
  })
})

describe('user data', () => {
  it('rejects unauthorised access to every protected route', async () => {
    for (const [m, p] of [['GET', '/api/users/profile'], ['PUT', '/api/users/profile'], ['DELETE', '/api/users/account'], ['GET', '/api/progress'], ['POST', '/api/progress/sync'], ['GET', '/api/settings'], ['GET', '/api/bookmarks'], ['GET', '/api/practice/history'], ['GET', '/api/streaks']] as const) {
      expect((await call(m, p, { body: m === 'GET' ? undefined : {} })).status).toBe(401)
    }
  })

  it('reads and updates the profile', async () => {
    const u = await fresh()
    expect((await call('GET', '/api/users/profile', { token: u.accessToken })).json.profile.displayName).toBe(u.username)
    const r = await call('PUT', '/api/users/profile', { token: u.accessToken, body: { displayName: 'Jeevan', learningGoal: 'Get placed', email: 'Jeevan@Example.com', preferredTheme: 'light' } })
    expect(r.status).toBe(200)
    expect(r.json.profile).toMatchObject({ displayName: 'Jeevan', learningGoal: 'Get placed', preferredTheme: 'light' })
    expect(r.json.user.email).toBe('jeevan@example.com')
    const u2 = await fresh()
    expect((await call('PUT', '/api/users/profile', { token: u2.accessToken, body: { email: 'jeevan@example.com' } })).status).toBe(409)
    expect((await call('PUT', '/api/users/profile', { token: u.accessToken, body: { preferredTheme: 'purple' } })).status).toBe(400)
  })

  it('deletes the account and everything in it, only with the right password', async () => {
    const u = await fresh()
    await call('POST', '/api/progress/sync', { token: u.accessToken, body: { completed: { 'arrays-basics': T1 }, days: ['2026-12-01'] } })
    expect((await call('DELETE', '/api/users/account', { token: u.accessToken, body: { password: 'wrong-pass-1' } })).status).toBe(403)
    expect((await call('DELETE', '/api/users/account', { token: u.accessToken, body: { password: 'goodpass123' } })).status).toBe(200)
    const db = await getDb()
    expect((await db.query(`SELECT 1 FROM users WHERE id = $1`, [u.user.id])).length).toBe(0)
    expect((await db.query(`SELECT 1 FROM user_progress WHERE user_id = $1`, [u.user.id])).length).toBe(0)
    expect((await call('POST', '/api/auth/login', { body: { username: u.username, password: 'goodpass123' }, ip: '10.5.0.1' })).status).toBe(401)
  })
})

describe('learning progress', () => {
  it('saves and retrieves progress, never creating duplicate records', async () => {
    const u = await fresh()
    const body = { completed: { 'arrays-basics': T1 }, visited: { 'arrays-basics': T1, 'arrays-sorting': T2 }, days: ['2026-12-01', '2026-12-02'], categories: { 'arrays-basics': 'arrays' } }
    const a = await call('POST', '/api/progress/sync', { token: u.accessToken, body })
    expect(a.status).toBe(200)
    await call('POST', '/api/progress/sync', { token: u.accessToken, body }) // the same request again
    await call('POST', '/api/progress/sync', { token: u.accessToken, body })
    const rows = await (await getDb()).query(`SELECT 1 FROM user_progress WHERE user_id = $1`, [u.user.id])
    expect(rows.length).toBe(2)
    const list = await call('GET', '/api/progress', { token: u.accessToken })
    expect(list.json.items.find((i: J) => i.lessonId === 'arrays-basics')).toMatchObject({ status: 'completed', percentage: 100, categoryId: 'arrays' })
    expect(a.json.progress.completed['arrays-basics']).toBe(T1)
    expect(a.json.progress.days).toEqual(['2026-12-01', '2026-12-02'])
  })

  it('updates completion status, and the newest change wins in either direction', async () => {
    const u = await fresh()
    const sync = (b: unknown) => call('POST', '/api/progress/sync', { token: u.accessToken, body: b })
    await sync({ completed: { 'trees-bst': T2 } })
    // an older "un-complete" arriving late must not undo it
    let r = await sync({ removed: { 'trees-bst': T1 } })
    expect(r.json.progress.completed['trees-bst']).toBe(T2)
    // a newer one does
    r = await sync({ removed: { 'trees-bst': T3 } })
    expect(r.json.progress.completed['trees-bst']).toBeUndefined()
    expect(r.json.progress.removed['trees-bst']).toBe(T3)
    // and completing again later wins over that
    r = await sync({ completed: { 'trees-bst': '2026-12-04T10:00:00.000Z' } })
    expect(r.json.progress.completed['trees-bst']).toBe('2026-12-04T10:00:00.000Z')
  })

  it('synchronises between two devices in both directions (website and Android)', async () => {
    const web = await fresh()
    const login = await call('POST', '/api/auth/login', { body: { username: web.username, password: 'goodpass123' }, ip: '10.6.0.1' })
    const android = login.json as { accessToken: string }
    // the website completes 5 lessons
    const five = Object.fromEntries(['a1', 'a2', 'a3', 'a4', 'a5'].map((l, i) => [`arrays-${l}`, `2026-12-0${i + 1}T09:00:00.000Z`]))
    await call('POST', '/api/progress/sync', { token: web.accessToken, body: { completed: five, days: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'] } })
    // Android signs in with an empty local state and receives them
    const down = await call('POST', '/api/progress/sync', { token: android.accessToken, body: {} })
    expect(Object.keys(down.json.progress.completed).sort()).toEqual(Object.keys(five).sort())
    // Android completes one more, the website sees it
    await call('POST', '/api/progress/sync', { token: android.accessToken, body: { completed: { 'graphs-bfs': T3 }, bookmarks: { 'graphs-bfs': { at: T3 } }, settings: { theme: 'light', updatedAt: T3 } } })
    const up = await call('POST', '/api/progress/sync', { token: web.accessToken, body: {} })
    expect(up.json.progress.completed['graphs-bfs']).toBe(T3)
    expect(Object.keys(up.json.progress.completed).length).toBe(6)
    expect(up.json.progress.bookmarks['graphs-bfs'].removed).toBeUndefined()
    expect(up.json.progress.settings.theme).toBe('light')
  })

  it('merges changes made offline on two devices without losing either', async () => {
    const u = await fresh()
    const d2 = (await call('POST', '/api/auth/login', { body: { username: u.username, password: 'goodpass123' }, ip: '10.7.0.1' })).json
    // both go offline, each completes different lessons, then both reconnect
    const s1 = call('POST', '/api/progress/sync', { token: u.accessToken, body: { completed: { 'dp-one': T1 }, days: ['2026-12-01'] } })
    const s2 = call('POST', '/api/progress/sync', { token: d2.accessToken, body: { completed: { 'dp-two': T2 }, days: ['2026-12-02'] } })
    await Promise.all([s1, s2])
    const r = await call('POST', '/api/progress/sync', { token: u.accessToken, body: {} })
    expect(Object.keys(r.json.progress.completed).sort()).toEqual(['dp-one', 'dp-two'])
    expect(r.json.progress.days).toEqual(['2026-12-01', '2026-12-02'])
  })

  it('ignores a clock far in the future, validates input and computes streaks on the server', async () => {
    const u = await fresh()
    const future = '2099-01-01T00:00:00.000Z'
    const r = await call('POST', '/api/progress/sync', { token: u.accessToken, body: { completed: { 'sort-x': future } } })
    expect(new Date(r.json.progress.completed['sort-x']).getFullYear()).toBeLessThan(2030)
    expect((await call('POST', '/api/progress/sync', { token: u.accessToken, body: { completed: { 'Bad Id!': T1 } } })).status).toBe(400)
    const days = [0, 1, 2].map((i) => new Date(Date.now() - i * 86400000).toISOString().slice(0, 10))
    await call('POST', '/api/progress/sync', { token: u.accessToken, body: { days } })
    const st = await call('GET', '/api/streaks', { token: u.accessToken })
    expect(st.json.streak.current).toBe(3)
    expect(st.json.streak.longest).toBeGreaterThanOrEqual(3)
  })

  it('updates one lesson, reports a summary, and keeps users separate', async () => {
    const a = await fresh()
    const b = await fresh()
    const put = await call('PUT', '/api/progress/graphs-dfs', { token: a.accessToken, body: { completed: true, categoryId: 'graphs', at: T1 } })
    expect(put.json.completed).toBe(true)
    expect((await call('GET', '/api/progress/summary', { token: a.accessToken })).json.completedLessons).toBe(1)
    expect((await call('GET', '/api/progress/summary', { token: b.accessToken })).json.completedLessons).toBe(0)
    expect((await call('GET', '/api/progress', { token: b.accessToken })).json.items).toEqual([])
  })
})

describe('bookmarks, settings and practice', () => {
  it('adds, lists and removes bookmarks', async () => {
    const u = await fresh()
    await call('POST', '/api/bookmarks', { token: u.accessToken, body: { lessonId: 'trees-avl' } })
    await call('POST', '/api/bookmarks', { token: u.accessToken, body: { lessonId: 'trees-avl' } })
    expect((await call('GET', '/api/bookmarks', { token: u.accessToken })).json.bookmarks.length).toBe(1)
    await call('DELETE', '/api/bookmarks/trees-avl', { token: u.accessToken })
    expect((await call('GET', '/api/bookmarks', { token: u.accessToken })).json.bookmarks.length).toBe(0)
  })

  it('stores settings and ignores a stale update', async () => {
    const u = await fresh()
    await call('PUT', '/api/settings', { token: u.accessToken, body: { theme: 'light', playbackSpeed: 1.5, updatedAt: T2 } })
    await call('PUT', '/api/settings', { token: u.accessToken, body: { theme: 'dark', updatedAt: T1 } })
    const s = (await call('GET', '/api/settings', { token: u.accessToken })).json.settings
    expect(s.theme).toBe('light')
    expect(s.playbackSpeed).toBe(1.5)
  })

  it('records practice submissions once even when retried, with pagination', async () => {
    const u = await fresh()
    const sub = { problemId: 'two-sum', status: 'passed', attempts: 2, executionTime: 12, clientId: 'dev1-0001' }
    expect((await call('POST', '/api/practice/submissions', { token: u.accessToken, body: sub })).status).toBe(201)
    const dup = await call('POST', '/api/practice/submissions', { token: u.accessToken, body: sub })
    expect(dup.json.duplicate).toBe(true)
    for (let i = 0; i < 3; i++) await call('POST', '/api/practice/submissions', { token: u.accessToken, body: { ...sub, clientId: `c${i}` } })
    const page = await call('GET', '/api/practice/history?limit=2', { token: u.accessToken })
    expect(page.json.items.length).toBe(2)
    expect(page.json.hasMore).toBe(true)
  })
})

describe('platform', () => {
  it('answers CORS only for allowed origins, including the Android WebView', async () => {
    const ok = await call('GET', '/api/health', { origin: 'https://localhost' })
    expect(ok.headers.get('access-control-allow-origin')).toBe('https://localhost')
    const no = await call('GET', '/api/health', { origin: 'https://evil.example' })
    expect(no.headers.get('access-control-allow-origin')).toBeNull()
    const pre = await handle(new Request('https://api.test/api/auth/login', { method: 'OPTIONS', headers: { origin: 'capacitor://localhost' } }))
    expect(pre.status).toBe(204)
    expect(pre.headers.get('access-control-allow-origin')).toBe('capacitor://localhost')
  })

  it('has a health check, JSON 404s and no stack traces', async () => {
    expect((await call('GET', '/api/health')).json).toMatchObject({ ok: true, db: 'up' })
    const nf = await call('GET', '/api/nope')
    expect(nf.status).toBe(404)
    const bad = await handle(new Request('https://api.test/api/auth/login', { method: 'POST', body: '{not json' }))
    expect(bad.status).toBe(400)
    expect(await bad.text()).not.toMatch(/at .*\.ts|stack/i)
  })
})
