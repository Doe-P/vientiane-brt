import { beforeAll, describe, expect, test } from 'bun:test'
import {
  type DayType,
  dayType,
  haversineM,
  hourBand,
} from '../../../../../packages/shared/src/index'
import { loadConfig } from '../../config'
import { createApp } from '../../index'
import { NetworkStore, type NetworkRows, type SegmentTimeRow, type StopRow } from './service'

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

const shape = {
  type: 'LineString' as const,
  coordinates: [
    [102.6, 18],
    [102.6, 18.02],
  ],
}

const stops: StopRow[] = [
  { id: 's1', name_lo: 'ໜຶ່ງ', name_en: 'One', lat: 18.05, lon: 102.6 },
  { id: 's2', name_lo: 'ສອງ', name_en: 'Two', lat: 18.04, lon: 102.6 },
  { id: 's3', name_lo: 'ສາມ', name_en: 'Three', lat: 18.03, lon: 102.6 },
  { id: 's4', name_lo: 'ສີ່', name_en: 'Four', lat: 18.02, lon: 102.6 },
  { id: 's5', name_lo: 'ຫ້າ', name_en: 'Five', lat: 18.01, lon: 102.6 },
  { id: 's6', name_lo: 'ຫົກ', name_en: 'Six', lat: 18, lon: 102.6 },
]

function allBands(): SegmentTimeRow[] {
  const segmentTimes: SegmentTimeRow[] = []
  for (const day_type of ['weekday', 'weekend'] as const) {
    for (let hour_band = 0; hour_band < 24; hour_band += 1) {
      segmentTimes.push(
        { pattern_id: 'L1-0', from_seq: 1, hour_band, day_type, median_s: 120 },
        { pattern_id: 'L1-0', from_seq: 2, hour_band, day_type, median_s: 80 },
      )
    }
  }
  return segmentTimes
}

function fixtureRows(): NetworkRows {
  return {
    routes: [
      {
        id: 'L1',
        short_name: '1',
        name_lo: 'ສາຍ 1',
        name_en: 'Line 1',
        color: '1e88e5',
      },
    ],
    patterns: [
      {
        id: 'L1-0',
        route_id: 'L1',
        direction: 0,
        headsign_lo: 'ຕະຫຼາດເຊົ້າ',
        headsign_en: 'Talat Sao',
        shape,
        length_m: 2500,
      },
    ],
    stops,
    patternStops: [
      { pattern_id: 'L1-0', seq: 1, stop_id: 's6', dist_m: 0 },
      { pattern_id: 'L1-0', seq: 2, stop_id: 's5', dist_m: 1000 },
      { pattern_id: 'L1-0', seq: 3, stop_id: 's4', dist_m: 2000.4 },
    ],
    headways: [{ pattern_id: 'L1-0', start_time: '06:00', end_time: '22:00', headway_s: 360 }],
    segmentTimes: allBands(),
  }
}

const stopById = new Map(stops.map((stop) => [stop.id, stop]))

function place(id: string) {
  const stop = stopById.get(id)
  if (stop === undefined) throw new Error(`missing fixture stop ${id}`)
  return {
    id: stop.id,
    name_lo: stop.name_lo,
    name_en: stop.name_en,
    lat: stop.lat,
    lon: stop.lon,
  }
}

function listStop(id: string) {
  const patterns =
    id === 's6'
      ? [{ pattern_id: 'L1-0', seq: 1 }]
      : id === 's5'
        ? [{ pattern_id: 'L1-0', seq: 2 }]
        : id === 's4'
          ? [{ pattern_id: 'L1-0', seq: 3 }]
          : []
  return { ...place(id), patterns }
}

