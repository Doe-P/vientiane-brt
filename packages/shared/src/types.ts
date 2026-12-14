/** Where an arrival estimate came from (ARR-REQ-04). */
export type Source = 'live' | 'report' | 'schedule'

/** One arrival row. Field names match the API JSON. */
export interface Arrival {
  source: Source
  /** Seconds from now. */
  eta_s: number
  eta_min_s: number
  eta_max_s: number
  /** Set for schedule slots, otherwise null. */
  headway_s: number | null
  vehicle_id: string | null
  data_age_s: number | null
}

/** One headway window. Times are `HH:MM` in Vientiane. */
export interface Headway {
  start_time: string
  end_time: string
  headway_s: number
}

/** Weekday or weekend in Vientiane. Holidays are out of scope. */
export type DayType = 'weekday' | 'weekend'

/** A stop on a pattern, enough to test order. */
export interface PatternStopRef {
  id: string
  seq: number
}

/** A pattern and the stops it serves, in sequence order. */
export interface PatternRef {
  id: string
  stops: PatternStopRef[]
}

/** GeoJSON coordinate order: longitude, then latitude. */
export type LonLat = [lon: number, lat: number]
