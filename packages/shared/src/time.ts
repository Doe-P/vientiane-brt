import { SERVICE_TZ_OFFSET_MIN } from './constants'
import type { DayType } from './types'

const OFFSET_MS = SERVICE_TZ_OFFSET_MIN * 60_000

function shifted(now: Date): Date {
  return new Date(now.getTime() + OFFSET_MS)
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/**
 * Vientiane local time with a numeric offset.
 * Seconds are always present and milliseconds are dropped.
 */
export function toVientianeIso(date: Date): string {
  const local = shifted(date)
  const year = String(local.getUTCFullYear()).padStart(4, '0')
  const month = pad2(local.getUTCMonth() + 1)
  const day = pad2(local.getUTCDate())
  const hour = pad2(local.getUTCHours())
  const minute = pad2(local.getUTCMinutes())
  const second = pad2(local.getUTCSeconds())
  return `${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`
}

/** Local seconds since midnight in Vientiane, with milliseconds as a fraction. */
export function secondsAfterLocalMidnight(now: Date): number {
  const local = shifted(now)
  return (
    local.getUTCHours() * 3600 +
    local.getUTCMinutes() * 60 +
    local.getUTCSeconds() +
    local.getUTCMilliseconds() / 1000
  )
}

/** UTC instant for local minutes after midnight on a Vientiane calendar day. */
export function atLocalMinutes(
  parts: { y: number; mo: number; d: number },
  minutes: number,
  dayOffset: number,
): Date {
  const midnightUtc = Date.UTC(parts.y, parts.mo - 1, parts.d) - OFFSET_MS
  return new Date(midnightUtc + dayOffset * 86_400_000 + minutes * 60_000)
}

/** Vientiane wall-clock parts for `now` (UTC+7, no DST). */
export function localParts(now: Date): {
  y: number
  mo: number
  d: number
  h: number
  mi: number
  s: number
  dow: number
} {
  const local = shifted(now)
  return {
    y: local.getUTCFullYear(),
    mo: local.getUTCMonth() + 1,
    d: local.getUTCDate(),
    h: local.getUTCHours(),
    mi: local.getUTCMinutes(),
    s: local.getUTCSeconds(),
    dow: local.getUTCDay(),
  }
}

/** Local hour in Vientiane, 0–23 (ARR-REQ-05). */
export function hourBand(now: Date): number {
  return localParts(now).h
}

/** `'weekend'` on a local Saturday or Sunday, otherwise `'weekday'` (ARR-REQ-05). */
export function dayType(now: Date): DayType {
  const { dow } = localParts(now)
  return dow === 0 || dow === 6 ? 'weekend' : 'weekday'
}

/** Minutes after local midnight. `"24:00"` is 1440. */
export function parseHHMM(value: string): number {
  if (value === '24:00') return 1440

  const match = /^(\d{2}):(\d{2})$/.exec(value)
  const hourText = match?.[1]
  const minuteText = match?.[2]
  if (hourText === undefined || minuteText === undefined) {
    throw new Error(`invalid HH:MM: ${value}`)
  }

  const hour = Number(hourText)
  const minute = Number(minuteText)
  if (hour > 23 || minute > 59) throw new Error(`invalid HH:MM: ${value}`)
  return hour * 60 + minute
}
