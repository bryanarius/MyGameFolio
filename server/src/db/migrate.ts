import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

const MIGRATIONS_DIR = path.join(import.meta.dirname, '../../migrations')

// Just the parts of a database connection this needs, so tests can use an
// in-memory PostgreSQL instead of the real one.
export interface MigrationConnection {
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }>
  /** Runs a whole file of SQL statements. */
  exec(sql: string): Promise<unknown>
}

// Runs every migration that hasn't run on this database yet, in file name order,
// and returns their names.
export async function migrate(db: MigrationConnection, directory = MIGRATIONS_DIR): Promise<string[]> {
  const files = (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort()

  // One transaction for everything: if any file fails, the database is left as it was.
  await db.exec('BEGIN')
  try {
    // If two copies run at once, the second waits here until the first is done.
    await db.query("SELECT pg_advisory_xact_lock(hashtext('mygamefolio_migrations'))")
    await db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name   text PRIMARY KEY,
        run_at timestamptz NOT NULL DEFAULT now()
      )
    `)
    const { rows } = await db.query('SELECT name FROM schema_migrations')
    const alreadyRun = new Set((rows as { name: string }[]).map((row) => row.name))
    const pending = files.filter((file) => !alreadyRun.has(file))

    for (const file of pending) {
      await db.exec(await readFile(path.join(directory, file), 'utf8'))
      await db.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file])
    }

    await db.exec('COMMIT')
    return pending
  } catch (error) {
    await db.exec('ROLLBACK')
    throw error
  }
}
