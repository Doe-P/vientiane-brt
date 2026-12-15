import { type DayType, dayType, hourBand } from '@vientiane-brt/shared'
import type { Arrival } from '@vientiane-brt/shared'
import type { NetPattern } from '../modules/network/service'
import type { LiveVehicle, VehicleSource } from './state'

/** One segment's learned times for a band and day type. */
export interface SegmentTimes {
  median_s: number
  p90_s: number
}

export interface EtaTuning {
  readonly defaultSegmentS: number
}

export interface FreshnessTuning {
  readonly liveMaxAgeS: number
  readonly staleToScheduleS: number
}

/** A stop ahead of a vehicle with its raw ETA range, in seconds from now. */
export interface VehicleStopEta {
  stop_id: string
  seq: number
  low: number
  high: number
}

export type Freshness = { dropped: true } | { dropped: false; w: number }

function segmentKey(band: number, day: DayType, fromSeq: number): string {
  return `${band}|${day}|${fromSeq}`
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value))
}

/**
 * Learned times for the segment that starts at `fromSeq`, or the default when
 * the network has none (the network already warned once for the median).
 */
export function segmentTimes(
  pattern: NetPattern,
  fromSeq: number,
  band: number,
  day: DayType,
  defaultS: number,
): SegmentTimes {
  return (
    pattern.segments.get(segmentKey(band, day, fromSeq)) ?? {
      median_s: defaultS,
      p90_s: defaultS,
    }
  )
}

/**
 * ETAs from a vehicle to every stop ahead, pro-rata in the current segment
 * (technical spec step 6.1). The position itself is not advanced by its age;
 * freshness widens the range instead.
 */
export function vehicleStopEtas(
  pattern: NetPattern,
  vehicle: LiveVehicle,
  now: Date,
  tuning: EtaTuning,
  defaultS: number = tuning.defaultSegmentS,
): VehicleStopEta[] {
  const stops = pattern.stops
  const x = vehicle.dist_m
  const nextIndex = stops.findIndex((stop) => stop.dist_m > x)
  if (nextIndex === -1) return []

  const next = stops[nextIndex]
  if (next === undefined) return []

  const band = hourBand(now)
  const day = dayType(now)
  let median = 0
  let p90 = 0

  if (nextIndex > 0) {
    const previous = stops[nextIndex - 1]
    if (previous !== undefined) {
      const span = next.dist_m - previous.dist_m
      const fraction = span <= 0 ? 0 : clamp((next.dist_m - x) / span, 0, 1)
      const segment = segmentTimes(pattern, previous.seq, band, day, defaultS)
      median = fraction * segment.median_s
      p90 = fraction * segment.p90_s
    }
  }

  const etas: VehicleStopEta[] = [{ stop_id: next.stop_id, seq: next.seq, low: median, high: p90 }]

  for (let index = nextIndex + 1; index < stops.length; index += 1) {
    const from = stops[index - 1]
    const to = stops[index]
    if (from === undefined || to === undefined) break
    const segment = segmentTimes(pattern, from.seq, band, day, defaultS)
    median += segment.median_s
    p90 += segment.p90_s
    etas.push({ stop_id: to.stop_id, seq: to.seq, low: median, high: p90 })
  }

  return etas
}

/**
 * Freshness bands from technical spec steps 6.2–6.3. A live vehicle at most
 * 60 s old is used as is; a report or an older live vehicle is widened by
 * ±1 min per started 2 min; older than 300 s is dropped to schedule.
 */
export function freshness(source: VehicleSource, ageS: number, tuning: FreshnessTuning): Freshness {
  if (ageS > tuning.staleToScheduleS) return { dropped: true }
  if (source === 'live' && ageS <= tuning.liveMaxAgeS) return { dropped: false, w: 0 }
  const w = 60 * Math.max(1, Math.ceil(ageS / 120))
  return { dropped: false, w }
}

/** A widened `Arrival` for one stop ahead (api-spec.md `Arrival`). */
export function toVehicleArrival(
  vehicle: Pick<LiveVehicle, 'id' | 'source'>,
  eta: Pick<VehicleStopEta, 'low' | 'high'>,
  ageS: number,
  w: number,
): Arrival {
  const etaMin = Math.max(0, Math.round(eta.low) - w)
  const etaMax = Math.round(eta.high) + w
  return {
    source: vehicle.source,
    eta_s: clamp(Math.round(eta.low), etaMin, etaMax),
    eta_min_s: etaMin,
    eta_max_s: etaMax,
    headway_s: null,
    vehicle_id: vehicle.id,
    data_age_s: Math.round(ageS),
  }
}
