// Run with: npm run migrate (development) or npm run migrate:main (the live database)
import pg from 'pg'
import { requireEnv } from '../env.ts'
import { migrate } from './migrate.ts'

const connectionString = requireEnv('DATABASE_URL')

// Says which database this is about to change (without the password), so a
// mix-up between the development and main branches is easy to spot.
const { hostname, pathname } = new URL(connectionString)
console.log(`Migrating ${hostname}${pathname}`)

const client = new pg.Client({ connectionString })
await client.connect()
try {
  const ran = await migrate({
    query: (sql, params) => client.query(sql, params),
    exec: (sql) => client.query(sql),
  })
  console.log(ran.length > 0 ? `Ran: ${ran.join(', ')}` : 'The database is already up to date.')
} finally {
  await client.end()
}
