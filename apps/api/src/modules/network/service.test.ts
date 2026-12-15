import { describe, expect, spyOn, test } from 'bun:test'
import { haversineM } from '@vientiane-brt/shared'
import {
  buildNetwork,
  NetworkStore,
  type NetworkRows,
  type PatternRow,
  type SegmentTimeRow,
} from './service'

/** Wednesday 2026-12-16 10:00 in Vientiane (UTC+7). */
const weekdayHour10 = new Date('2026-12-16T03:00:00.000Z')
/** Wednesday 2026-12-16 15:00 in Vientiane. */
const weekdayHour15 = new Date('2026-12-16T08:00:00.000Z')

const shape = {
  type: 'LineString' as const,
  coordinates: [
    [102.6, 18],
    [102.61, 18.01],
  ],
}

function rows(overrides?: Partial<Pick<NetworkRows, 'segmentTimes'>>): NetworkRows {
  const patterns: PatternRow[] = [
    {
      id: 'p0',
      route_id: 'r1',
      direction: 0,
      headsign_lo: 'ໄປ',
      headsign_en: 'Outbound',
      shape,
      length_m: 1000.6,
    },
    {
      id: 'p1',
      route_id: 'r1',
      direction: 1,
      headsign_lo: 'ກັບ',
      headsign_en: 'Inbound',
      shape,
      length_m: 800.2,
    },
  ]

  const segmentTimes: SegmentTimeRow[] = overrides?.segmentTimes ?? [
    {
      pattern_id: 'p0',
      from_seq: 1,
      hour_band: 10,
      day_type: 'weekday',
      median_s: 100,
      p90_s: 140,
    },
    { pattern_id: 'p0', from_seq: 1, hour_band: 15, day_type: 'weekday', median_s: 40, p90_s: 60 },
    { pattern_id: 'p0', from_seq: 2, hour_band: 15, day_type: 'weekday', median_s: 50, p90_s: 70 },
  ]

  return {
    routes: [
      {
        id: 'r1',
        short_name: '1',
        name_lo: 'ສາຍ',
        name_en: 'Line',
        color: 'ab12ef ',
      },
    ],
    patterns,
    stops: [
      { id: 'a', name_lo: 'ກ', name_en: 'A', lat: 18, lon: 102.6 },
      { id: 'b', name_lo: 'ຂ', name_en: 'B', lat: 18.01, lon: 102.6 },
      { id: 'c', name_lo: 'ຄ', name_en: 'C', lat: 18.02, lon: 102.6 },
      { id: 'd', name_lo: 'ງ', name_en: 'D', lat: 18, lon: 102.61 },
    ],
    patternStops: [
      { pattern_id: 'p0', seq: 3, stop_id: 'c', dist_m: 30.6 },
      { pattern_id: 'p0', seq: 1, stop_id: 'a', dist_m: 0.2 },
      { pattern_id: 'p1', seq: 1, stop_id: 'c', dist_m: 0 },
      { pattern_id: 'p0', seq: 2, stop_id: 'b', dist_m: 10.2 },
      { pattern_id: 'p1', seq: 2, stop_id: 'a', dist_m: 5.4 },
    ],
    headways: [
      { pattern_id: 'p0', start_time: '09:00', end_time: '22:00', headway_s: 600 },
      { pattern_id: 'p0', start_time: '06:00', end_time: '09:00', headway_s: 360 },
      { pattern_id: 'p1', start_time: '07:00:00', end_time: '21:00:00', headway_s: 500 },
    ],
    segmentTimes,
  }
}

async function storeWith(networkRows: NetworkRows, defaultSegmentS = 77): Promise<NetworkStore> {
  const store = new NetworkStore(defaultSegmentS)
  await store.reload(() => Promise.resolve(networkRows))
  return store
}

describe('buildNetwork', () => {
  test('orders stops, fills patterns, upper-cases the colour and rounds', () => {
    const network = buildNetwork(rows())
    const outbound = network.patternsById.get('p0')
    const inbound = network.patternsById.get('p1')
    const shared = network.stopsById.get('a')

    expect(outbound?.stops).toEqual([
      { stop_id: 'a', seq: 1, dist_m: 0 },
      { stop_id: 'b', seq: 2, dist_m: 10 },
      { stop_id: 'c', seq: 3, dist_m: 31 },
    ])
    expect(inbound?.stops.map((stop) => stop.stop_id)).toEqual(['c', 'a'])
    expect(outbound?.length_m).toBe(1001)
    expect(network.routesById.get('r1')?.color).toBe('#AB12EF')
    expect(shared?.patterns).toEqual([
      { pattern_id: 'p0', seq: 1 },
      { pattern_id: 'p1', seq: 2 },
    ])
    expect(network.stopsById.get('c')?.patterns).toEqual([
      { pattern_id: 'p0', seq: 3 },
      { pattern_id: 'p1', seq: 1 },
    ])
    expect(outbound?.headways.map((headway) => headway.start_time)).toEqual(['06:00', '09:00'])
  })
})

