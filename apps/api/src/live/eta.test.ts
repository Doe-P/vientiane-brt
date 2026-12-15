import { describe, expect, test } from 'bun:test'
import type { NetPattern } from '../modules/network/service'
import { freshness, segmentTimes, toVehicleArrival, vehicleStopEtas } from './eta'
import type { LiveVehicle } from './state'

/** Wednesday 2026-12-16 10:00 in Vientiane (UTC+7). */
const now = new Date('2026-12-16T03:00:00.000Z')

const tuning = { liveMaxAgeS: 60, staleToScheduleS: 300, defaultSegmentS: 90 }

function pattern(overrides: Partial<NetPattern> = {}): NetPattern {
  return {
    id: 'p0',
    route_id: 'r1',
    direction: 0,
    headsign_lo: 'ໄປ',
    headsign_en: 'Outbound',
    shape: {
      type: 'LineString',
      coordinates: [
        [102.6, 18],
        [102.6, 18.02],
      ],
    },
    length_m: 3000,
    stops: [
      { stop_id: 's1', seq: 1, dist_m: 0 },
      { stop_id: 's2', seq: 2, dist_m: 1000 },
      { stop_id: 's3', seq: 3, dist_m: 2000 },
    ],
    headways: [],
    segments: new Map([
      ['10|weekday|1', { median_s: 120, p90_s: 180 }],
      ['10|weekday|2', { median_s: 80, p90_s: 100 }],
    ]),
    ...overrides,
  }
}

function vehicle(dist_m: number, source: 'live' | 'report' = 'live'): LiveVehicle {
  return { id: 'v1', source, dist_m, updated_at: now }
}

describe('segmentTimes', () => {
  test('reads the band and day type, and falls back to the default', () => {
    const current = pattern()

    expect(segmentTimes(current, 1, 10, 'weekday', 90)).toEqual({ median_s: 120, p90_s: 180 })
    expect(segmentTimes(current, 1, 22, 'weekday', 90)).toEqual({ median_s: 90, p90_s: 90 })
  })
})

describe('vehicleStopEtas', () => {
  test('sums median and p90 and interpolates the current segment', () => {
    const etas = vehicleStopEtas(pattern(), vehicle(500), now, tuning)

    expect(etas).toEqual([
      { stop_id: 's2', seq: 2, low: 60, high: 90 },
      { stop_id: 's3', seq: 3, low: 140, high: 190 },
    ])
  })

  test('a vehicle before the first stop has a zero ETA to it', () => {
    const shifted = pattern({
      stops: [
        { stop_id: 's1', seq: 1, dist_m: 500 },
        { stop_id: 's2', seq: 2, dist_m: 1500 },
      ],
      segments: new Map([['10|weekday|1', { median_s: 120, p90_s: 180 }]]),
    })

    expect(vehicleStopEtas(shifted, vehicle(0), now, tuning)).toEqual([
      { stop_id: 's1', seq: 1, low: 0, high: 0 },
      { stop_id: 's2', seq: 2, low: 120, high: 180 },
    ])
  })

  test('a vehicle after the last stop has no stops ahead', () => {
    expect(vehicleStopEtas(pattern(), vehicle(2500), now, tuning)).toEqual([])
    expect(vehicleStopEtas(pattern(), vehicle(2000), now, tuning)).toEqual([])
  })

  test('a missing segment uses the default for both median and p90', () => {
    const etas = vehicleStopEtas(pattern({ segments: new Map() }), vehicle(500), now, tuning, 90)

    expect(etas).toEqual([
      { stop_id: 's2', seq: 2, low: 45, high: 45 },
      { stop_id: 's3', seq: 3, low: 135, high: 135 },
    ])
  })

  test('the segment comes from the hour band and day type of now', () => {
    const weekend = new Date('2026-12-19T03:00:00.000Z')
    const current = pattern({
      segments: new Map([
        ['10|weekday|1', { median_s: 120, p90_s: 180 }],
        ['10|weekend|1', { median_s: 60, p90_s: 90 }],
      ]),
    })

    expect(vehicleStopEtas(current, vehicle(500), weekend, tuning)[0]).toEqual({
      stop_id: 's2',
      seq: 2,
      low: 30,
      high: 45,
    })
  })
})

describe('freshness', () => {
  function arrivalAt(source: 'live' | 'report', ageS: number) {
    const band = freshness(source, ageS, tuning)
    if (band.dropped) throw new Error('expected the vehicle to be kept')
    return toVehicleArrival({ id: 'v1', source }, { low: 100, high: 160 }, ageS, band.w)
  }

  test('a live vehicle at 30 s is not widened', () => {
    expect(arrivalAt('live', 30)).toEqual({
      source: 'live',
      eta_s: 100,
      eta_min_s: 100,
      eta_max_s: 160,
      headway_s: null,
      vehicle_id: 'v1',
      data_age_s: 30,
    })
  })

  test('a live vehicle at 90 s is widened by 1 min each way', () => {
    expect(arrivalAt('live', 90)).toEqual({
      source: 'live',
      eta_s: 100,
      eta_min_s: 40,
      eta_max_s: 220,
      headway_s: null,
      vehicle_id: 'v1',
      data_age_s: 90,
    })
  })

  test('a live vehicle at 250 s is widened by 3 min and clamped at zero', () => {
    expect(arrivalAt('live', 250)).toEqual({
      source: 'live',
      eta_s: 100,
      eta_min_s: 0,
      eta_max_s: 340,
      headway_s: null,
      vehicle_id: 'v1',
      data_age_s: 250,
    })
  })

  test('a report at 30 s is widened by 1 min each way', () => {
    const arrival = arrivalAt('report', 30)

    expect(arrival.source).toBe('report')
    expect(arrival.eta_min_s).toBe(40)
    expect(arrival.eta_max_s).toBe(220)
  })

  test('anything older than 300 s is dropped to schedule', () => {
    expect(freshness('live', 301, tuning)).toEqual({ dropped: true })
    expect(freshness('report', 301, tuning)).toEqual({ dropped: true })
  })

  test('the live limit is inclusive', () => {
    expect(freshness('live', 60, tuning)).toEqual({ dropped: false, w: 0 })
    expect(freshness('live', 61, tuning)).toEqual({ dropped: false, w: 60 })
  })
})
