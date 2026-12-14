import { SERVICE_TZ_OFFSET_MIN } from './constants'
import type { DayType } from './types'

const OFFSET_MS = SERVICE_TZ_OFFSET_MIN * 60_000

function shifted(now: Date): Date {
  return new Date(now.getTime() + OFFSET_MS)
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
