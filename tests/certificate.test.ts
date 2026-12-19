import { spawnSync } from 'node:child_process'
import { writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.DB_MEMORY = '1'
process.env.LOG_REQUESTS = '0'
if (!process.env.TEST_DATABASE_URL) delete process.env.DATABASE_URL
else process.env.DATABASE_URL = process.env.TEST_DATABASE_URL

const { handle } = await import('../server/handlers')
const { getDb } = await import('../server/db')
const { MIGRATIONS } = await import('../server/migrations')
const { CATEGORIES, LESSON_IDS, TOTAL_LESSONS, CURRICULUM_VERSION, COURSE_TITLE } = await import('../server/curriculum')
const { snapshot } = await import('../tools/curriculumSnapshot')
const { LESSONS, CATEGORIES: APP_CATEGORIES } = await import('../src/curriculum')

type J = Record<string, any>
async function call(method: string, path: string, opts: { body?: unknown; token?: string; ip?: string } = {}) {
  const headers: Record<string, string> = { 'content-type': 'application/json', 'x-forwarded-for': opts.ip ?? '10.0.0.1' }
  if (opts.token) headers.authorization = `Bearer ${opts.token}`
  const r = await handle(new Request(`https://api.test${path}`, { method, headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) }))
  const buf = Buffer.from(await r.arrayBuffer())
  const isJson = (r.headers.get('content-type') ?? '').includes('json')
  return { status: r.status, json: (isJson && buf.length ? JSON.parse(buf.toString()) : {}) as J, bytes: buf, headers: r.headers }
}
let n = 0
const fresh = async () => {
  const username = `cert${++n}u`
  const r = await call('POST', '/api/auth/register', { body: { username, password: 'goodpass123' }, ip: `10.7.${n}.1` })
  return { username, token: r.json.accessToken as string, id: r.json.user.id as number }
}
const T = '2026-12-01T10:00:00.000Z'
const LATER = '2026-12-05T10:00:00.000Z'
const complete = (token: string, ids: string[], at = T) => call('POST', '/api/progress/sync', { token, body: { completed: Object.fromEntries(ids.map((i) => [i, at])) } })
const pdfText = (bytes: Buffer) => {
  const dir = mkdtempSync(join(tmpdir(), 'cert-'))
  const f = join(dir, 'c.pdf')
  writeFileSync(f, bytes)
  const r = spawnSync('pdftotext', [f, '-'], { encoding: 'utf8' })
  return r.error ? null : r.stdout
}
const haveText = spawnSync('pdftotext', ['-v']).error === undefined

beforeAll(async () => {
  await getDb()
})

describe('official curriculum on the server', () => {
  it('matches the app curriculum exactly (run `npm run curriculum:gen` if this fails)', () => {
    expect(CATEGORIES).toEqual(snapshot())
    expect(LESSON_IDS).toEqual(LESSONS.map((l) => l.id))
    expect(TOTAL_LESSONS).toBe(LESSONS.length)
    expect(CATEGORIES.length).toBe(APP_CATEGORIES.length)
    expect(new Set(LESSON_IDS).size).toBe(TOTAL_LESSONS)
    expect(LESSON_IDS.every((id) => /^[a-z0-9-]{1,100}$/.test(id))).toBe(true)
    expect(CURRICULUM_VERSION).toMatch(/^dsa-py-[0-9a-f]{8}$/)
  })
})

describe('migration 003', () => {
  it('is recorded, and safe to run twice', async () => {
    const db = await getDb()
    const m = MIGRATIONS.find((x) => x.id === '003_certificates')!
    expect((await db.query(`SELECT 1 FROM schema_migrations WHERE id = '003_certificates'`)).length).toBe(1)
    await db.query(m.sql)
    await db.query(m.sql)
    const cols = await db.query<{ column_name: string }>(`SELECT column_name FROM information_schema.columns WHERE table_name = 'certificates'`)
    for (const c of ['certificate_id', 'user_id', 'display_name', 'course_title', 'curriculum_version', 'completion_status', 'issued_at']) expect(cols.map((x) => x.column_name)).toContain(c)
  })
})

