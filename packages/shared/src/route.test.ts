import { describe, expect, test } from 'bun:test'
import type { LonLat, PatternRef } from './index'
import { directPattern, haversineM, pointAtDistance, rideSeconds, walkMinutes } from './index'

const start: LonLat = [102, 18]
const vertex: LonLat = [102, 18.5]
const end: LonLat = [103, 18.5]
const shape: LonLat[] = [start, vertex, end]

const outbound: PatternRef = {
  id: 'L1-0',
  stops: [
    { id: 'S01', seq: 1 },
    { id: 'S02', seq: 2 },
    { id: 'S03', seq: 3 },
    { id: 'S04', seq: 4 },
    { id: 'S05', seq: 5 },
  ],
}

const inbound: PatternRef = {
  id: 'L1-1',
  stops: [
    { id: 'S05', seq: 1 },
    { id: 'S04', seq: 2 },
    { id: 'S03', seq: 3 },
    { id: 'S02', seq: 4 },
    { id: 'S01', seq: 5 },
  ],
}

describe('route geometry', () => {
  test('haversineM matches a known pair within 1 m', () => {
    // 1° of latitude, and 1° of longitude at 60° N, on a sphere of radius 6_371_008.8 m.
    expect(Math.abs(haversineM([102.65, 17.97], [102.65, 18.97]) - 111_195.08)).toBeLessThan(1)
    expect(Math.abs(haversineM([100, 60], [101, 60]) - 55_597.011)).toBeLessThan(1)
  })

  test('pointAtDistance at 0 returns the first point', () => {
    expect(pointAtDistance(shape, 0)).toEqual(start)
  })

  test('pointAtDistance below 0 returns the first point', () => {
    expect(pointAtDistance(shape, -10)).toEqual(start)
  })

  test('pointAtDistance in the middle of a segment interpolates linearly', () => {
    expect(pointAtDistance([start, end], haversineM(start, end) / 2)).toEqual([102.5, 18.25])
  })

  test('pointAtDistance exactly on a vertex returns that vertex', () => {
    expect(pointAtDistance(shape, haversineM(start, vertex))).toEqual(vertex)
  })

  test('pointAtDistance past the end returns the last point', () => {
    const total = haversineM(start, vertex) + haversineM(vertex, end)

    expect(pointAtDistance(shape, total + 1000)).toEqual(end)
  })

  test('pointAtDistance throws on an empty shape', () => {
    expect(() => pointAtDistance([], 0)).toThrow()
  })

  test('walkMinutes is straight-line metres × 1.3 ÷ 80, rounded up (ARR-D-16, ARR-REQ-18/AC-2)', () => {
    expect(walkMinutes(0)).toBe(0)
    expect(walkMinutes(240)).toBe(4)
    expect(walkMinutes(1)).toBe(1)
  })

  test('walkMinutes throws when the distance is negative or not finite', () => {
    expect(() => walkMinutes(-1)).toThrow('walking distance is invalid')
    expect(() => walkMinutes(NaN)).toThrow('walking distance is invalid')
    expect(() => walkMinutes(Infinity)).toThrow('walking distance is invalid')
  })

  test('rideSeconds is to − from and throws when that is negative (ARR-REQ-18/AC-2)', () => {
    expect(rideSeconds(120, 480)).toBe(360)
    expect(rideSeconds(120, 120)).toBe(0)
    expect(() => rideSeconds(200, 100)).toThrow()
  })
})

describe('directPattern', () => {
  test('returns the pattern that serves from before to (ARR-REQ-18/AC-2)', () => {
    expect(directPattern('S01', 'S03', [outbound])).toEqual({
      pattern_id: 'L1-0',
      from_seq: 1,
      to_seq: 3,
    })
  })

  test('returns null when to comes before from, and matches the opposite pattern (ARR-REQ-18/AC-4)', () => {
    expect(directPattern('S03', 'S01', [outbound])).toBeNull()
    expect(directPattern('S03', 'S01', [outbound, inbound])).toEqual({
      pattern_id: 'L1-1',
      from_seq: 3,
      to_seq: 5,
    })
  })

  test('reaches a stop at the first seq and one at the last seq (ARR-REQ-18/AC-2)', () => {
    expect(directPattern('S01', 'S05', [outbound])).toEqual({
      pattern_id: 'L1-0',
      from_seq: 1,
      to_seq: 5,
    })
  })

  test('the shorter gap wins, then the lowest pattern id (ARR-REQ-18/AC-2)', () => {
    const long: PatternRef = {
      id: 'P-long',
      stops: [
        { id: 'S01', seq: 1 },
        { id: 'S02', seq: 2 },
        { id: 'S09', seq: 9 },
      ],
    }
    const short: PatternRef = {
      id: 'P-short',
      stops: [
        { id: 'S01', seq: 4 },
        { id: 'S09', seq: 6 },
      ],
    }
    const higher: PatternRef = {
      id: 'P-b',
      stops: [
        { id: 'S01', seq: 1 },
        { id: 'S09', seq: 4 },
      ],
    }
    const lower: PatternRef = {
      id: 'P-a',
      stops: [
        { id: 'S01', seq: 2 },
        { id: 'S09', seq: 5 },
      ],
    }

    expect(directPattern('S01', 'S09', [long, short])).toEqual({
      pattern_id: 'P-short',
      from_seq: 4,
      to_seq: 6,
    })
    expect(directPattern('S01', 'S09', [higher, lower])).toEqual({
      pattern_id: 'P-a',
      from_seq: 2,
      to_seq: 5,
    })
  })

  test('a loop uses the pair with the smallest positive gap (ARR-REQ-18/AC-2)', () => {
    const loop: PatternRef = {
      id: 'L9-0',
      stops: [
        { id: 'S01', seq: 1 },
        { id: 'S02', seq: 2 },
        { id: 'S03', seq: 3 },
        { id: 'S01', seq: 4 },
        { id: 'S04', seq: 5 },
      ],
    }

    expect(directPattern('S01', 'S04', [loop])).toEqual({
      pattern_id: 'L9-0',
      from_seq: 4,
      to_seq: 5,
    })
  })

  test('returns null when no single pattern connects the stops (ARR-REQ-18/AC-4)', () => {
    expect(directPattern('S01', 'S99', [outbound, inbound])).toBeNull()
  })

  test('returns null for the same stop, including a stop that repeats (ARR-REQ-18/AC-4)', () => {
    const loop: PatternRef = {
      id: 'L9-0',
      stops: [
        { id: 'S01', seq: 1 },
        { id: 'S02', seq: 2 },
        { id: 'S01', seq: 4 },
      ],
    }

    expect(directPattern('S01', 'S01', [outbound])).toBeNull()
    expect(directPattern('S01', 'S01', [loop])).toBeNull()
  })
})
