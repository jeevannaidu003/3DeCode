import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build` makes the website (dist/ with hashed assets, works on any static host).
// `npm run build:single` makes one self-contained dist/index.html.
const single = process.env.SINGLE === '1'

/** In `npm run dev`, serves /api/* with the same code as the Vercel functions (embedded database in .data/ unless DATABASE_URL is set). */
function devApi(): Plugin {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()
        const { handle } = (await server.ssrLoadModule('/server/handlers.ts')) as typeof import('./server/handlers')
        const chunks: Buffer[] = []
        for await (const c of req) chunks.push(c as Buffer)
        const body = Buffer.concat(chunks)
        const headers = new Headers()
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
        const r = await handle(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers, body: body.length && req.method !== 'GET' ? body : undefined }))
        res.statusCode = r.status
        r.headers.forEach((v, k) => res.setHeader(k, v))
        res.end(Buffer.from(await r.arrayBuffer()))
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), devApi(), ...(single ? [viteSingleFile()] : [])],
  build: { chunkSizeWarningLimit: 4000 },
  test: { environment: 'node' },
})