describe('learning statistics', () => {
  it('start at zero for a new user and use the real curriculum size', async () => {
    const u = await fresh()
    const s = (await call('GET', '/api/learning/stats', { token: u.token })).json
    expect(s.totalLessons).toBe(TOTAL_LESSONS)
    expect(s.completedLessons).toBe(0)
    expect(s.remainingLessons).toBe(TOTAL_LESSONS)
    expect(s.percentage).toBe(0)
    expect(s.status).toBe('not_started')
    expect(s.categories).toHaveLength(CATEGORIES.length)
    expect(s.completedCategories).toBe(0)
  })

  it('count only completed lessons of the curriculum; visits, bookmarks, partial progress and unknown ids do not count', async () => {
    const u = await fresh()
    const [a, b, c, d] = LESSON_IDS
    await call('POST', '/api/progress/sync', { token: u.token, body: { completed: { [a]: T, 'not-a-real-lesson': T }, visited: { [b]: T }, bookmarks: { [c]: { at: T } } } })
    await call('PUT', `/api/progress/${d}`, { token: u.token, body: { status: 'in_progress', completionPercentage: 60 } })
    const s = (await call('GET', '/api/learning/stats', { token: u.token })).json
    expect(s.completedLessons).toBe(1)
    expect(s.remainingLessons).toBe(TOTAL_LESSONS - 1)
    expect(s.percentage).toBe(Math.round((1 / TOTAL_LESSONS) * 1000) / 10)
    expect(s.status).toBe('in_progress')
  })

  it('report per-category completion and completed categories, and follow un-completing a lesson', async () => {
    const u = await fresh()
    const first = CATEGORIES[0]
    await complete(u.token, first.lessons)
    let s = (await call('GET', '/api/learning/stats', { token: u.token })).json
    const cat = s.categories.find((c: J) => c.id === first.id)
    expect(cat).toMatchObject({ total: first.lessons.length, completed: first.lessons.length, percentage: 100, complete: true })
    expect(s.completedCategories).toBe(1)
    await call('POST', '/api/progress/sync', { token: u.token, body: { removed: { [first.lessons[0]]: LATER } } })
    s = (await call('GET', '/api/learning/stats', { token: u.token })).json
    expect(s.completedCategories).toBe(0)
    expect(s.completedLessons).toBe(first.lessons.length - 1)
  })

  it('are consistent between two devices of the same account', async () => {
    const u = await fresh()
    await complete(u.token, LESSON_IDS.slice(0, 10))
    const login = await call('POST', '/api/auth/login', { body: { username: u.username, password: 'goodpass123' }, ip: '10.8.0.1' })
    const s = (await call('GET', '/api/learning/stats', { token: login.json.accessToken })).json
    expect(s.completedLessons).toBe(10)
  })
})

