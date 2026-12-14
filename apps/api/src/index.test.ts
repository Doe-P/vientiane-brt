import { describe, expect, test } from 'bun:test'
import { Elysia, t } from 'elysia'
import { loadConfig } from './config'
import { createApp } from './index'
import { errorHandler, NotFoundError } from './lib/errors'

const cfg = loadConfig({
  DATABASE_URL: 'postgres://brt:brt@localhost:5432/brt',
  CORS_ORIGIN: 'http://localhost:5173',
})

function request(
  app: { handle(request: Request): Response | Promise<Response> },
  path: string,
  init?: RequestInit,
) {
  return app.handle(new Request(`http://localhost${path}`, init))
}

/** A stripped-down app for routes that only exist in tests. */
function testApp() {
  return new Elysia()
    .use(errorHandler)
    .get('/throws', () => {
      throw new Error('database password is hunter2')
    })
    .get('/not-found', () => {
      throw new NotFoundError('Stop not found')
    })
    .get('/validate', ({ query }) => query, { query: t.Object({ n: t.Numeric() }) })
}

describe('GET /api/v1/health', () => {
  test('answers 200 { ok: true }', async () => {
    const response = await request(createApp(cfg), '/api/v1/health')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
  })
})

describe('unknown route', () => {
  test('answers 404 in the ADR-0003 body', async () => {
    const response = await request(createApp(cfg), '/api/v1/nope')

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Not found' },
    })
  })
})

describe('validation failure', () => {
  test('answers 400 without the TypeBox details', async () => {
    const response = await request(testApp(), '/validate?n=abc')

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: { code: 'VALIDATION_FAILED', message: 'Invalid request' },
    })
  })
})

describe('known error', () => {
  test('keeps its status, code and custom message', async () => {
    const response = await request(testApp(), '/not-found')

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Stop not found' },
    })
  })
})

describe('unexpected error', () => {
  test('answers 500 INTERNAL without a stack or the original message', async () => {
    const response = await request(testApp(), '/throws')
    const body = await response.text()

    expect(response.status).toBe(500)
    expect(JSON.parse(body)).toEqual({
      error: { code: 'INTERNAL', message: 'Internal error' },
    })
    expect(body).not.toContain('hunter2')
    expect(body.toLowerCase()).not.toContain('stack')
  })
})

describe('CORS', () => {
  test('answers a preflight from CORS_ORIGIN with allow-origin', async () => {
    const response = await request(createApp(cfg), '/api/v1/health', {
      method: 'OPTIONS',
      headers: {
        origin: 'http://localhost:5173',
        'access-control-request-method': 'GET',
      },
    })

    expect(response.status).toBeLessThan(400)
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:5173')
  })
})
