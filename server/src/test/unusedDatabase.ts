import type { Database } from '../db/types.ts'

// For tests of routes that never touch the database: if one ever does, the test
// fails loudly instead of quietly needing a real database.
export const unusedDatabase: Database = {
  query: () => Promise.reject(new Error('This test should not use the database')),
}
