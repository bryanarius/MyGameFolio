import type { User } from '../auth/user.ts'

// Adds `user` to Express's Request type, so routes behind requireUser can read
// req.user. This is "declaration merging": TypeScript combines this with
// Express's own definition of Request. It only affects types; nothing runs.
declare global {
  namespace Express {
    interface Request {
      /** Set by requireUser. */
      user?: User
    }
  }
}
