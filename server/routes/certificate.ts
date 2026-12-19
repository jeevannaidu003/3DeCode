import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import type { Db } from '../db.js'
import { body, HttpError, json, query } from '../http.js'
import { authenticate, rateLimit } from '../security.js'
import { renderCertificate } from '../certificatePdf.js'
import { COURSE_TITLE, CURRICULUM_VERSION, TOTAL_LESSONS } from '../curriculum.js'
import { computeStats } from './learning.js'

/*
 * Certificate policy (see SECURITY.md):
 *  - Issued only by this server, and only after it re-reads the stored progress and finds every lesson of the
 *    current curriculum completed. Nothing the browser sends can unlock it.
 *  - One certificate per user per curriculum version (UNIQUE in the database). Asking again returns the same one.
 *  - An issued certificate is permanent: losing or resetting progress later neither revokes it nor issues another.
 *    Only deleting the account removes it.
 *  - The display name can be changed at any time and applies to the PDF. The ID and the issue date never change.
 *  - If the curriculum changes (a new version), earlier certificates stay downloadable and a new one is earned for the new version.
 */

/** Latin letters (with accents), spaces, dots, apostrophes and hyphens: what the PDF's built-in fonts can print. */
const L = 'A-Za-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u00FF'
const NAME_RE = new RegExp(`^[${L}][${L} .'\\u2019-]*$`)
export const certificateName = z
  .string()
  .transform((s) => s.replace(/\s+/g, ' ').trim())
  .refine((s) => s.length >= 2 && s.length <= 60, 'must be 2 to 60 characters')
  .refine((s) => NAME_RE.test(s) && (s.match(new RegExp(`[${L}]`, 'g'))?.length ?? 0) >= 2, 'can use Latin letters, spaces, dots, apostrophes and hyphens only (the certificate font cannot print other characters)')

const ID_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
function newCertificateId() {
  const b = randomBytes(12)
  const c = Array.from(b, (x) => ID_ALPHABET[x % ID_ALPHABET.length])
  return `3DC-${c.slice(0, 4).join('')}-${c.slice(4, 8).join('')}-${c.slice(8, 12).join('')}`
}

interface Row {
  certificate_id: string
  display_name: string
  course_title: string
  curriculum_version: string
  completed_lessons: number
  total_lessons: number
  issued_at: string
}
const SELECT = `SELECT certificate_id, display_name, course_title, curriculum_version, completed_lessons, total_lessons, issued_at FROM certificates`
const view = (r: Row) => ({ certificateId: r.certificate_id, displayName: r.display_name, courseTitle: r.course_title, curriculumVersion: r.curriculum_version, completedLessons: r.completed_lessons, totalLessons: r.total_lessons, completionStatus: 'completed', issuedAt: new Date(r.issued_at).toISOString() })

async function savedName(db: Db, userId: number) {
  const r = await db.query<{ certificate_display_name: string | null; display_name: string | null; username: string }>(
    `SELECT p.certificate_display_name, p.display_name, u.username FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id WHERE u.id = $1`,
    [userId],
  )
  const x = r[0]
  return { saved: x?.certificate_display_name ?? null, profileName: x?.display_name ?? null, username: x?.username ?? '' }
}

/** The name to suggest: the saved certificate name, else the profile name if it is printable, else nothing. */
const suggest = (n: { saved: string | null; profileName: string | null }) => n.saved ?? (n.profileName && certificateName.safeParse(n.profileName).success ? certificateName.parse(n.profileName) : null)

async function setName(db: Db, userId: number, name: string) {
  await db.query(
    `INSERT INTO user_profiles (user_id, certificate_display_name) VALUES ($1, $2) ON CONFLICT (user_id) DO UPDATE SET certificate_display_name = EXCLUDED.certificate_display_name, updated_at = now()`,
    [userId, name],
  )
  // an already-issued certificate follows the saved name; its ID and issue date stay as they are
  await db.query(`UPDATE certificates SET display_name = $1, updated_at = now() WHERE user_id = $2`, [name, userId])
}

/** Eligibility, name and the issued certificate(s). Read-only; safe to call as often as the page needs. */
export async function status(db: Db, req: Request) {
  const a = await authenticate(db, req)
  const s = await computeStats(db, a.userId)
  const n = await savedName(db, a.userId)
  const all = await db.query<Row>(`${SELECT} WHERE user_id = $1 ORDER BY issued_at DESC`, [a.userId])
  const current = all.find((r) => r.curriculum_version === CURRICULUM_VERSION) ?? null
  return json(200, {
    curriculumVersion: CURRICULUM_VERSION,
    courseTitle: COURSE_TITLE,
    eligibility: { eligible: s.completedLessons === TOTAL_LESSONS && TOTAL_LESSONS > 0, completedLessons: s.completedLessons, totalLessons: s.totalLessons, remainingLessons: s.remainingLessons, percentage: s.percentage },
    displayName: n.saved,
    suggestedName: suggest(n),
    certificate: current ? view(current) : null,
    earlier: all.filter((r) => r.curriculum_version !== CURRICULUM_VERSION).map(view),
  })
}

