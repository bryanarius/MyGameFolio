// What the API sends back about an account. Never the password hash.
export interface User {
  id: string
  displayName: string
  email: string
}

// The same fields as they come out of the users table.
export interface UserRow {
  id: string
  display_name: string
  email: string
}

export function toUser(row: UserRow): User {
  return { id: row.id, displayName: row.display_name, email: row.email }
}
