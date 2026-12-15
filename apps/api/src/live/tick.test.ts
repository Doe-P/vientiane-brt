import { describe, expect, test } from 'bun:test'
import {
  buildNetwork,
  type NetworkRows,
  type PatternStopRow,
  type SegmentTimeRow,
  type StopRow,
} from '../modules/network/service'
import { LiveState } from './state'
import { emptyDiff, recompute, startTick } from './tick'

/** Wednesday 2026-12-16 10:00 in Vientiane (UTC+7). */
const now = new Date('2026-12-16T03:00:00.000Z')

const tuning = {
  arrivalsPerDirection: 3,
  liveMaxAgeS: 60,
  staleToScheduleS: 300,
  defaultSegmentS: 90,
}

const shape = {
  type: 'LineString' as const,
  coordinates: [
    [102.6, 18],
    [102.7, 18],
  ] as [number, number][],
}

const stopIds = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8']

function allBands(): SegmentTimeRow[] {
  const segmentTimes: SegmentTimeRow[] = []
  for (const day_type of ['weekday', 'weekend'] as const) {
    for (let hour_band = 0; hour_band < 24; hour_band += 1) {
      for (let from_seq = 1; from_seq <= 7; from_seq += 1) {
        segmentTimes.push({
          pattern_id: 'p0',
          from_seq,
          hour_band,
          day_type,
          median_s: 120,
          p90_s: 180,
        })
      }
      segmentTimes.push({
        pattern_id: 'p1',
        from_seq: 1,
        hour_band,
        day_type,
        median_s: 100,
        p90_s: 150,
      })
    }
  }
  return segmentTimes
}

function fixture(): NetworkRows {
  const stops: StopRow[] = [
    { id: 'a', name_lo: 'ກ', name_en: 'A', lat: 18, lon: 102.6 },
    ...stopIds.map((id, index) => ({
      id,
      name_lo: `ປ້າຍ ${index + 1}`,
      name_en: `Stop ${index + 1}`,
      lat: 18,
      lon: 102.6 + index * 0.001,
    })),
  ]

  const patternStops: PatternStopRow[] = stopIds.map((id, index) => ({
    pattern_id: 'p0',
    seq: index + 1,
    stop_id: id,
    dist_m: index * 500,
  }))
  patternStops.push(
    { pattern_id: 'p1', seq: 1, stop_id: 's4', dist_m: 0 },
    { pattern_id: 'p1', seq: 2, stop_id: 's5', dist_m: 500 },
  )

  return {
    routes: [
      {
        id: 'r1',
        short_name: '1',
        name_lo: 'ສາຍ 1',
        name_en: 'Line 1',
        color: '1e88e5',
      },
    ],
    patterns: [
      {
        id: 'p0',
        route_id: 'r1',
        direction: 0,
        headsign_lo: 'ຕະຫຼາດເຊົ້າ',
        headsign_en: 'Talat Sao',
        shape,
        length_m: 4000,
      },
      {
        id: 'p1',
        route_id: 'r1',
        direction: 1,
        headsign_lo: 'ດອນດົກ',
        headsign_en: 'Dongdok',
        shape,
        length_m: 1000,
      },
    ],
    stops,
    patternStops,
    headways: [
      { pattern_id: 'p0', start_time: '06:00', end_time: '22:00', headway_s: 600 },
      { pattern_id: 'p1', start_time: '06:00', end_time: '22:00', headway_s: 480 },
    ],
    segmentTimes: allBands(),
  }
}

const network = buildNetwork(fixture())

function stateWithP0(dist_m: number): LiveState {
  const state = new LiveState()
  state.setVehicles('p0', [{ id: 'v1', source: 'live', dist_m, updated_at: now }])
  return state
}

