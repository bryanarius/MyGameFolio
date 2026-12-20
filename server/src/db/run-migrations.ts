// Run with: npm run migrate
import pg from 'pg'
import { requireEnv } from '../env.ts'
import { migrate } from './migrate.ts'

const client = new pg.Client({ connectionString: requireEnv('DATABASE_URL') })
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
