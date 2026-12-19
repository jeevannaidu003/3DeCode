import { config } from './config.js'
import { MIGRATIONS } from './migrations.js'

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>
  /** Run several statements as one all-or-nothing unit. */
  tx<T>(fn: (q: Db['query']) => Promise<T>): Promise<T>
  close(): Promise<void>
}

const lastRows = (r: { rows: unknown[] }[]) => r[r.length - 1]?.rows ?? []

let cached: Promise<Db> | null = null

/**
 * DATABASE_URL set: PostgreSQL (Neon, Supabase, Render, Vercel Postgres, any). Not set: an embedded PostgreSQL (PGlite) in
 * .data/ for local development, or in memory when DB_MEMORY=1. Pending migrations are applied before the first query.
 */
export function getDb(): Promise<Db> {
  cached ??= open().catch((e) => {
    cached = null
    throw e
  })
  return cached
}

/** For tests: forget the connection so the next call opens a fresh database. */
export async function resetDb() {
  const c = cached
  cached = null
  if (c) await (await c).close().catch(() => undefined)
}

export async function migrate(db: Db): Promise<string[]> {
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`)
  const done = new Set((await db.query<{ id: string }>(`SELECT id FROM schema_migrations`)).map((r) => r.id))
  const applied: string[] = []
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue
    await db.tx(async (q) => {
      await q(m.sql)
      await q(`INSERT INTO schema_migrations (id) VALUES ($1)`, [m.id])
    })
    applied.push(m.id)
  }
  return applied
}

async function open(): Promise<Db> {
  let db: Db
  if (config.databaseUrl) {
    const pg = await import('pg')
    const local = /localhost|127\.0\.0\.1/.test(config.databaseUrl)
    const pool = new pg.default.Pool({ connectionString: config.databaseUrl, max: Number(process.env.DB_POOL_MAX ?? 5), ssl: local ? undefined : { rejectUnauthorized: false } })
    db = {
      query: async (sql, params) => (await pool.query(sql, params as unknown[])).rows,
      tx: async (fn) => {
        const c = await pool.connect()
        try {
          await c.query('BEGIN')
          const r = await fn(async (sql, params) => (await c.query(sql, params as unknown[])).rows as never)
          await c.query('COMMIT')
          return r
        } catch (e) {
          await c.query('ROLLBACK').catch(() => undefined)
          throw e
        } finally {
          c.release()
        }
      },
      close: () => pool.end(),
    }
    // one instance migrates at a time when several serverless functions start together
    const c = await pool.connect()
    try {
      await c.query('SELECT pg_advisory_lock(727274)')
      await migrate({ query: async (s, p) => (await c.query(s, p as unknown[])).rows as never, tx: async (fn) => { try { await c.query('BEGIN'); const r = await fn(async (s, p) => (await c.query(s, p as unknown[])).rows as never); await c.query('COMMIT'); return r } catch (e) { await c.query('ROLLBACK'); throw e } }, close: async () => undefined })
    } finally {
      await c.query('SELECT pg_advisory_unlock(727274)').catch(() => undefined)
      c.release()
    }
  } else {
    const name = '@electric-sql/pglite'
    const { PGlite } = (await import(/* @vite-ignore */ name)) as typeof import('@electric-sql/pglite')
    const lite = process.env.DB_MEMORY === '1' ? new PGlite() : new PGlite('.data/pglite')
    db = {
      query: async (sql, params) => (params ? (await lite.query(sql, params as unknown[])).rows : lastRows(await lite.exec(sql))) as never,
      tx: (fn) => lite.transaction(async (t) => fn(async (sql, params) => (params ? (await t.query(sql, params as unknown[])).rows : lastRows(await t.exec(sql))) as never)),
      close: () => lite.close(),
    }
    await migrate(db)
  }
  return db
}
