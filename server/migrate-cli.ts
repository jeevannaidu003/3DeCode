import { getDb, resetDb } from './db'

// getDb() applies pending migrations when it opens the database, so opening it is the migration.
const db = await getDb()
const rows = await db.query<{ id: string; applied_at: string }>('SELECT id, applied_at FROM schema_migrations ORDER BY id')
console.log('Migrations applied:\n' + rows.map((r) => `  ${r.id}`).join('\n'))
await resetDb()