describe('network routes', () => {
  let app: ReturnType<typeof createApp>

  beforeAll(async () => {
    const store = new NetworkStore(90)
    await store.reload(() => Promise.resolve(fixtureRows()))
    app = createApp(cfg, { network: store })
  })

  test('GET /routes returns the routes and a public cache', async () => {
    const response = await request(app, '/api/v1/routes')

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('public, max-age=3600')
    expect(await response.json()).toEqual({
      routes: [
        {
          id: 'L1',
          short_name: '1',
          name_lo: 'ສາຍ 1',
          name_en: 'Line 1',
          color: '#1E88E5',
          patterns: [
            {
              id: 'L1-0',
              direction: 0,
              headsign_lo: 'ຕະຫຼາດເຊົ້າ',
              headsign_en: 'Talat Sao',
            },
          ],
        },
      ],
    })
  })

  test('GET /patterns/:id returns shape, typical times, headways and service', async () => {
    const before = new Date()
    const response = await request(app, '/api/v1/patterns/L1-0')
    const after = new Date()

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('public, max-age=3600')

    const body: unknown = await response.json()
    expect(body).toMatchObject({
      id: 'L1-0',
      route_id: 'L1',
      direction: 0,
      headsign_lo: 'ຕະຫຼາດເຊົ້າ',
      headsign_en: 'Talat Sao',
      length_m: 2500,
      shape,
      stops: [
        { ...place('s6'), seq: 1, dist_m: 0, typical_s: 0 },
        { ...place('s5'), seq: 2, dist_m: 1000, typical_s: 120 },
        { ...place('s4'), seq: 3, dist_m: 2000, typical_s: 200 },
      ],
      service: { first: '06:00', last: '22:00' },
      headways: [{ start_time: '06:00', end_time: '22:00', headway_s: 360 }],
    })

    const typical = (body as { typical_at: { hour_band: number; day_type: DayType } }).typical_at
    expect([hourBand(before), hourBand(after)]).toContain(typical.hour_band)
    expect([dayType(before), dayType(after)]).toContain(typical.day_type)
  })

  test('GET /stops returns every stop and a public cache', async () => {
    const response = await request(app, '/api/v1/stops')

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('public, max-age=3600')
    expect(await response.json()).toEqual({
      stops: ['s1', 's2', 's3', 's4', 's5', 's6'].map((id) => listStop(id)),
    })
  })

  test('GET /stops/:id returns pattern headsigns for a served stop', async () => {
    const response = await request(app, '/api/v1/stops/s6')

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('public, max-age=3600')
    expect(await response.json()).toEqual({
      ...listStop('s6'),
      patterns: [
        {
          pattern_id: 'L1-0',
          seq: 1,
          direction: 0,
          route_id: 'L1',
          headsign_lo: 'ຕະຫຼາດເຊົ້າ',
          headsign_en: 'Talat Sao',
        },
      ],
    })
  })

  test('GET /stops/:id returns an empty pattern list for an unserved stop', async () => {
    const response = await request(app, '/api/v1/stops/s1')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(listStop('s1'))
  })

  test('GET /stops/nearby returns the default 5 nearest stops and does not cache', async () => {
    const response = await request(app, '/api/v1/stops/nearby?lat=18&lon=102.6')

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')

    const body = (await response.json()) as {
      stops: { id: string; distance_m: number; lat: number; lon: number }[]
    }
    expect(body.stops.map((stop) => stop.id)).toEqual(['s6', 's5', 's4', 's3', 's2'])
    for (const stop of body.stops) {
      expect(stop.distance_m).toBe(Math.round(haversineM([102.6, 18], [stop.lon, stop.lat])))
    }
  })

  test('an unknown pattern id is 404 NOT_FOUND', async () => {
    const response = await request(app, '/api/v1/patterns/missing')

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Pattern not found' },
    })
  })

  test('an unknown stop id is 404 NOT_FOUND', async () => {
    const response = await request(app, '/api/v1/stops/missing')

    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Stop not found' },
    })
  })

  test('a 65-character pattern id is 400 VALIDATION_FAILED', async () => {
    const response = await request(app, `/api/v1/patterns/${'a'.repeat(65)}`)

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: { code: 'VALIDATION_FAILED', message: 'Invalid request' },
    })
  })

  test('a 65-character stop id is 400 VALIDATION_FAILED', async () => {
    const response = await request(app, `/api/v1/stops/${'b'.repeat(65)}`)

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: { code: 'VALIDATION_FAILED', message: 'Invalid request' },
    })
  })

  const invalidNearby = [
    ['a missing lat', '/api/v1/stops/nearby?lon=102.6'],
    ['lat=91', '/api/v1/stops/nearby?lat=91&lon=102.6'],
    ['lon=abc', '/api/v1/stops/nearby?lat=18&lon=abc'],
    ['limit=0', '/api/v1/stops/nearby?lat=18&lon=102.6&limit=0'],
    ['limit=11', '/api/v1/stops/nearby?lat=18&lon=102.6&limit=11'],
  ] as const

  for (const [name, path] of invalidNearby) {
    test(`${name} is 400 VALIDATION_FAILED`, async () => {
      const response = await request(app, path)

      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({
        error: { code: 'VALIDATION_FAILED', message: 'Invalid request' },
      })
    })
  }
})

describe('createApp without a network', () => {
  test('GET /routes is an empty list and GET /health is unchanged', async () => {
    const app = createApp(cfg)
    const routes = await request(app, '/api/v1/routes')
    const health = await request(app, '/api/v1/health')

    expect(routes.status).toBe(200)
    expect(await routes.json()).toEqual({ routes: [] })
    expect(health.status).toBe(200)
    expect(await health.json()).toEqual({ ok: true })
  })
})