describe('certificate eligibility (enforced on the server)', () => {
  it('stays locked at total-1 lessons: status says not eligible, issuing is refused, no record and no PDF exist', async () => {
    const u = await fresh()
    await complete(u.token, LESSON_IDS.slice(0, TOTAL_LESSONS - 1))
    const st = (await call('GET', '/api/certificate', { token: u.token })).json
    expect(st.eligibility).toMatchObject({ eligible: false, completedLessons: TOTAL_LESSONS - 1, totalLessons: TOTAL_LESSONS, remainingLessons: 1 })
    expect(st.certificate).toBeNull()
    const r = await call('POST', '/api/certificate/issue', { token: u.token, body: { displayName: 'Test Student' } })
    expect(r.status).toBe(403)
    expect(r.json.code).toBe('not_eligible')
    expect((await call('GET', '/api/certificate/pdf', { token: u.token })).status).toBe(404)
    expect((await (await getDb()).query(`SELECT 1 FROM certificates WHERE user_id = $1`, [u.id])).length).toBe(0)
  })

  it('cannot be unlocked by what the client sends', async () => {
    const u = await fresh()
    const r = await call('POST', '/api/certificate/issue', { token: u.token, body: { displayName: 'Test Student', eligible: true, completedLessons: TOTAL_LESSONS, totalLessons: TOTAL_LESSONS, status: 'completed' } })
    expect(r.status).toBe(403)
    expect((await call('PUT', '/api/certificate/name', { token: u.token, body: { displayName: 'Test Student' } })).status).toBe(200) // saving a name does not issue anything
    expect((await (await getDb()).query(`SELECT 1 FROM certificates WHERE user_id = $1`, [u.id])).length).toBe(0)
  })

  it('unlocks at all lessons, issues once, and repeat or concurrent requests never create a second record', async () => {
    const u = await fresh()
    await complete(u.token, LESSON_IDS)
    const st = (await call('GET', '/api/certificate', { token: u.token })).json
    expect(st.eligibility).toMatchObject({ eligible: true, remainingLessons: 0, percentage: 100 })
    const first = await call('POST', '/api/certificate/issue', { token: u.token, body: { displayName: 'Asha Rao' } })
    expect(first.status).toBe(201)
    expect(first.json.certificate).toMatchObject({ displayName: 'Asha Rao', courseTitle: COURSE_TITLE, curriculumVersion: CURRICULUM_VERSION, completionStatus: 'completed', completedLessons: TOTAL_LESSONS, totalLessons: TOTAL_LESSONS })
    expect(first.json.certificate.certificateId).toMatch(/^3DC-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
    const again = await Promise.all([1, 2, 3, 4].map(() => call('POST', '/api/certificate/issue', { token: u.token, body: {} })))
    for (const r of again) expect(r.json.certificate.certificateId).toBe(first.json.certificate.certificateId)
    expect(again.every((r) => r.status === 200)).toBe(true)
    expect((await (await getDb()).query(`SELECT 1 FROM certificates WHERE user_id = $1`, [u.id])).length).toBe(1)
    const raced = await fresh()
    await complete(raced.token, LESSON_IDS)
    await call('PUT', '/api/certificate/name', { token: raced.token, body: { displayName: 'Racer One' } })
    const all = await Promise.all([1, 2, 3, 4, 5].map(() => call('POST', '/api/certificate/issue', { token: raced.token, body: {} })))
    expect(new Set(all.map((r) => r.json.certificate.certificateId)).size).toBe(1)
    expect((await (await getDb()).query(`SELECT 1 FROM certificates WHERE user_id = $1`, [raced.id])).length).toBe(1)
  })

  it('needs a printable name before issuing when the profile name cannot be printed', async () => {
    const u = await fresh() // profile name defaults to the username "cert<N>u", which has a digit
    await complete(u.token, LESSON_IDS)
    const r = await call('POST', '/api/certificate/issue', { token: u.token, body: {} })
    expect(r.status).toBe(400)
    expect(r.json.code).toBe('name_required')
    expect((await call('POST', '/api/certificate/issue', { token: u.token, body: { displayName: 'Valid Name' } })).status).toBe(201)
  })

  it('gives every certificate a unique id', async () => {
    const ids = new Set<string>()
    for (let i = 0; i < 4; i++) {
      const u = await fresh()
      await complete(u.token, LESSON_IDS)
      ids.add((await call('POST', '/api/certificate/issue', { token: u.token, body: { displayName: `Student Number${'x'.repeat(i)}` } })).json.certificate.certificateId)
    }
    expect(ids.size).toBe(4)
  })
})

describe('certificate display name', () => {
  it('is saved separately: it changes neither the username nor the profile name', async () => {
    const u = await fresh()
    await call('PUT', '/api/users/profile', { token: u.token, body: { displayName: 'Profile Name' } })
    expect((await call('PUT', '/api/certificate/name', { token: u.token, body: { displayName: '  Certificate   Name ' } })).json.displayName).toBe('Certificate Name')
    const p = (await call('GET', '/api/users/profile', { token: u.token })).json
    expect(p.user.username).toBe(u.username)
    expect(p.profile.displayName).toBe('Profile Name')
    const st = (await call('GET', '/api/certificate', { token: u.token })).json
    expect(st.displayName).toBe('Certificate Name')
    // and the other way round
    await call('PUT', '/api/users/profile', { token: u.token, body: { displayName: 'Changed Again' } })
    expect((await call('GET', '/api/certificate', { token: u.token })).json.displayName).toBe('Certificate Name')
    // only one profile row per user
    expect((await (await getDb()).query(`SELECT 1 FROM user_profiles WHERE user_id = $1`, [u.id])).length).toBe(1)
  })

  it('suggests the profile name when it is printable', async () => {
    const u = await fresh()
    await call('PUT', '/api/users/profile', { token: u.token, body: { displayName: 'Meera Nair' } })
    const st = (await call('GET', '/api/certificate', { token: u.token })).json
    expect(st.displayName).toBeNull()
    expect(st.suggestedName).toBe('Meera Nair')
  })

  it('rejects names the certificate cannot print or that are too short or long', async () => {
    const u = await fresh()
    for (const bad of ['A', '', '   ', '日本語の名前', '<script>alert(1)</script>', '1234', 'x'.repeat(61), 'Name\u0000Zero', '_underscore']) {
      expect((await call('PUT', '/api/certificate/name', { token: u.token, body: { displayName: bad } })).status, JSON.stringify(bad)).toBe(400)
    }
    for (const good of ["Mary-Jane O'Neil", 'José Núñez', 'Dr. A. P. J. Kalam', 'O\u2019Brien Smith']) {
      expect((await call('PUT', '/api/certificate/name', { token: u.token, body: { displayName: good } })).status, good).toBe(200)
    }
  })
})

describe('certificate PDF', () => {
  it('is a landscape A4 PDF that prints the saved name, the course title and the certificate id', async () => {
    const u = await fresh()
    await complete(u.token, LESSON_IDS)
    const c = (await call('POST', '/api/certificate/issue', { token: u.token, body: { displayName: 'Ananya Reddy' } })).json.certificate
    const r = await call('GET', '/api/certificate/pdf', { token: u.token })
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('application/pdf')
    expect(r.headers.get('content-disposition')).toContain(c.certificateId)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(r.bytes.subarray(0, 5).toString()).toBe('%PDF-')
    const { PDFDocument } = await import('pdf-lib')
    const doc = await PDFDocument.load(r.bytes)
    expect(doc.getPageCount()).toBe(1)
    const { width, height } = doc.getPage(0).getSize()
    expect(width).toBeGreaterThan(height)
    expect(Math.round(width)).toBe(842)
    expect(Math.round(height)).toBe(595)
    expect(doc.getTitle()).toContain('Ananya Reddy')
    if (haveText) {
      const t = pdfText(r.bytes)!
      expect(t).toContain('CERTIFICATE OF COMPLETION')
      expect(t).toContain('Ananya Reddy')
      expect(t).toContain(COURSE_TITLE)
      expect(t).toContain(c.certificateId)
      expect(t).toContain('3DeCode Learning Platform'.toUpperCase())
      expect(t).toContain(`All ${TOTAL_LESSONS} lessons completed`)
    }
  })

  it('uses the updated name when the name is changed later, with the same id and issue date', async () => {
    const u = await fresh()
    await complete(u.token, LESSON_IDS)
    const c1 = (await call('POST', '/api/certificate/issue', { token: u.token, body: { displayName: 'First Name' } })).json.certificate
    await call('PUT', '/api/certificate/name', { token: u.token, body: { displayName: 'Second Name' } })
    const c2 = (await call('GET', '/api/certificate', { token: u.token })).json.certificate
    expect(c2.displayName).toBe('Second Name')
    expect(c2.certificateId).toBe(c1.certificateId)
    expect(c2.issuedAt).toBe(c1.issuedAt)
    if (haveText) {
      const t = pdfText((await call('GET', '/api/certificate/pdf', { token: u.token })).bytes)!
      expect(t).toContain('Second Name')
      expect(t).not.toContain('First Name')
    }
  })
})

describe('certificate policy and authorization', () => {
  it('requires sign-in on every certificate and statistics route', async () => {
    for (const [m, p] of [['GET', '/api/learning/stats'], ['GET', '/api/certificate'], ['PUT', '/api/certificate/name'], ['POST', '/api/certificate/issue'], ['GET', '/api/certificate/pdf']] as const) {
      expect((await call(m, p, { body: m === 'GET' ? undefined : {} })).status, `${m} ${p}`).toBe(401)
    }
    expect((await call('GET', '/api/certificate', { token: 'garbage.token' })).status).toBe(401)
  })

  it("never shows or serves another user's certificate", async () => {
    const a = await fresh()
    const b = await fresh()
    await complete(a.token, LESSON_IDS)
    const ca = (await call('POST', '/api/certificate/issue', { token: a.token, body: { displayName: 'Owner Person' } })).json.certificate
    expect((await call('GET', `/api/certificate/pdf?id=${ca.certificateId}`, { token: b.token })).status).toBe(404)
    expect((await call('GET', '/api/certificate', { token: b.token })).json.certificate).toBeNull()
    expect((await call('GET', '/api/certificate/pdf', { token: b.token })).status).toBe(404)
    expect((await call('GET', '/api/certificate/pdf?id=not-an-id', { token: a.token })).status).toBe(400)
    expect((await call('GET', `/api/certificate/pdf?id=${ca.certificateId}`, { token: a.token })).status).toBe(200)
    // b's name edits never touch a's certificate
    await call('PUT', '/api/certificate/name', { token: b.token, body: { displayName: 'Other Person' } })
    expect((await call('GET', '/api/certificate', { token: a.token })).json.certificate.displayName).toBe('Owner Person')
  })

  it('keeps an issued certificate when progress is later lost or reset, and never issues a second one', async () => {
    const u = await fresh()
    await complete(u.token, LESSON_IDS)
    const c1 = (await call('POST', '/api/certificate/issue', { token: u.token, body: { displayName: 'Keeper Person' } })).json.certificate
    await call('POST', '/api/progress/sync', { token: u.token, body: { removed: Object.fromEntries(LESSON_IDS.slice(0, 50).map((i) => [i, LATER])) } })
    const st = (await call('GET', '/api/certificate', { token: u.token })).json
    expect(st.eligibility.eligible).toBe(false)
    expect(st.certificate.certificateId).toBe(c1.certificateId)
    expect((await call('GET', '/api/certificate/pdf', { token: u.token })).status).toBe(200)
    const again = await call('POST', '/api/certificate/issue', { token: u.token, body: {} })
    expect(again.status).toBe(200)
    expect(again.json.created).toBe(false)
    expect(again.json.certificate.certificateId).toBe(c1.certificateId)
    expect((await (await getDb()).query(`SELECT 1 FROM certificates WHERE user_id = $1`, [u.id])).length).toBe(1)
  })

  it('is removed together with the account (cascade), and with nothing else', async () => {
    const u = await fresh()
    const other = await fresh()
    await complete(u.token, LESSON_IDS)
    await complete(other.token, LESSON_IDS)
    await call('POST', '/api/certificate/issue', { token: u.token, body: { displayName: 'Gone Person' } })
    await call('POST', '/api/certificate/issue', { token: other.token, body: { displayName: 'Stays Person' } })
    expect((await call('DELETE', '/api/users/account', { token: u.token, body: { password: 'goodpass123' } })).status).toBe(200)
    const db = await getDb()
    expect((await db.query(`SELECT 1 FROM certificates WHERE user_id = $1`, [u.id])).length).toBe(0)
    expect((await db.query(`SELECT 1 FROM certificates WHERE user_id = $1`, [other.id])).length).toBe(1)
  })

  it('treats a changed curriculum as a new version: the old certificate stays, a new one is earned separately', async () => {
    const u = await fresh()
    await complete(u.token, LESSON_IDS)
    const c1 = (await call('POST', '/api/certificate/issue', { token: u.token, body: { displayName: 'Veteran Person' } })).json.certificate
    const db = await getDb()
    await db.query(`UPDATE certificates SET curriculum_version = 'dsa-py-00000000' WHERE user_id = $1`, [u.id]) // pretend it was issued under an earlier curriculum
    const st = (await call('GET', '/api/certificate', { token: u.token })).json
    expect(st.certificate).toBeNull()
    expect(st.earlier.map((e: J) => e.certificateId)).toEqual([c1.certificateId])
    expect((await call('GET', `/api/certificate/pdf?id=${c1.certificateId}`, { token: u.token })).status).toBe(200)
    const c2 = await call('POST', '/api/certificate/issue', { token: u.token, body: {} })
    expect(c2.status).toBe(201)
    expect(c2.json.certificate.certificateId).not.toBe(c1.certificateId)
  })
})
