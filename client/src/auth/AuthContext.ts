import { createContext, useContext } from 'react'
import type { User } from '../api/auth'

export interface AuthState {
  /** The logged-in account, or null. */
  user: User | null
  /** True until the first "who's logged in?" answer arrives. */
  checking: boolean
  setUser: (user: User | null) => void
}

// Context lets any component read the logged-in user without passing it down
// through every component in between. Outside an AuthProvider (as in tests that
// don't need accounts) everyone is simply logged out.
export const AuthContext = createContext<AuthState>({
  user: null,
  checking: false,
  setUser: () => {},
})

export function useAuth(): AuthState {
  return useContext(AuthContext)
}
