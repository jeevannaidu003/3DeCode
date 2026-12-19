import { getDb } from './db.js'
import { HttpError, json } from './http.js'
import * as auth from './routes/auth.js'
import * as user from './routes/user.js'
import * as progress from './routes/progress.js'
import * as learning from './routes/learning.js'
import * as certificate from './routes/certificate.js'
import type { Db } from './db.js'

type Handler = (db: Db, req: Request, ...params: string[]) => Promise<Response>

/** The one table of API routes. Vercel, the standalone Node server, the dev server and the tests all use it. */
const ROUTES: [method: string, pattern: string, handler: Handler][] = [
  ['POST', '/api/auth/register', auth.register],
  ['POST', '/api/auth/login', auth.login],
  ['POST', '/api/auth/logout', auth.logout],
  ['POST', '/api/auth/refresh', auth.refresh],
  ['POST', '/api/auth/password', auth.changePassword],
  ['GET', '/api/auth/me', auth.me],
  ['GET', '/api/auth/username-available', auth.usernameAvailable],
  ['GET', '/api/users/profile', user.getProfile],
  ['PUT', '/api/users/profile', user.updateProfile],
  ['DELETE', '/api/users/account', user.deleteAccount],
  ['GET', '/api/progress', progress.listProgress],
  ['POST', '/api/progress/sync', progress.sync],
  ['GET', '/api/progress/summary', progress.summary],
  ['PUT', '/api/progress/:id', progress.putLesson],
  ['GET', '/api/streaks', progress.streaks],
  ['GET', '/api/learning/stats', learning.stats],
  ['GET', '/api/certificate', certificate.status],
  ['PUT', '/api/certificate/name', certificate.updateName],
  ['POST', '/api/certificate/issue', certificate.issue],
  ['GET', '/api/certificate/pdf', certificate.pdf],
  ['GET', '/api/bookmarks', user.listBookmarks],
  ['POST', '/api/bookmarks', user.addBookmark],
  ['DELETE', '/api/bookmarks/:id', user.removeBookmark],
  ['GET', '/api/settings', user.getSettings],
  ['PUT', '/api/settings', user.putSettings],
  ['GET', '/api/practice/history', user.listSubmissions],
  ['POST', '/api/practice/submissions', user.addSubmission],
]

function match(pattern: string, path: string): string[] | null {
  const a = pattern.split('/')
  const b = path.split('/')
  if (a.length !== b.length) return null
  const params: string[] = []
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params.push(decodeURIComponent(b[i]))
    else if (a[i] !== b[i]) return null
  }
  return params
}

export async function route(req: Request): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '') || '/'
  if (path === '/api/health') {
    try {
      const db = await getDb()
      await db.query('SELECT 1')
      return json(200, { ok: true, db: 'up', time: new Date().toISOString() })
    } catch {
      return json(503, { ok: false, db: 'down' })
    }
  }
  let known = false
  for (const [method, pattern, handler] of ROUTES) {
    const params = match(pattern, path)
    if (!params) continue
    known = true
    if (method !== req.method) continue
    return handler(await getDb(), req, ...params)
  }
  throw known ? new HttpError(405, 'method_not_allowed', 'Method not allowed.') : new HttpError(404, 'not_found', 'Not found.')
}
