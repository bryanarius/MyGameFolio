import type { ErrorRequestHandler, RequestHandler } from 'express'

// An error whose message is safe to show to visitors. `cause` keeps the
// original error for the server log.
export class AppError extends Error {
  readonly status: number

  constructor(status: number, message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'AppError'
    this.status = status
  }
}

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Not found' })
}

// Turns any error into a status and a message that's safe to send.
function toResponse(err: unknown): { status: number; message: string } {
  if (err instanceof AppError) return { status: err.status, message: err.message }

  // Express's own errors for bad requests (like invalid JSON) carry a 4xx status.
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const { status } = err
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return { status, message: 'Invalid request' }
    }
  }

  return { status: 500, message: 'Something went wrong' }
}

// Express recognizes an error handler by its four parameters, so `next` has to
// be there. It's also needed when a response has already started: the JSON error
// can't be sent anymore, so Express closes the connection instead.
export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err)
    return
  }

  const { status, message } = toResponse(err)
  // The details go to the server log only. They could expose how the server works.
  if (status >= 500) console.error(err)
  res.status(status).json({ error: message })
}
