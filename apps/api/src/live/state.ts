import type { Arrival, Source } from '@vientiane-brt/shared'

/**
 * In-process live state (architecture.md §3). `ride` writes vehicles with
 * `setVehicles`; the 5 s tick replaces the three computed maps at once, so a
 * reader never sees half a tick.
 */

/** A vehicle is never a schedule slot. */
export type VehicleSource = Extract<Source, 'live' | 'report'>

export interface LiveVehicle {
  id: string
  source: VehicleSource
  dist_m: number
  updated_at: Date
}

export interface StopArrivalDirection {
  pattern_id: string
  route_id: string
  direction: 0 | 1
  headsign_lo: string
  headsign_en: string
  arrivals: Arrival[]
}

/** Body of `GET /stops/:id/arrivals` (api-spec.md). */
export interface StopArrivalsBody {
  stop_id: string
  updated_at: string
  in_service: boolean
  service_starts_at: string | null
  directions: StopArrivalDirection[]
}

export interface PatternArrivalsStop {
  stop_id: string
  seq: number
  next: Arrival | null
}

/** Body of `GET /patterns/:id/arrivals` (api-spec.md). */
export interface PatternArrivalsBody {
  pattern_id: string
  updated_at: string
  in_service: boolean
  stops: PatternArrivalsStop[]
}

export interface VehicleNextStop {
  stop_id: string
  seq: number
  eta_min_s: number
  eta_max_s: number
}

export interface PatternVehicle {
  id: string
  source: VehicleSource
  dist_m: number
  lat: number
  lon: number
  next_stop_seq: number | null
  data_age_s: number
  next_stops: VehicleNextStop[]
}

/** Body of `GET /patterns/:id/vehicles` (api-spec.md). */
export interface PatternVehiclesBody {
  pattern_id: string
  updated_at: string
  vehicles: PatternVehicle[]
}

export interface ComputedBodies {
  stopArrivals: Map<string, StopArrivalsBody>
  patternArrivals: Map<string, PatternArrivalsBody>
  patternVehicles: Map<string, PatternVehiclesBody>
  computedAt: Date
}

/**
 * Vehicles keyed by pattern id, plus the last computed response bodies keyed by
 * id. `setVehicles` is what `ride` and the dev fake vehicles call.
 */
export class LiveState {
  readonly vehicles = new Map<string, LiveVehicle[]>()

  private stops = new Map<string, StopArrivalsBody>()
  private patterns = new Map<string, PatternArrivalsBody>()
  private patternVehicleBodies = new Map<string, PatternVehiclesBody>()

  /** When the last recompute ran; null until one has. */
  computedAt: Date | null = null

  setVehicles(patternId: string, list: readonly LiveVehicle[]): void {
    if (list.length === 0) {
      this.vehicles.delete(patternId)
      return
    }
    this.vehicles.set(patternId, [...list])
  }

  vehiclesFor(patternId: string): LiveVehicle[] {
    return this.vehicles.get(patternId) ?? []
  }

  replaceComputed(bodies: ComputedBodies): void {
    this.stops = bodies.stopArrivals
    this.patterns = bodies.patternArrivals
    this.patternVehicleBodies = bodies.patternVehicles
    this.computedAt = bodies.computedAt
  }

  get stopArrivals(): ReadonlyMap<string, StopArrivalsBody> {
    return this.stops
  }

  get patternArrivals(): ReadonlyMap<string, PatternArrivalsBody> {
    return this.patterns
  }

  get patternVehicles(): ReadonlyMap<string, PatternVehiclesBody> {
    return this.patternVehicleBodies
  }
}