describe('typical_s', () => {
  test('is cumulative and 0 at the first stop', async () => {
    const store = await storeWith(rows())
    const body = store.pattern('p0', weekdayHour15)

    expect(body?.typical_at).toEqual({ hour_band: 15, day_type: 'weekday' })
    expect(body?.stops.map((stop) => stop.typical_s)).toEqual([0, 40, 90])
  })

  test('a missing segment uses the default and warns once for that band', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const store = await storeWith(rows())
      const body = store.pattern('p0', weekdayHour10)

      expect(body?.stops.map((stop) => stop.typical_s)).toEqual([0, 100, 177])
      expect(body?.typical_at).toEqual({ hour_band: 10, day_type: 'weekday' })
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn).toHaveBeenCalledWith('missing segment time for pattern p0 from_seq 2')

      store.pattern('p0', weekdayHour10)
      expect(warn).toHaveBeenCalledTimes(1)
    } finally {
      warn.mockRestore()
    }
  })

  test('a different band uses that band and does not warn when every segment exists', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const store = await storeWith(rows())
      const body = store.pattern('p0', weekdayHour15)

      expect(body?.typical_at).toEqual({ hour_band: 15, day_type: 'weekday' })
      expect(body?.stops.map((stop) => [stop.id, stop.typical_s])).toEqual([
        ['a', 0],
        ['b', 40],
        ['c', 90],
      ])
      expect(warn).not.toHaveBeenCalled()
    } finally {
      warn.mockRestore()
    }
  })
})

describe('service window', () => {
  test('first and last come from the headways', async () => {
    const store = await storeWith(rows())
    const body = store.pattern('p0', weekdayHour15)

    expect(body?.service).toEqual({ first: '06:00', last: '22:00' })
    expect(body?.headways).toEqual([
      { start_time: '06:00', end_time: '09:00', headway_s: 360 },
      { start_time: '09:00', end_time: '22:00', headway_s: 600 },
    ])
  })
})

describe('nearby', () => {
  test('sorts by distance, applies limit, breaks ties by id and rounds', async () => {
    const store = await storeWith(rows())
    const origin = { lat: 18, lon: 102.6 }
    const nearest = store.nearby(origin, 3)

    expect(nearest.map((stop) => stop.id)).toEqual(['a', 'd', 'b'])
    expect(nearest[0]?.distance_m).toBe(0)
    for (const stop of nearest) {
      const raw = haversineM([origin.lon, origin.lat], [stop.lon, stop.lat])
      expect(stop.distance_m).toBe(Math.round(raw))
    }

    expect(store.nearby(origin, 1).map((stop) => stop.id)).toEqual(['a'])
  })

  test('breaks a distance tie by stop id', async () => {
    const tied: NetworkRows = {
      ...rows(),
      stops: [
        { id: 'm', name_lo: 'ມ', name_en: 'M', lat: 18.2, lon: 102.7 },
        { id: 'k', name_lo: 'ກ', name_en: 'K', lat: 18.2, lon: 102.7 },
        { id: 'z', name_lo: 'ຊ', name_en: 'Z', lat: 19, lon: 103 },
      ],
      patternStops: [],
    }
    const store = await storeWith(tied)

    expect(store.nearby({ lat: 18.2, lon: 102.7 }, 2).map((stop) => stop.id)).toEqual(['k', 'm'])
  })

  test('does not log the position', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    const log = spyOn(console, 'log').mockImplementation(() => {})
    const error = spyOn(console, 'error').mockImplementation(() => {})
    try {
      const store = await storeWith(rows())
      store.nearby({ lat: 18.123456, lon: 102.654321 }, 2)
      const text = [warn.mock.calls, log.mock.calls, error.mock.calls]
        .flat(2)
        .map((arg) => (typeof arg === 'string' ? arg : JSON.stringify(arg)))
        .join(' ')

      expect(text).not.toContain('18.123456')
      expect(text).not.toContain('102.654321')
    } finally {
      warn.mockRestore()
      log.mockRestore()
      error.mockRestore()
    }
  })
})

describe('reload', () => {
  test('a reader sees the old network until the loader resolves', async () => {
    const store = new NetworkStore(90)
    let resolveRows: ((value: NetworkRows) => void) | undefined
    const pending = store.reload(
      () =>
        new Promise((resolve) => {
          resolveRows = resolve
        }),
    )

    expect(store.routes()).toEqual([])
    if (resolveRows === undefined) throw new Error('loader did not start')
    resolveRows(rows())
    await pending

    expect(store.routes().map((route) => route.id)).toEqual(['r1'])
  })

  test('a failing loader keeps the old network and re-throws', async () => {
    const store = await storeWith(rows())

    let thrown: unknown
    try {
      await store.reload(() => Promise.reject(new Error('boom')))
    } catch (error) {
      thrown = error
    }
    expect((thrown as Error).message).toBe('boom')
    expect(store.routes().map((route) => route.id)).toEqual(['r1'])
  })

  test('a failing build keeps the old network and re-throws', async () => {
    const store = await storeWith(rows())
    const bad = rows()
    const pattern = bad.patterns[0]
    if (pattern === undefined) throw new Error('fixture missing a pattern')
    pattern.shape = 'not-json'

    let thrown: unknown
    try {
      await store.reload(() => Promise.resolve(bad))
    } catch (error) {
      thrown = error
    }
    expect((thrown as Error).message).toContain('LineString')
    expect(store.pattern('p0', weekdayHour15)?.id).toBe('p0')
  })

  test('a successful reload replaces the network', async () => {
    const store = await storeWith(rows())
    const next = rows()
    const route = next.routes[0]
    if (route === undefined) throw new Error('fixture missing a route')
    route.id = 'r2'
    next.patterns = next.patterns.map((pattern) => ({ ...pattern, route_id: 'r2' }))

    await store.reload(() => Promise.resolve(next))

    expect(store.routes().map((item) => item.id)).toEqual(['r2'])
    expect(store.pattern('p0', weekdayHour15)?.route_id).toBe('r2')
  })
})
