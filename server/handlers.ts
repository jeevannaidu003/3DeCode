import { corsHeaders, errorResponse, HttpError, json, log } from './http.js'
import { route } from './router.js'

/** Wraps every request with CORS, structured logging and error handling that never leaks internals. */
export async function handle(req: Request): Promise<Response> {
  const started = Date.now()
  const cors = corsHeaders(req)
  let res: Response
  try {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    res = await route(req)
  } catch (e) {
    if (e instanceof HttpError) res = errorResponse(e)
    else {
      log({ level: 'error', msg: e instanceof Error ? e.message : String(e), path: new URL(req.url).pathname })
      res = json(500, { error: 'Server error. Please try again.', code: 'server_error' })
    }
  }
  for (const [k, v] of Object.entries(cors)) res.headers.set(k, v)
  res.headers.set('x-content-type-options', 'nosniff')
  if (process.env.LOG_REQUESTS !== '0') log({ level: 'info', method: req.method, path: new URL(req.url).pathname, status: res.status, ms: Date.now() - started })
  return res
}
