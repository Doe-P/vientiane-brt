import { describe, expect, test } from 'bun:test'
import type { DayType } from './index'
import {
  dayType,
  hourBand,
  localParts,
  parseHHMM,
  secondsAfterLocalMidnight,
  toVientianeIso,
} from './index'

const weekend: DayType = 'weekend'
const weekday: DayType = 'weekday'

describe('Vientiane time', () => {
  test('localParts returns Vientiane wall-clock parts for 23:59:30 UTC (ARR-REQ-05)', () => {
    expect(localParts(new Date('2026-12-11T23:59:30Z'))).toEqual({
      y: 2026,
      mo: 12,
      d: 12,
      h: 6,
      mi: 59,
      s: 30,
      dow: 6,
    })
  })

  test('hourBand and dayType at 23:59 UTC are local Saturday 06:59 (ARR-REQ-05)', () => {
    const now = new Date('2026-12-11T23:59:00Z')

    expect(hourBand(now)).toBe(6)
    expect(dayType(now)).toBe(weekend)
  })

  test('hourBand and dayType at Sunday 23:59 local are 23 and weekend (ARR-REQ-05)', () => {
    const now = new Date('2026-12-13T16:59:00Z')

    expect(hourBand(now)).toBe(23)
    expect(dayType(now)).toBe(weekend)
  })

  test('hourBand and dayType at Monday 00:00 local are 0 and weekday (ARR-REQ-05)', () => {
    const now = new Date('2026-12-13T17:00:00Z')

    expect(hourBand(now)).toBe(0)
    expect(dayType(now)).toBe(weekday)
  })

  test('parseHHMM accepts 06:00 and 24:00', () => {
    expect(parseHHMM('06:00')).toBe(360)
    expect(parseHHMM('24:00')).toBe(1440)
  })

  test('parseHHMM throws on 6:00 and 25:00', () => {
    expect(() => parseHHMM('6:00')).toThrow()
    expect(() => parseHHMM('25:00')).toThrow()
  })

  test('secondsAfterLocalMidnight is local seconds since midnight, with milliseconds (ARR-REQ-05)', () => {
    expect(secondsAfterLocalMidnight(new Date('2026-12-13T17:00:00Z'))).toBe(0)
    expect(secondsAfterLocalMidnight(new Date('2026-12-14T01:55:30.500Z'))).toBe(32130.5)
  })

  test('toVientianeIso formats the UTC instant just before local midnight', () => {
    expect(toVientianeIso(new Date('2026-12-11T16:59:59.500Z'))).toBe('2026-12-11T23:59:59+07:00')
  })

  test('toVientianeIso formats the UTC instant just after local midnight', () => {
    expect(toVientianeIso(new Date('2026-12-11T17:00:00.000Z'))).toBe('2026-12-12T00:00:00+07:00')
  })
})
