import { createServer } from 'node:http'
import { config } from './config.js'
import { getDb, resetDb } from './db.js'
import { handle } from './handlers.js'
import { log } from './http.js'

/** A plain Node server for hosts that run a process (Render, Railway, Fly.io, a VPS). Vercel uses api/[...path].ts instead. */
const server = createServer(async (req, res) => {
  try {
    const chunks: Buffer[] = []
    for await (const c of req) chunks.push(c as Buffer)
    const body = chunks.length ? Buffer.concat(chunks) : undefined
    const proto = (req.headers['x-forwarded-proto'] as string) ?? 'http'
    const r = await handle(new Request(`${proto}://${req.headers.host ?? 'localhost'}${req.url}`, { method: req.method, headers: req.headers as Record<string, string>, body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body }))
    res.writeHead(r.status, Object.fromEntries(r.headers))
    res.end(Buffer.from(await r.arrayBuffer()))
  } catch (e) {
    log({ level: 'error', msg: String(e) })
    res.writeHead(500, { 'content-type': 'application/json' }).end('{"error":"Server error."}')
  }
})

await getDb() // fail fast if the database is unreachable, and apply migrations before taking traffic
server.listen(config.port, () => log({ level: 'info', msg: `3DeCode API listening on :${config.port}` }))

const stop = (sig: string) => {
  log({ level: 'info', msg: `${sig} received, shutting down` })
  server.close(async () => {
    await resetDb()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 10_000).unref()
}
process.on('SIGTERM', () => stop('SIGTERM'))
process.on('SIGINT', () => stop('SIGINT'))
