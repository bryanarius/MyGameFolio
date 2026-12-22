import type { RequestHandler } from 'express'
import type { Database } from '../db/types.ts'
import { AppError } from '../errors.ts'
import { findSessionUser, SESSION_COOKIE } from './sessions.ts'
import { toUser } from './user.ts'

// For routes that need an account: stores the logged-in user on req.user, or
// answers 401. It's added route by route, not to the whole app: looking up the
// session is a database query, and the health check (which Render calls every
// few seconds) or a game search shouldn't wake the database for nothing.
export function requireUser(db: Database): RequestHandler {
  return async (req, _res, next) => {
    const row = await findSessionUser(db, req.cookies[SESSION_COOKIE])
    if (!row) throw new AppError(401, 'Sign in to do that')
    req.user = toUser(row)
    next()
  }
}

// Requests that change something. GET and HEAD only read, so a forged one can't do harm.
const CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

// Blocks CSRF: another website making a visitor's browser send a changing
// request to our API, with the visitor's session cookie attached.
//
// Browsers add a Sec-Fetch-Site header to every request saying where it came
// from, and pages can't fake it. Our own pages send "same-origin"; "none" means
// the person did it directly (typed the address, used a bookmark). Anything else
// came from another site.
//
// A request without the header isn't from a modern browser (curl, tests, a future
// mobile app), so it can't be riding on a visitor's cookies, and it's let through.
// Very old browsers without the header still get SameSite=Lax cookies.
export const rejectCrossSite: RequestHandler = (req, _res, next) => {
  const site = req.get('Sec-Fetch-Site')
  if (CHANGING_METHODS.has(req.method) && site && site !== 'same-origin' && site !== 'none') {
    throw new AppError(403, 'Request blocked: it came from another website')
  }
  next()
}
