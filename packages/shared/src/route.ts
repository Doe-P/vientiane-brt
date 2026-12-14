import { EARTH_RADIUS_M, WALK_DETOUR_FACTOR, WALK_M_PER_MIN } from './constants'
import type { LonLat, PatternRef } from './types'

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/** Great-circle distance in metres. */
export function haversineM(a: LonLat, b: LonLat): number {
  const lat1 = toRadians(a[1])
  const lat2 = toRadians(b[1])
  const dLat = toRadians(b[1] - a[1])
  const dLon = toRadians(b[0] - a[0])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** The point `dist_m` along `shape`, clamped to the ends. */
export function pointAtDistance(shape: LonLat[], dist_m: number): LonLat {
  const first = shape[0]
  if (first === undefined) throw new Error('shape is empty')
  if (dist_m <= 0) return first

  let remaining = dist_m
  for (let index = 0; index < shape.length - 1; index += 1) {
    const start = shape[index]
    const end = shape[index + 1]
    if (start === undefined || end === undefined) break
    const segment = haversineM(start, end)
    if (segment === 0) continue
    if (remaining <= segment) {
      const fraction = remaining / segment
      return [start[0] + fraction * (end[0] - start[0]), start[1] + fraction * (end[1] - start[1])]
    }
    remaining -= segment
  }

  const last = shape[shape.length - 1]
  if (last === undefined) throw new Error('shape is empty')
  return last
}

/** Walking minutes for a straight-line distance, rounded up. Throws when the distance is negative or not finite (ARR-D-16, ARR-REQ-18/AC-2). */
export function walkMinutes(straight_m: number): number {
  if (!Number.isFinite(straight_m) || straight_m < 0) {
    throw new Error('walking distance is invalid')
  }
  if (straight_m === 0) return 0
  const minutes = Math.ceil((straight_m * WALK_DETOUR_FACTOR) / WALK_M_PER_MIN)
  return Math.max(1, minutes)
}

/** Ride time in seconds from one stop's typical_s to another's (ARR-REQ-18/AC-2). */
export function rideSeconds(typical_s_from: number, typical_s_to: number): number {
  const seconds = typical_s_to - typical_s_from
  if (seconds < 0) throw new Error('ride time is negative')
  return seconds
}

function seqsFor(pattern: PatternRef, stopId: string): number[] {
  const seqs: number[] = []
  for (const stop of pattern.stops) {
    if (stop.id === stopId) seqs.push(stop.seq)
  }
  return seqs
}

/**
 * The single pattern that serves `from` before `to`, or null when none does
 * (ARR-REQ-18/AC-2, AC-4).
 */
export function directPattern(
  fromStopId: string,
  toStopId: string,
  patterns: PatternRef[],
): { pattern_id: string; from_seq: number; to_seq: number } | null {
  if (fromStopId === toStopId) return null

  let best: { pattern_id: string; from_seq: number; to_seq: number; gap: number } | null = null

  for (const pattern of patterns) {
    let pair: { from_seq: number; to_seq: number; gap: number } | null = null
    for (const fromSeq of seqsFor(pattern, fromStopId)) {
      for (const toSeq of seqsFor(pattern, toStopId)) {
        const gap = toSeq - fromSeq
        if (gap <= 0) continue
        if (
          pair === null ||
          gap < pair.gap ||
          (gap === pair.gap && fromSeq < pair.from_seq) ||
          (gap === pair.gap && fromSeq === pair.from_seq && toSeq < pair.to_seq)
        ) {
          pair = { from_seq: fromSeq, to_seq: toSeq, gap }
        }
      }
    }
    if (pair === null) continue
    if (
      best === null ||
      pair.gap < best.gap ||
      (pair.gap === best.gap && pattern.id < best.pattern_id)
    ) {
      best = { pattern_id: pattern.id, from_seq: pair.from_seq, to_seq: pair.to_seq, gap: pair.gap }
    }
  }

  if (best === null) return null
  return { pattern_id: best.pattern_id, from_seq: best.from_seq, to_seq: best.to_seq }
}
