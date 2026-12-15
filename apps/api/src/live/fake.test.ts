import { describe, expect, test } from 'bun:test'
import type { NetPattern } from '../modules/network/service'
import { FAKE_SPEED_M_PER_S, fakeVehicles } from './fake'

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
        [102.7, 18],
      ],
    },
    length_m: 100_000,
    stops: [],
    headways: [],
    segments: new Map(),
    ...overrides,
  }
}

const startedAt = new Date('2026-12-16T03:00:00.000Z')

function after(seconds: number): Date {
  return new Date(startedAt.getTime() + seconds * 1000)
}

describe('fakeVehicles', () => {
  test('moves one live vehicle per pattern at 25 km/h', () => {
    const now = after(3600)
    const vehicles = fakeVehicles([pattern()], startedAt, now)

    expect(FAKE_SPEED_M_PER_S).toBeCloseTo(25_000 / 3600)
    expect(vehicles.get('p0')).toEqual([
      {
        id: 'dev-p0',
        source: 'live',
        dist_m: 25_000,
        updated_at: now,
      },
    ])
  })

  test('starts at zero and wraps at length_m', () => {
    expect(fakeVehicles([pattern()], startedAt, startedAt).get('p0')?.[0]?.dist_m).toBe(0)
    expect(
      fakeVehicles([pattern({ length_m: 1000 })], startedAt, after(180)).get('p0')?.[0]?.dist_m,
    ).toBeCloseTo(250)
  })

  test('gives a zero position for a pattern with no length', () => {
    expect(
      fakeVehicles([pattern({ length_m: 0 })], startedAt, after(120)).get('p0')?.[0]?.dist_m,
    ).toBe(0)
  })

  test('keys every pattern separately', () => {
    const vehicles = fakeVehicles(
      [pattern(), pattern({ id: 'p1', length_m: 10_000 })],
      startedAt,
      after(60),
    )

    expect([...vehicles.keys()]).toEqual(['p0', 'p1'])
    expect(vehicles.get('p1')?.[0]?.id).toBe('dev-p1')
  })
})
