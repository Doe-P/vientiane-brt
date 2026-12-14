import { describe, expect, test } from 'bun:test'
import type { Arrival } from './index'
import { mergeArrivals } from './index'

function scheduleArrival(etaMin: number, etaMax: number, etaS: number, headway: number): Arrival {
  return {
    source: 'schedule',
    eta_min_s: etaMin,
    eta_max_s: etaMax,
    eta_s: etaS,
    headway_s: headway,
    vehicle_id: null,
    data_age_s: null,
  }
}

function vehicle(
  source: 'live' | 'report',
  etaMin: number,
  etaS: number,
  etaMax: number,
  id: string,
): Arrival {
  return {
    source,
    eta_s: etaS,
    eta_min_s: etaMin,
    eta_max_s: etaMax,
    headway_s: null,
    vehicle_id: id,
    data_age_s: 12,
  }
}

const slots: Arrival[] = [
  scheduleArrival(0, 600, 300, 600),
  scheduleArrival(600, 1200, 900, 600),
  scheduleArrival(1200, 1800, 1500, 600),
]

describe('mergeArrivals', () => {
  test('a live bus at 4–6 min replaces the slot it arrives before the end of (ARR-REQ-05/AC-3)', () => {
    const live: Arrival = {
      source: 'live',
      eta_s: 280,
      eta_min_s: 240,
      eta_max_s: 360,
      headway_s: null,
      vehicle_id: 'v-81f2',
      data_age_s: 12,
    }

    expect(mergeArrivals([live], slots)).toEqual([
      live,
      scheduleArrival(600, 1200, 900, 600),
      scheduleArrival(1200, 1800, 1500, 600),
    ])
    expect(slots).toHaveLength(3)
  })

  test('a second vehicle inside slot 1 removes slot 2 (ARR-REQ-05/AC-3)', () => {
    const first = vehicle('live', 60, 120, 180, 'v1')
    const second = vehicle('report', 180, 240, 300, 'v2')

    expect(mergeArrivals([second, first], slots)).toEqual([
      first,
      second,
      scheduleArrival(1200, 1800, 1500, 600),
    ])
  })

  test('a vehicle after every slot end removes nothing and the result is cut to n (ARR-REQ-05/AC-3)', () => {
    const late = vehicle('live', 1900, 2000, 2100, 'late')

    expect(mergeArrivals([late], slots)).toEqual(slots)
  })

  test('no vehicles leaves the schedule slots unchanged (ARR-REQ-05/AC-3)', () => {
    expect(mergeArrivals([], slots)).toEqual(slots)
  })

  test('no slots returns the vehicles sorted by eta_min_s (ARR-REQ-05/AC-3)', () => {
    const later = vehicle('report', 500, 520, 540, 'r')
    const sooner = vehicle('live', 100, 110, 130, 'l')

    expect(mergeArrivals([later, sooner], [])).toEqual([sooner, later])
  })

  test('an earlier vehicle keeps the early slot a later vehicle cannot take (ARR-REQ-05/AC-3)', () => {
    const longSlot = scheduleArrival(0, 1000, 500, 1000)
    const tightSlot = scheduleArrival(80, 100, 90, 20)
    const flexible = vehicle('live', 40, 50, 60, 'flex')
    const narrow = vehicle('report', 110, 120, 130, 'narrow')

    expect(mergeArrivals([narrow, flexible], [tightSlot, longSlot], 3)).toEqual([
      flexible,
      tightSlot,
      narrow,
    ])
  })

  test('ties break by eta_s then by source live, report, schedule (ARR-REQ-05/AC-3)', () => {
    const early = vehicle('live', 20, 100, 110, 'early')
    const live = vehicle('live', 50, 100, 110, 'live')
    const reportSame = vehicle('report', 50, 100, 110, 'report')
    const reportLater = vehicle('report', 50, 110, 120, 'later')
    const slot = scheduleArrival(50, 100, 100, 50)

    expect(mergeArrivals([reportLater, reportSame, live, early], [slot], 5)).toEqual([
      early,
      live,
      reportSame,
      slot,
      reportLater,
    ])
  })
})