export async function updateName(db: Db, req: Request) {
  const a = await authenticate(db, req)
  await rateLimit(db, `cert:name:${a.userId}`, 30, 900)
  const b = await body(req, z.object({ displayName: certificateName }))
  await setName(db, a.userId, b.displayName)
  return json(200, { displayName: b.displayName })
}

/** Issues the certificate after the server has independently re-checked completion. Safe to repeat: it returns the existing one. */
export async function issue(db: Db, req: Request) {
  const a = await authenticate(db, req)
  await rateLimit(db, `cert:issue:${a.userId}`, 20, 900)
  const b = await body(req, z.object({ displayName: certificateName.optional() }).default({}))

  const existing = (await db.query<Row>(`${SELECT} WHERE user_id = $1 AND curriculum_version = $2`, [a.userId, CURRICULUM_VERSION]))[0]
  if (existing) {
    if (b.displayName && b.displayName !== existing.display_name) {
      await setName(db, a.userId, b.displayName)
      existing.display_name = b.displayName
    }
    return json(200, { created: false, certificate: view(existing) })
  }

  const s = await computeStats(db, a.userId) // re-read from the database now, not from anything the client said
  if (!(TOTAL_LESSONS > 0 && s.completedLessons === TOTAL_LESSONS)) {
    throw new HttpError(403, 'not_eligible', `Complete all ${TOTAL_LESSONS} lessons to unlock your certificate. You have completed ${s.completedLessons}.`)
  }
  if (b.displayName) await setName(db, a.userId, b.displayName)
  const n = await savedName(db, a.userId)
  const name = suggest(n)
  if (!name) throw new HttpError(400, 'name_required', 'Enter the name to print on your certificate.')

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const rows = await db.query<Row>(
        `INSERT INTO certificates (certificate_id, user_id, display_name, course_title, curriculum_version, completed_lessons, total_lessons)
         VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (user_id, curriculum_version) DO NOTHING
         RETURNING certificate_id, display_name, course_title, curriculum_version, completed_lessons, total_lessons, issued_at`,
        [newCertificateId(), a.userId, name, COURSE_TITLE, CURRICULUM_VERSION, s.completedLessons, TOTAL_LESSONS],
      )
      if (rows[0]) return json(201, { created: true, certificate: view(rows[0]) })
      // two requests raced: the other one won, so hand back its certificate
      const won = (await db.query<Row>(`${SELECT} WHERE user_id = $1 AND curriculum_version = $2`, [a.userId, CURRICULUM_VERSION]))[0]
      if (won) return json(200, { created: false, certificate: view(won) })
    } catch (e) {
      if (attempt === 4) throw e // a certificate id collision is astronomically unlikely; retry with a new id
    }
  }
  throw new HttpError(500, 'server_error', 'Could not issue the certificate. Please try again.')
}

/** The PDF of the user's own certificate (the current one, or an earlier one by id). Never another user's. */
export async function pdf(db: Db, req: Request) {
  const a = await authenticate(db, req)
  await rateLimit(db, `cert:pdf:${a.userId}`, 40, 900)
  const q = query(new URL(req.url), z.object({ id: z.string().regex(/^3DC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/).optional() }))
  const r = q.id
    ? (await db.query<Row>(`${SELECT} WHERE user_id = $1 AND certificate_id = $2`, [a.userId, q.id]))[0]
    : (await db.query<Row>(`${SELECT} WHERE user_id = $1 AND curriculum_version = $2`, [a.userId, CURRICULUM_VERSION]))[0]
  if (!r) throw new HttpError(404, 'not_found', 'No certificate has been issued yet.') // also the answer for someone else's id
  const bytes = await renderCertificate({ certificateId: r.certificate_id, displayName: r.display_name, courseTitle: r.course_title, issuedAt: new Date(r.issued_at), completedLessons: r.completed_lessons, totalLessons: r.total_lessons })
  return new Response(Buffer.from(bytes), {
    status: 200,
    headers: { 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="3DeCode-Certificate-${r.certificate_id}.pdf"`, 'cache-control': 'no-store' },
  })
}