describe('recompute', () => {
  test('a stop entry has at most 3 arrivals per direction, sorted by direction', () => {
    const state = stateWithP0(700)
    recompute(network, state, now, tuning)

    const body = state.stopArrivals.get('s4')
    if (body === undefined) throw new Error('missing stop s4')

    expect(body.in_service).toBe(true)
    expect(body.directions.map((direction) => direction.direction)).toEqual([0, 1])
    for (const direction of body.directions) {
      expect(direction.arrivals.length).toBeGreaterThan(0)
      expect(direction.arrivals.length).toBeLessThanOrEqual(3)
    }
  })

  test('a fresh vehicle replaces the slot it ends before and is not duplicated', () => {
    const state = stateWithP0(700)
    recompute(network, state, now, tuning)

    const body = state.stopArrivals.get('s3')
    if (body === undefined) throw new Error('missing stop s3')
    const outbound = body.directions.find((direction) => direction.pattern_id === 'p0')
    if (outbound === undefined) throw new Error('missing p0 direction')

    expect(outbound.arrivals).toHaveLength(3)
    expect(outbound.arrivals[0]).toEqual({
      source: 'live',
      eta_s: 72,
      eta_min_s: 72,
      eta_max_s: 108,
      headway_s: null,
      vehicle_id: 'v1',
      data_age_s: 0,
    })
    expect(outbound.arrivals.filter((arrival) => arrival.vehicle_id === 'v1')).toHaveLength(1)
    expect(outbound.arrivals.some((arrival) => arrival.eta_min_s === 0)).toBe(false)
    expect(outbound.arrivals.map((arrival) => arrival.eta_min_s)).toEqual([72, 600, 1200])
  })

  test('a stop with no pattern has no directions and no service start', () => {
    const state = new LiveState()
    recompute(network, state, now, tuning)

    expect(state.stopArrivals.get('a')).toEqual({
      stop_id: 'a',
      updated_at: '2026-12-16T10:00:00+07:00',
      in_service: false,
      service_starts_at: null,
      directions: [],
    })
  })

  test('pattern arrivals give next for every stop in seq order', () => {
    const state = stateWithP0(700)
    recompute(network, state, now, tuning)

    const outbound = state.patternArrivals.get('p0')
    if (outbound === undefined) throw new Error('missing pattern p0')

    expect(outbound.in_service).toBe(true)
    expect(outbound.stops.map((stop) => stop.seq)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(outbound.stops[0]?.next?.source).toBe('schedule')
    expect(outbound.stops[2]?.next?.vehicle_id).toBe('v1')
    for (const stop of outbound.stops) expect(stop.next).not.toBeNull()

    const inbound = state.patternArrivals.get('p1')
    if (inbound === undefined) throw new Error('missing pattern p1')
    expect(inbound.stops.map((stop) => stop.stop_id)).toEqual(['s4', 's5'])
  })

  test('vehicles carry lat/lon and at most 6 next stops', () => {
    const state = stateWithP0(100)
    recompute(network, state, now, tuning)

    const body = state.patternVehicles.get('p0')
    if (body === undefined) throw new Error('missing pattern vehicles p0')
    expect(body.vehicles).toHaveLength(1)

    const vehicle = body.vehicles[0]
    if (vehicle === undefined) throw new Error('missing vehicle')

    expect(vehicle.id).toBe('v1')
    expect(vehicle.source).toBe('live')
    expect(vehicle.dist_m).toBe(100)
    expect(Number.isFinite(vehicle.lat)).toBe(true)
    expect(Number.isFinite(vehicle.lon)).toBe(true)
    expect(vehicle.next_stop_seq).toBe(2)
    expect(vehicle.next_stops).toHaveLength(6)
    expect(vehicle.next_stops[0]).toMatchObject({ stop_id: 's2', seq: 2 })
    for (const stop of vehicle.next_stops) {
      expect(stop.eta_min_s).toBeLessThanOrEqual(stop.eta_max_s)
    }
  })

  test('outside service in_service is false and service_starts_at is the next day', () => {
    const late = new Date('2026-12-15T15:30:00.000Z')
    const state = new LiveState()
    recompute(network, state, late, tuning)

    const body = state.stopArrivals.get('s4')
    if (body === undefined) throw new Error('missing stop s4')

    expect(body.in_service).toBe(false)
    expect(body.service_starts_at).toBe('2026-12-16T06:00:00+07:00')
    for (const direction of body.directions) expect(direction.arrivals).toEqual([])

    const outbound = state.patternArrivals.get('p0')
    if (outbound === undefined) throw new Error('missing pattern p0')
    expect(outbound.in_service).toBe(false)
    for (const stop of outbound.stops) expect(stop.next).toBeNull()
  })

  test('the diff marks only changed bodies and nothing on a repeated now', () => {
    const state = stateWithP0(700)
    recompute(network, state, now, tuning)

    const repeated = recompute(network, state, now, tuning)
    expect(repeated.stops.size).toBe(0)
    expect(repeated.patterns.size).toBe(0)
    expect(repeated.vehicles.size).toBe(0)

    state.setVehicles('p0', [{ id: 'v1', source: 'live', dist_m: 800, updated_at: now }])
    const moved = recompute(network, state, now, tuning)

    expect(moved.stops).toEqual(new Set(['s3', 's4', 's5', 's6', 's7', 's8']))
    expect(moved.patterns).toEqual(new Set(['p0']))
    expect(moved.vehicles).toEqual(new Set(['p0']))
  })
})

describe('startTick', () => {
  test('runs on the interval and stop clears the timer', async () => {
    let runs = 0
    const stop = startTick({
      intervalMs: 10,
      run: () => {
        runs += 1
        return emptyDiff()
      },
    })

    await new Promise((resolve) => setTimeout(resolve, 55))
    stop()
    const afterStop = runs
    expect(afterStop).toBeGreaterThanOrEqual(2)

    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(runs).toBe(afterStop)
  })
})
