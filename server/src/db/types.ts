// Just the part of a database connection the routes need. The real server passes
// a pg Pool; tests pass an in-memory PostgreSQL (PGlite).
export interface Database {
  query<Row>(sql: string, params?: unknown[]): Promise<{ rows: Row[] }>
}

// PostgreSQL's error code for breaking a UNIQUE rule.
const UNIQUE_VIOLATION = '23505'

// True when `error` came from breaking the named unique constraint or index.
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === UNIQUE_VIOLATION &&
    'constraint' in error &&
    error.constraint === constraint
  )
}
