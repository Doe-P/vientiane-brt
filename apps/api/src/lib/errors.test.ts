import { describe, expect, test } from 'bun:test'
import {
  AppError,
  NotFoundError,
  RateLimitedError,
  UnauthorizedError,
  ValidationError,
  errorBody,
} from './errors'

describe('AppError subclasses', () => {
  const cases = [
    { name: 'NotFoundError', create: () => new NotFoundError(), status: 404, code: 'NOT_FOUND' },
    {
      name: 'ValidationError',
      create: () => new ValidationError(),
      status: 400,
      code: 'VALIDATION_FAILED',
    },
    {
      name: 'RateLimitedError',
      create: () => new RateLimitedError(),
      status: 429,
      code: 'RATE_LIMITED',
    },
    {
      name: 'UnauthorizedError',
      create: () => new UnauthorizedError(),
      status: 401,
      code: 'UNAUTHENTICATED',
    },
  ] as const

  for (const { name, create, status, code } of cases) {
    test(`${name} maps to ${status} ${code}`, () => {
      const error = create()

      expect(error).toBeInstanceOf(AppError)
      expect(error).toBeInstanceOf(Error)
      expect(error.status).toBe(status)
      expect(error.code).toBe(code)
      expect(error.name).toBe(name)
      expect(error.message.length).toBeGreaterThan(0)
    })
  }

  test('keeps a custom message', () => {
    expect(new NotFoundError('Stop not found').message).toBe('Stop not found')
  })
})

describe('errorBody', () => {
  test('wraps the code and message', () => {
    expect(errorBody('NOT_FOUND', 'Not found')).toEqual({
      error: { code: 'NOT_FOUND', message: 'Not found' },
    })
  })
})
