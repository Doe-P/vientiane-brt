import { describe, expect, test } from 'bun:test'
import type { Headway } from './index'
import { scheduleSlots, serviceWindow } from './index'

const headways: Headway[] = [
  { start_time: '06:00', end_time: '09:00', headway_s: 360 },
  { start_time: '09:00', end_time: '22:00', headway_s: 600 },
]

function scheduleArrival(etaMin: number, etaMax: number, etaS: number, headway: number) {
  return {
    source: 'schedule' as const,
    eta_min_s: etaMin,
    eta_max_s: etaMax,
    eta_s: etaS,
    headway_s: headway,
    vehicle_id: null,
    data_age_s: null,
  }
}

describe('schedule slots and service window', () => {
  test('slots at 10:00 are (k−1)·h … k·h with eta_s at the middle (ARR-REQ-05/AC-1)', () => {
    const now = new Date('2026-12-14T03:00:00Z')

    expect(scheduleSlots(headways, now)).toEqual([
      scheduleArrival(0, 600, 300, 600),
      scheduleArrival(600, 1200, 900, 600),
      scheduleArrival(1200, 1800, 1500, 600),
    ])
    expect(serviceWindow(headways, now)).toEqual({ in_service: true, next_start: null })
  })

  test('a headway change inside the horizon uses the window each slot starts in (ARR-REQ-05/AC-1)', () => {
    // 08:55 local. Slot 1 uses 360 s. Slot 2 starts at 09:01 and uses 600 s.
    const now = new Date('2026-12-14T01:55:00Z')

    expect(scheduleSlots(headways, now)).toEqual([
      scheduleArrival(0, 360, 180, 360),
      scheduleArrival(360, 960, 660, 600),
      scheduleArrival(960, 1560, 1260, 600),
    ])
  })

  test('the last slots before 22:00 are fewer than three (ARR-REQ-05/AC-1)', () => {
    expect(scheduleSlots(headways, new Date('2026-12-14T14:55:00Z'))).toEqual([
      scheduleArrival(0, 600, 300, 600),
    ])
    expect(scheduleSlots(headways, new Date('2026-12-14T14:45:00Z'))).toEqual([
      scheduleArrival(0, 600, 300, 600),
      scheduleArrival(600, 1200, 900, 600),
    ])
  })

  test('outside service there are no slots and next_start is 06:00 today or tomorrow (ARR-REQ-05/AC-2)', () => {
    const beforeOpen = new Date('2026-12-13T22:59:00Z')
    const atClose = new Date('2026-12-14T15:00:00Z')

    expect(scheduleSlots(headways, beforeOpen)).toEqual([])
    expect(serviceWindow(headways, beforeOpen)).toEqual({
      in_service: false,
      next_start: new Date('2026-12-13T23:00:00Z'),
    })
    expect(scheduleSlots(headways, atClose)).toEqual([])
    expect(serviceWindow(headways, atClose)).toEqual({
      in_service: false,
      next_start: new Date('2026-12-14T23:00:00Z'),
    })
  })

  test('midnight gives next_start at 06:00 the same local day (ARR-REQ-05/AC-2, ARR-D-19)', () => {
    const midnight = new Date('2026-12-13T17:00:00Z')

    expect(scheduleSlots(headways, midnight)).toEqual([])
    expect(serviceWindow(headways, midnight)).toEqual({
      in_service: false,
      next_start: new Date('2026-12-13T23:00:00Z'),
    })
  })

  test('empty headways give no slots and no next start (ARR-REQ-05/AC-2)', () => {
    const now = new Date('2026-12-14T03:00:00Z')

    expect(scheduleSlots([], now)).toEqual([])
    expect(serviceWindow([], now)).toEqual({ in_service: false, next_start: null })
  })
})
