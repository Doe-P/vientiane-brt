import { describe, expect, test } from 'bun:test'
import { loadConfig } from '../../config'
import { createApp } from '../../index'
import { AlertsService, type AlertRow, type AlertsSource } from './service'

const cfg = loadConfig({
  DATABASE_URL: 'postgres://brt:brt@localhost:5432/brt',
  CORS_ORIGIN: 'http://localhost:5173',
})

const now = new Date('2026-12-11T02:00:00.000Z')

function request(
  app: { handle(request: Request): Response | Promise<Response> },
  path: string,
  init?: RequestInit,
) {
  return app.handle(new Request(`http://localhost${path}`, init))
}

function row(
  overrides: Partial<AlertRow> &
    Pick<AlertRow, 'id' | 'route_id' | 'starts_at' | 'ends_at' | 'title_en'>,
): AlertRow {
  return {
    title_lo: 'ຫົວຂໍ້',
    body_lo: 'ເນື້ອ',
    body_en: 'Body',
    created_at: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

const line1 = row({
  id: 1,
  route_id: 'L1',
  title_lo: 'ສາຍ 1',
  title_en: 'Line 1',
  body_lo: 'ເນື້ອ 1',
  body_en: 'Body 1',
  starts_at: new Date('2026-12-10T23:00:00.000Z'),
  ends_at: new Date('2026-12-11T11:00:00.000Z'),
})

const allRoutes = row({
  id: 2,
  route_id: null,
  title_lo: 'ທຸກສາຍ',
  title_en: 'All routes',
  body_lo: 'ເນື້ອ ທຸກ',
  body_en: 'All body',
  starts_at: new Date('2026-12-10T23:00:00.000Z'),
  ends_at: null,
})

const line2 = row({
  id: 3,
  route_id: 'L2',
  title_lo: 'ສາຍ 2',
  title_en: 'Line 2',
  body_lo: 'ເນື້ອ 2',
  body_en: 'Body 2',
  starts_at: new Date('2026-12-10T23:00:00.000Z'),
  ends_at: new Date('2026-12-11T12:00:00.000Z'),
})

const ended = row({
  id: 4,
  route_id: 'L1',
  title_en: 'Ended',
  starts_at: new Date('2026-12-10T00:00:00.000Z'),
  ends_at: now,
})

const future = row({
  id: 5,
  route_id: 'L1',
  title_en: 'Future',
  starts_at: new Date('2026-12-11T03:00:00.000Z'),
  ends_at: new Date('2026-12-11T12:00:00.000Z'),
})

const catalog = [line1, allRoutes, line2, ended, future]

function sourceOf(rows: AlertRow[]): AlertsSource {
  return { notEnded: () => Promise.resolve(rows) }
}

function alertsApp(source: AlertsSource, clock: () => Date = () => now) {
  return createApp(cfg, { alerts: new AlertsService(source, clock) })
}

const line1Dto = {
  id: '1',
  route_id: 'L1',
  title_lo: 'ສາຍ 1',
  title_en: 'Line 1',
  body_lo: 'ເນື້ອ 1',
  body_en: 'Body 1',
  starts_at: '2026-12-11T06:00:00+07:00',
  ends_at: '2026-12-11T18:00:00+07:00',
}

const allRoutesDto = {
  id: '2',
  route_id: null,
  title_lo: 'ທຸກສາຍ',
  title_en: 'All routes',
  body_lo: 'ເນື້ອ ທຸກ',
  body_en: 'All body',
  starts_at: '2026-12-11T06:00:00+07:00',
  ends_at: null,
}

const line2Dto = {
  id: '3',
  route_id: 'L2',
  title_lo: 'ສາຍ 2',
  title_en: 'Line 2',
  body_lo: 'ເນື້ອ 2',
  body_en: 'Body 2',
  starts_at: '2026-12-11T06:00:00+07:00',
  ends_at: '2026-12-11T19:00:00+07:00',
}

describe('GET /api/v1/alerts', () => {
  test('returns the route alert and all-route alerts, excluding ended and future', async () => {
    const response = await request(alertsApp(sourceOf(catalog)), '/api/v1/alerts?route_id=L1')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ alerts: [line1Dto, allRoutesDto] })
  })

  test('returns every active alert when route_id is omitted', async () => {
    const response = await request(alertsApp(sourceOf(catalog)), '/api/v1/alerts')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ alerts: [line1Dto, allRoutesDto, line2Dto] })
  })

  test('sets Cache-Control public, max-age=60', async () => {
    const response = await request(alertsApp(sourceOf([line1])), '/api/v1/alerts?route_id=L1')

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('public, max-age=60')
  })

  test('a source error is 500 INTERNAL, hides the source text, and is not cached', async () => {
    let calls = 0
    const source: AlertsSource = {
      notEnded() {
        calls += 1
        if (calls === 1) return Promise.reject(new Error('database password is hunter2'))
        return Promise.resolve([line1])
      },
    }
    const app = alertsApp(source)
    const failed = await request(app, '/api/v1/alerts')
    const failedBody = await failed.text()

    expect(failed.status).toBe(500)
    expect(JSON.parse(failedBody)).toEqual({
      error: { code: 'INTERNAL', message: 'Internal error' },
    })
    expect(failedBody).not.toContain('hunter2')

    const recovered = await request(app, '/api/v1/alerts?route_id=L1')

    expect(recovered.status).toBe(200)
    expect(await recovered.json()).toEqual({ alerts: [line1Dto] })
    expect(calls).toBe(2)
  })

  test('a 65-character route_id is 400 VALIDATION_FAILED', async () => {
    const response = await request(
      alertsApp(sourceOf([line1])),
      `/api/v1/alerts?route_id=${'x'.repeat(65)}`,
    )
    const body = await response.text()

    expect(response.status).toBe(400)
    expect(JSON.parse(body)).toEqual({
      error: { code: 'VALIDATION_FAILED', message: 'Invalid request' },
    })
    expect(body).not.toContain('x'.repeat(65))
  })

  test('createApp(cfg) builds without connecting', async () => {
    const response = await request(createApp(cfg), '/api/v1/health')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
  })
})
