import { SCHEDULE_SLOTS, SERVICE_TZ_OFFSET_MIN } from './constants'
import { localParts, parseHHMM } from './time'
import type { Arrival, Headway } from './types'

const OFFSET_MS = SERVICE_TZ_OFFSET_MIN * 60_000

function secondsAfterLocalMidnight(now: Date): number {
  const local = new Date(now.getTime() + OFFSET_MS)
  return (
    local.getUTCHours() * 3600 +
    local.getUTCMinutes() * 60 +
    local.getUTCSeconds() +
    local.getUTCMilliseconds() / 1000
  )
}

function atLocalMinutes(
  parts: { y: number; mo: number; d: number },
  minutes: number,
  dayOffset: number,
): Date {
  const midnightUtc = Date.UTC(parts.y, parts.mo - 1, parts.d) - OFFSET_MS
  return new Date(midnightUtc + dayOffset * 86_400_000 + minutes * 60_000)
}

/** Headway of the half-open window that contains `at`, or null when none does. */
function headwaySecondsAt(headways: Headway[], at: Date): number | null {
  const nowSec = secondsAfterLocalMidnight(at)
  for (const headway of headways) {
    const startSec = parseHHMM(headway.start_time) * 60
    const endSec = parseHHMM(headway.end_time) * 60
    if (nowSec >= startSec && nowSec < endSec) return headway.headway_s
  }
  return null
}

/**
 * Whether `now` is inside a headway window, and the next start when it is not
 * (ARR-REQ-05/AC-2, ARR-D-19).
 */
export function serviceWindow(
  headways: Headway[],
  now: Date,
): { in_service: boolean; next_start: Date | null } {
  if (headways.length === 0) return { in_service: false, next_start: null }

  const nowSec = secondsAfterLocalMidnight(now)
  let inService = false
  let nextToday: number | null = null
  let earliest: number | null = null

  for (const headway of headways) {
    const startMin = parseHHMM(headway.start_time)
    const endMin = parseHHMM(headway.end_time)
    const startSec = startMin * 60
    const endSec = endMin * 60
    if (nowSec >= startSec && nowSec < endSec) inService = true
    if (earliest === null || startMin < earliest) earliest = startMin
    if (startSec > nowSec && (nextToday === null || startMin < nextToday)) nextToday = startMin
  }

  if (inService || earliest === null) return { in_service: inService, next_start: null }

  const parts = localParts(now)
  const minutes = nextToday ?? earliest
  const dayOffset = nextToday === null ? 1 : 0
  return { in_service: false, next_start: atLocalMinutes(parts, minutes, dayOffset) }
}

/**
 * The next schedule slots, using the headway of the window each slot starts in
 * (ARR-REQ-05/AC-1, ARR-D-02, ARR-D-05).
 */
export function scheduleSlots(headways: Headway[], now: Date, n = SCHEDULE_SLOTS): Arrival[] {
  const slots: Arrival[] = []
  let elapsed = 0

  while (slots.length < n) {
    const headway = headwaySecondsAt(headways, new Date(now.getTime() + elapsed * 1000))
    if (headway === null || headway <= 0) break
    slots.push({
      source: 'schedule',
      eta_min_s: elapsed,
      eta_max_s: elapsed + headway,
      eta_s: elapsed + Math.floor(headway / 2),
      headway_s: headway,
      vehicle_id: null,
      data_age_s: null,
    })
    elapsed += headway
  }

  return slots
}
