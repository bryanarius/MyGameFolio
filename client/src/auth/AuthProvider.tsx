import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchCurrentUser, type User } from '../api/auth'
import { AuthContext } from './AuthContext'

// Holds the logged-in user for the whole app. The session cookie is HttpOnly,
// so React can't read it: it asks the server once, when the app loads.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    // Ignores an answer that arrives after this component is gone, which
    // StrictMode's extra mount-unmount-mount in development makes happen.
    let ignore = false
    fetchCurrentUser()
      .then((current) => {
        if (!ignore) setUser(current)
      })
      // If the server can't be reached, carry on as logged out.
      .catch(() => {})
      .finally(() => {
        if (!ignore) setChecking(false)
      })
    return () => {
      ignore = true
    }
  }, [])

  // A new object only when something changed, so components using the
  // context don't re-render on every render of this one.
  const value = useMemo(() => ({ user, checking, setUser }), [user, checking])

  return <AuthContext value={value}>{children}</AuthContext>
}
