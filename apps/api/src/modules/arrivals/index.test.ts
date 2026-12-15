import { describe, expect, test } from 'bun:test'
import { loadConfig } from '../../config'
import { createApp } from '../../index'
import { LiveState, type LiveVehicle } from '../../live/state'
import {
  NetworkStore,
  type NetworkRows,
  type SegmentTimeRow,
  type StopRow,
} from '../network/service'

const cfg = loadConfig({
  DATABASE_URL: 'postgres://brt:brt@localhost:5432/brt',
  CORS_ORIGIN: 'http://localhost:5173',
})

/** Wednesday 2026-12-16 10:00 in Vientiane (UTC+7). */
const now = new Date('2026-12-16T03:00:00.000Z')

function request(
  app: { handle(request: Request): Response | Promise<Response> },
  path: string,
  init?: RequestInit,
) {
  return app.handle(new Request(`http://localhost${path}`, init))
}

const shape = {
  type: 'LineString' as const,
  coordinates: [
    [102.6, 18],
    [102.6, 18.02],
  ] as [number, number][],
}

const stops: StopRow[] = [
  { id: 's1', name_lo: 'ໜຶ່ງ', name_en: 'One', lat: 18.02, lon: 102.6 },
  { id: 's2', name_lo: 'ສອງ', name_en: 'Two', lat: 18.01, lon: 102.6 },
  { id: 's3', name_lo: 'ສາມ', name_en: 'Three', lat: 18, lon: 102.6 },
  { id: 'a', name_lo: 'ກ', name_en: 'A', lat: 18.03, lon: 102.6 },
]

function allBands(): SegmentTimeRow[] {
  const segmentTimes: SegmentTimeRow[] = []
  for (const day_type of ['weekday', 'weekend'] as const) {
    for (let hour_band = 0; hour_band < 24; hour_band += 1) {
      segmentTimes.push(
        { pattern_id: 'p0', from_seq: 1, hour_band, day_type, median_s: 120, p90_s: 180 },
        { pattern_id: 'p0', from_seq: 2, hour_band, day_type, median_s: 80, p90_s: 120 },
      )
    }
  }
  return segmentTimes
}

function fixture(): NetworkRows {
  return {
    routes: [{ id: 'r1', short_name: '1', name_lo: 'ສາຍ 1', name_en: 'Line 1', color: '1e88e5' }],
    patterns: [
      {
        id: 'p0',
        route_id: 'r1',
        direction: 0,
        headsign_lo: 'ຕະຫຼາດເຊົ້າ',
        headsign_en: 'Talat Sao',
        shape,
        length_m: 2500,
      },
    ],
    stops,
    patternStops: [
      { pattern_id: 'p0', seq: 1, stop_id: 's1', dist_m: 0 },
      { pattern_id: 'p0', seq: 2, stop_id: 's2', dist_m: 1000 },
      { pattern_id: 'p0', seq: 3, stop_id: 's3', dist_m: 2000 },
    ],
    headways: [{ pattern_id: 'p0', start_time: '06:00', end_time: '22:00', headway_s: 600 }],
    segmentTimes: allBands(),
  }
}

async function appWith(vehicles: readonly LiveVehicle[] = []) {
  const store = new NetworkStore(90)
  await store.reload(() => Promise.resolve(fixture()))
  const live = new LiveState()
  if (vehicles.length > 0) live.setVehicles('p0', vehicles)
  const app = createApp(cfg, { network: store, live, now: () => now })
  return { app, live }
}

function scheduleArrival(etaMin: number, etaMax: number, etaS: number, headway: number) {
  return {
    source: 'schedule' as const,
    eta_s: etaS,
    eta_min_s: etaMin,
    eta_max_s: etaMax,
    headway_s: headway,
    vehicle_id: null,
    data_age_s: null,
  }
}

const slots = [
  scheduleArrival(0, 600, 300, 600),
  scheduleArrival(600, 1200, 900, 600),
  scheduleArrival(1200, 1800, 1500, 600),
]

describe('GET /api/v1/stops/:id/arrivals', () => {
  test('returns the body with the schedule slots and a no-store cache', async () => {
    const { app } = await appWith()
    const response = await request(app, '/api/v1/stops/s1/arrivals')

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({
      stop_id: 's1',
      updated_at: '2026-12-16T10:00:00+07:00',
      in_service: true,
      service_starts_at: null,
      directions: [
        {
          pattern_id: 'p0',
          route_id: 'r1',
          direction: 0,
          headsign_lo: 'ຕະຫຼາດເຊົ້າ',
          headsign_en: 'Talat Sao',
          arrivals: slots,
        },
      ],
    })
  })

  test('a stop with no pattern has an empty directions list', async () => {
    const { app } = await appWith()
    const response = await request(app, '/api/v1/stops/a/arrivals')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      stop_id: 'a',
      updated_at: '2026-12-16T10:00:00+07:00',
      in_service: false,
      service_starts_at: null,
      directions: [],
    })
  })

  test('an unknown stop is 404 NOT_FOUND', async () => {
    const { app } = await appWith()
    const response = await request(app, '/api/v1/stops/nope/arrivals')

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Stop not found' },
    })
  })
})

