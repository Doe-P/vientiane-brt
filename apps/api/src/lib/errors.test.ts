import { describe, expect, spyOn, test } from 'bun:test'
import { loadConfig } from '../config'
import { createApp } from '../index'
import {
  AppError,
  NotFoundError,
  RateLimitedError,
  UnauthorizedError,
  ValidationError,
  errorBody,
} from './errors'

const cfg = loadConfig({
  DATABASE_URL: 'postgres://brt:brt@localhost:5432/brt',
  CORS_ORIGIN: 'http://localhost:5173',
})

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

describe('validation logging', () => {
  test('does not log lat or lon from a rejected nearby query', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const response = await createApp(cfg).handle(
        new Request('http://localhost/api/v1/stops/nearby?lat=999&lon=102.6'),
      )

      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({
        error: { code: 'VALIDATION_FAILED', message: 'Invalid request' },
      })
      expect(warn.mock.calls).toEqual([['validation failed', 'GET', '/api/v1/stops/nearby']])
      for (const call of warn.mock.calls) {
        for (const arg of call) {
          const text = typeof arg === 'string' ? arg : JSON.stringify(arg)
          expect(text).not.toContain('999')
          expect(text).not.toContain('102.6')
        }
      }
    } finally {
      warn.mockRestore()
    }
  })
})
