import {
  type Arrival,
  mergeArrivals,
  pointAtDistance,
  scheduleSlots,
  serviceWindow,
  toVientianeIso,
} from '@vientiane-brt/shared'
import type { NetPattern, Network } from '../modules/network/service'
import { freshness, toVehicleArrival, vehicleStopEtas } from './eta'
import type {
  LiveState,
  PatternArrivalsBody,
  PatternVehicle,
  PatternVehiclesBody,
  StopArrivalDirection,
  StopArrivalsBody,
} from './state'

/** The `config.tuning` values the tick needs. */
export interface TickTuning {
  readonly arrivalsPerDirection: number
  readonly liveMaxAgeS: number
  readonly staleToScheduleS: number
  readonly defaultSegmentS: number
}

/** Ids whose body changed in this tick; the WebSocket hub publishes these later. */
export interface Diff {
  stops: Set<string>
  patterns: Set<string>
  vehicles: Set<string>
}

export interface TickOptions {
  intervalMs: number
  run: () => Diff
  /** Left for the WebSocket hub (#12); nothing subscribes yet. */
  onDiff?: (diff: Diff) => void
}

function compareId(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

export function emptyDiff(): Diff {
  return { stops: new Set(), patterns: new Set(), vehicles: new Set() }
}

function bodyKey(body: { updated_at: string }): string {
  return JSON.stringify({ ...body, updated_at: undefined })
}

function changedIds<T extends { updated_at: string }>(
  previous: ReadonlyMap<string, T>,
  next: ReadonlyMap<string, T>,
): Set<string> {
  const changed = new Set<string>()
  const ids = new Set([...previous.keys(), ...next.keys()])
  for (const id of ids) {
    const before = previous.get(id)
    const after = next.get(id)
    if (before === undefined || after === undefined || bodyKey(before) !== bodyKey(after)) {
      changed.add(id)
    }
  }
  return changed
}

interface VehicleComputation {
  body: PatternVehicle
  arrivalsByStop: Map<string, Arrival[]>
}

function vehicleComputation(
  pattern: NetPattern,
  state: LiveState,
  now: Date,
  tuning: TickTuning,
): VehicleComputation[] {
  const computed: VehicleComputation[] = []

  for (const vehicle of state.vehiclesFor(pattern.id)) {
    const ageS = Math.max(0, (now.getTime() - vehicle.updated_at.getTime()) / 1000)
    const fresh = freshness(vehicle.source, ageS, tuning)
    if (fresh.dropped) continue

    const etas = vehicleStopEtas(pattern, vehicle, now, tuning)
    const arrivalsByStop = new Map<string, Arrival[]>()
    const nextStops: PatternVehicle['next_stops'] = []

    for (const eta of etas) {
      const arrival = toVehicleArrival(vehicle, eta, ageS, fresh.w)
      const atStop = arrivalsByStop.get(eta.stop_id)
      if (atStop === undefined) arrivalsByStop.set(eta.stop_id, [arrival])
      else atStop.push(arrival)
      if (nextStops.length < 6) {
        nextStops.push({
          stop_id: eta.stop_id,
          seq: eta.seq,
          eta_min_s: arrival.eta_min_s,
          eta_max_s: arrival.eta_max_s,
        })
      }
    }

    const point = pointAtDistance(pattern.shape.coordinates, vehicle.dist_m)
    const next = etas[0]
    computed.push({
      body: {
        id: vehicle.id,
        source: vehicle.source,
        dist_m: Math.round(vehicle.dist_m),
        lat: point[1],
        lon: point[0],
        next_stop_seq: next?.seq ?? null,
        data_age_s: Math.round(ageS),
        next_stops: nextStops,
      },
      arrivalsByStop,
    })
  }

  return computed
}

/**
 * Rebuilds every stop and pattern entry from the network and the vehicles,
 * swaps them into `state`, and returns the ids whose body changed.
 */
export function recompute(network: Network, state: LiveState, now: Date, tuning: TickTuning): Diff {
  const n = tuning.arrivalsPerDirection
  const updated_at = toVientianeIso(now)

  const patternVehicles = new Map<string, PatternVehiclesBody>()
  const vehicleArrivals = new Map<string, Map<string, Arrival[]>>()

  for (const pattern of network.patternsById.values()) {
    const computations = vehicleComputation(pattern, state, now, tuning)
    const byStop = new Map<string, Arrival[]>()
    for (const computation of computations) {
      for (const [stopId, arrivals] of computation.arrivalsByStop) {
        const existing = byStop.get(stopId)
        if (existing === undefined) byStop.set(stopId, arrivals)
        else existing.push(...arrivals)
      }
    }
    if (byStop.size > 0) vehicleArrivals.set(pattern.id, byStop)
    patternVehicles.set(pattern.id, {
      pattern_id: pattern.id,
      updated_at,
      vehicles: computations.map((computation) => computation.body),
    })
  }

  const stopArrivals = new Map<string, StopArrivalsBody>()
  for (const stop of network.stopsById.values()) {
    const directions: StopArrivalDirection[] = []
    let inService = false
    const starts: Date[] = []

    for (const ref of stop.patterns) {
      const pattern = network.patternsById.get(ref.pattern_id)
      if (pattern === undefined) continue

      const window = serviceWindow(pattern.headways, now)
      if (window.in_service) inService = true
      else if (window.next_start !== null) starts.push(window.next_start)

      const arrivals = window.in_service
        ? mergeArrivals(
            vehicleArrivals.get(pattern.id)?.get(stop.id) ?? [],
            scheduleSlots(pattern.headways, now, n),
            n,
          )
        : []

      directions.push({
        pattern_id: pattern.id,
        route_id: pattern.route_id,
        direction: pattern.direction,
        headsign_lo: pattern.headsign_lo,
        headsign_en: pattern.headsign_en,
        arrivals,
      })
    }

    directions.sort((a, b) => a.direction - b.direction || compareId(a.pattern_id, b.pattern_id))
    const earliestStart = starts.reduce<Date | null>(
      (earliest, start) => (earliest === null || start < earliest ? start : earliest),
      null,
    )

    stopArrivals.set(stop.id, {
      stop_id: stop.id,
      updated_at,
      in_service: inService,
      service_starts_at: inService || earliestStart === null ? null : toVientianeIso(earliestStart),
      directions,
    })
  }

  const patternArrivals = new Map<string, PatternArrivalsBody>()
  for (const pattern of network.patternsById.values()) {
    const window = serviceWindow(pattern.headways, now)
    const stops = pattern.stops.map((stop) => {
      const entry = stopArrivals.get(stop.stop_id)
      const direction = entry?.directions.find((candidate) => candidate.pattern_id === pattern.id)
      return {
        stop_id: stop.stop_id,
        seq: stop.seq,
        next: window.in_service ? (direction?.arrivals[0] ?? null) : null,
      }
    })
    patternArrivals.set(pattern.id, {
      pattern_id: pattern.id,
      updated_at,
      in_service: window.in_service,
      stops,
    })
  }

  const diff: Diff = {
    stops: changedIds(state.stopArrivals, stopArrivals),
    patterns: changedIds(state.patternArrivals, patternArrivals),
    vehicles: changedIds(state.patternVehicles, patternVehicles),
  }

  state.replaceComputed({ stopArrivals, patternArrivals, patternVehicles, computedAt: now })
  return diff
}

/** The only timer in the API. Returns the function that clears it. */
export function startTick({ intervalMs, run, onDiff }: TickOptions): () => void {
  const timer = setInterval(() => {
    const diff = run()
    onDiff?.(diff)
  }, intervalMs)

  return () => clearInterval(timer)
}
