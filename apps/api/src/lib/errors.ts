import { Elysia } from 'elysia'

/** Base class for every error that the API returns to a client (ADR-0003). */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = new.target.name
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Not found') {
    super(404, 'NOT_FOUND', message)
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Invalid request') {
    super(400, 'VALIDATION_FAILED', message)
  }
}

export class RateLimitedError extends AppError {
  constructor(message = 'Too many requests') {
    super(429, 'RATE_LIMITED', message)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthenticated') {
    super(401, 'UNAUTHENTICATED', message)
  }
}

/** The one error body shape in the API (ADR-0003). */
export function errorBody(code: string, message: string) {
  return { error: { code, message } }
}

/**
 * Global error handler. Registered once in `index.ts`.
 *
 * Known errors keep their status and code; anything else is logged with its
 * stack and answered with a generic 500 that never exposes internals.
 */
export const errorHandler = new Elysia({ name: 'error-handler' }).onError(
  { as: 'global' },
  ({ code, error, set, request }) => {
    if (error instanceof AppError) {
      set.status = error.status
      return errorBody(error.code, error.message)
    }

    if (code === 'VALIDATION') {
      const pathname = new URL(request.url).pathname
      console.warn('validation failed', request.method, pathname)
      set.status = 400
      return errorBody('VALIDATION_FAILED', 'Invalid request')
    }

    if (code === 'NOT_FOUND') {
      set.status = 404
      return errorBody('NOT_FOUND', 'Not found')
    }

    console.error(error)
    set.status = 500
    return errorBody('INTERNAL', 'Internal error')
  },
)
