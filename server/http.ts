import { z } from 'zod'
import { originAllowed } from './config.js'

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string, public headers: Record<string, string> = {}) {
    super(message)
  }
}

export const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } })

export function errorResponse(e: HttpError) {
  return json(e.status, { error: e.message, code: e.code }, e.headers)
}

/** Parses and validates a JSON body. Anything unexpected is a 400 with a readable message. */
export async function body<T extends z.ZodTypeAny>(req: Request, schema: T): Promise<z.infer<T>> {
  let raw: unknown
  const text = await req.text()
  if (text.length > 400_000) throw new HttpError(413, 'too_large', 'Request body is too large.')
  try {
    raw = JSON.parse(text)
  } catch {
    throw new HttpError(400, 'bad_json', 'Send a JSON body.')
  }
  const r = schema.safeParse(raw)
  if (!r.success) throw new HttpError(400, 'invalid', r.error.issues[0]?.message ? `${r.error.issues[0].path.join('.') || 'request'}: ${r.error.issues[0].message}` : 'Invalid request.')
  return r.data
}

export function query<T extends z.ZodTypeAny>(url: URL, schema: T): z.infer<T> {
  const r = schema.safeParse(Object.fromEntries(url.searchParams))
  if (!r.success) throw new HttpError(400, 'invalid', r.error.issues[0]?.message ?? 'Invalid query.')
  return r.data
}

/** Explicit allow-list, never "*". Requests without an Origin header (same-origin, curl, servers) get no CORS headers. */
export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin')
  if (!origin || !originAllowed(origin)) return {}
  return {
    'access-control-allow-origin': origin,
    vary: 'Origin',
    'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'access-control-allow-headers': 'authorization,content-type,idempotency-key',
    'access-control-max-age': '86400',
  }
}

export const log = (fields: Record<string, unknown>) => console.log(JSON.stringify({ t: new Date().toISOString(), ...fields }))