describe('GET /api/v1/patterns/:id/arrivals', () => {
  test('returns next for every stop in seq order with a no-store cache', async () => {
    const { app } = await appWith()
    const response = await request(app, '/api/v1/patterns/p0/arrivals')

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({
      pattern_id: 'p0',
      updated_at: '2026-12-16T10:00:00+07:00',
      in_service: true,
      stops: [
        { stop_id: 's1', seq: 1, next: slots[0] },
        { stop_id: 's2', seq: 2, next: slots[0] },
        { stop_id: 's3', seq: 3, next: slots[0] },
      ],
    })
  })

  test('a known id is computed on first read', async () => {
    const { app, live } = await appWith()
    expect(live.computedAt).toBeNull()

    const response = await request(app, '/api/v1/patterns/p0/arrivals')

    expect(response.status).toBe(200)
    const body = (await response.json()) as { updated_at: string }
    expect(body.updated_at).toBe('2026-12-16T10:00:00+07:00')
    expect(live.computedAt?.getTime()).toBe(now.getTime())
  })

  test('an unknown pattern is 404 NOT_FOUND', async () => {
    const { app } = await appWith()
    const response = await request(app, '/api/v1/patterns/nope/arrivals')

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Pattern not found' },
    })
  })
})

describe('GET /api/v1/patterns/:id/vehicles', () => {
  test('returns an empty vehicle list with a no-store cache', async () => {
    const { app } = await appWith()
    const response = await request(app, '/api/v1/patterns/p0/vehicles')

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({
      pattern_id: 'p0',
      updated_at: '2026-12-16T10:00:00+07:00',
      vehicles: [],
    })
  })

  test('returns a live vehicle with its next stops', async () => {
    const { app } = await appWith([{ id: 'v1', source: 'live', dist_m: 500, updated_at: now }])
    const response = await request(app, '/api/v1/patterns/p0/vehicles')

    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      vehicles: {
        id: string
        source: string
        dist_m: number
        lat: number
        lon: number
        next_stop_seq: number | null
        data_age_s: number
        next_stops: unknown[]
      }[]
    }
    const vehicle = body.vehicles[0]
    if (vehicle === undefined) throw new Error('missing vehicle')
    expect(vehicle).toMatchObject({
      id: 'v1',
      source: 'live',
      dist_m: 500,
      next_stop_seq: 2,
      data_age_s: 0,
      next_stops: [
        { stop_id: 's2', seq: 2, eta_min_s: 60, eta_max_s: 90 },
        { stop_id: 's3', seq: 3, eta_min_s: 140, eta_max_s: 210 },
      ],
    })
    expect(Number.isFinite(vehicle.lat)).toBe(true)
    expect(Number.isFinite(vehicle.lon)).toBe(true)
  })

  test('an unknown pattern is 404 NOT_FOUND', async () => {
    const { app } = await appWith()
    const response = await request(app, '/api/v1/patterns/nope/vehicles')

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Pattern not found' },
    })
  })
})

describe('validation and an empty app', () => {
  const tooLong = 'x'.repeat(65)

  test('a 65-character stop id is 400 VALIDATION_FAILED', async () => {
    const { app } = await appWith()
    const response = await request(app, `/api/v1/stops/${tooLong}/arrivals`)

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: { code: 'VALIDATION_FAILED', message: 'Invalid request' },
    })
  })

  for (const path of ['/arrivals', '/vehicles']) {
    test(`a 65-character pattern id on ${path} is 400 VALIDATION_FAILED`, async () => {
      const { app } = await appWith()
      const response = await request(app, `/api/v1/patterns/${tooLong}${path}`)

      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({
        error: { code: 'VALIDATION_FAILED', message: 'Invalid request' },
      })
    })
  }

  test('createApp(cfg) builds with an empty network and state', async () => {
    const app = createApp(cfg)
    const health = await request(app, '/api/v1/health')
    const arrivals = await request(app, '/api/v1/stops/x/arrivals')

    expect(health.status).toBe(200)
    expect(await health.json()).toEqual({ ok: true })
    expect(arrivals.status).toBe(404)
  })
})
