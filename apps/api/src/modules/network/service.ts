import { sql } from 'drizzle-orm'
import { type DayType, type Headway, dayType, haversineM, hourBand } from '@vientiane-brt/shared'
import type { Db } from '../../db/client'
import { headways, patternStops, patterns, routes, segmentTimes, stops } from '../../db/schema'
import type { GeoJsonLineString } from '../../db/types'

/**
 * In-memory copy of the network. `loadNetwork` is the only function that
 * reads the database. Readers always see one complete `Network`.
 * Positions are never logged.
 */

export interface RouteRow {
  id: string
  short_name: string
  name_lo: string
  name_en: string
  color: string
}

export interface PatternRow {
  id: string
  route_id: string
  direction: number
  headsign_lo: string
  headsign_en: string
  shape: unknown
  length_m: number
}

export interface StopRow {
  id: string
  name_lo: string
  name_en: string
  lat: number
  lon: number
}

export interface PatternStopRow {
  pattern_id: string
  seq: number
  stop_id: string
  dist_m: number
}

export interface HeadwayRow {
  pattern_id: string
  start_time: string
  end_time: string
  headway_s: number
}

export interface SegmentTimeRow {
  pattern_id: string
  from_seq: number
  hour_band: number
  day_type: string
  median_s: number
  p90_s: number
}

/** The six row arrays architecture.md §3 loads at start. */
export interface NetworkRows {
  routes: RouteRow[]
  patterns: PatternRow[]
  stops: StopRow[]
  patternStops: PatternStopRow[]
  headways: HeadwayRow[]
  segmentTimes: SegmentTimeRow[]
}

export interface NetPatternStop {
  stop_id: string
  seq: number
  dist_m: number
}

export interface NetSegmentTime {
  median_s: number
  p90_s: number
}

export interface NetPattern {
  id: string
  route_id: string
  direction: 0 | 1
  headsign_lo: string
  headsign_en: string
  shape: GeoJsonLineString
  length_m: number
  stops: NetPatternStop[]
  headways: Headway[]
  /** `${hour_band}|${day_type}|${from_seq}` → median and p90 seconds. */
  segments: Map<string, NetSegmentTime>
}

export interface NetRoute {
  id: string
  short_name: string
  name_lo: string
  name_en: string
  color: string
  patternIds: string[]
}

export interface NetStopPattern {
  pattern_id: string
  seq: number
}

export interface NetStop {
  id: string
  name_lo: string
  name_en: string
  lat: number
  lon: number
  patterns: NetStopPattern[]
}

export interface Network {
  routesById: Map<string, NetRoute>
  patternsById: Map<string, NetPattern>
  stopsById: Map<string, NetStop>
}

export interface RoutePatternItem {
  id: string
  direction: 0 | 1
  headsign_lo: string
  headsign_en: string
}

export interface RouteItem {
  id: string
  short_name: string
  name_lo: string
  name_en: string
  color: string
  patterns: RoutePatternItem[]
}

export interface StopPatternItem {
  pattern_id: string
  seq: number
}

export interface StopListItem {
  id: string
  name_lo: string
  name_en: string
  lat: number
  lon: number
  patterns: StopPatternItem[]
}

export interface StopDetailPattern extends StopPatternItem {
  direction: 0 | 1
  route_id: string
  headsign_lo: string
  headsign_en: string
}

export interface StopDetail {
  id: string
  name_lo: string
  name_en: string
  lat: number
  lon: number
  patterns: StopDetailPattern[]
}

export interface NearbyStop extends StopListItem {
  distance_m: number
}

export interface PatternStopItem {
  id: string
  seq: number
  dist_m: number
  name_lo: string
  name_en: string
  lat: number
  lon: number
  typical_s: number
}

export interface PatternDetail {
  id: string
  route_id: string
  direction: 0 | 1
  headsign_lo: string
  headsign_en: string
  length_m: number
  shape: GeoJsonLineString
  stops: PatternStopItem[]
  typical_at: { hour_band: number; day_type: DayType }
  service: { first: string; last: string }
  headways: Headway[]
}

const HHMM = /^(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?$/
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/

function emptyNetwork(): Network {
  return {
    routesById: new Map(),
    patternsById: new Map(),
    stopsById: new Map(),
  }
}

function finiteNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  throw new Error('Expected a finite number from the database')
}

function textValue(value: unknown): string {
  if (typeof value === 'string') return value
  throw new Error('Expected text from the database')
}

function asDirection(value: number): 0 | 1 {
  if (value === 0 || value === 1) return value
  throw new Error('pattern direction must be 0 or 1')
}

function asDayType(value: string): DayType {
  if (value === 'weekday' || value === 'weekend') return value
  throw new Error('segment day_type must be weekday or weekend')
}

function hhmm(value: string): string {
  const clock = HHMM.exec(value.trim())?.[1]
  if (clock === undefined || !CLOCK.test(clock)) throw new Error('headway time is not HH:MM')
  return clock
}

function isUnknownArray(value: unknown): value is readonly unknown[] {
  return Array.isArray(value)
}

function parseShape(value: unknown): GeoJsonLineString {
  let parsed = value
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value) as unknown
    } catch {
      throw new Error('pattern shape is not a GeoJSON LineString')
    }
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('pattern shape is not a GeoJSON LineString')
  }

  const record = parsed as { type?: unknown; coordinates?: unknown }
  if (record.type !== 'LineString' || !isUnknownArray(record.coordinates)) {
    throw new Error('pattern shape is not a GeoJSON LineString')
  }
  if (record.coordinates.length < 2) throw new Error('pattern shape is not a GeoJSON LineString')

  const coordinates: [number, number][] = []
  for (const point of record.coordinates) {
    if (!isUnknownArray(point) || point.length < 2) {
      throw new Error('pattern shape is not a GeoJSON LineString')
    }
    const lon = point[0]
    const lat = point[1]
    if (
      typeof lon !== 'number' ||
      typeof lat !== 'number' ||
      !Number.isFinite(lon) ||
      !Number.isFinite(lat)
    ) {
      throw new Error('pattern shape is not a GeoJSON LineString')
    }
    coordinates.push([lon, lat])
  }

  return { type: 'LineString', coordinates }
}

function segmentKey(band: number, day: DayType, fromSeq: number): string {
  return `${band}|${day}|${fromSeq}`
}

function serviceWindow(patternHeadways: readonly Headway[]): { first: string; last: string } {
  const firstHeadway = patternHeadways[0]
  if (firstHeadway === undefined) throw new Error('pattern has no headways')

  let first = firstHeadway.start_time
  let last = firstHeadway.end_time
  for (const headway of patternHeadways) {
    if (headway.start_time < first) first = headway.start_time
    if (headway.end_time > last) last = headway.end_time
  }
  return { first, last }
}

function compareId(a: string, b: string): number {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

/**
 * Builds the in-memory network. Stops on a pattern are ordered by `seq`.
 * `length_m` and `dist_m` are rounded. Colour is `'#'` plus the upper-case hex.
 */
export function buildNetwork(rows: NetworkRows): Network {
  const routesById = new Map<string, NetRoute>()
  for (const row of rows.routes) {
    routesById.set(row.id, {
      id: row.id,
      short_name: row.short_name,
      name_lo: row.name_lo,
      name_en: row.name_en,
      color: `#${row.color.trim().toUpperCase()}`,
      patternIds: [],
    })
  }

  const stopsById = new Map<string, NetStop>()
  for (const row of rows.stops) {
    stopsById.set(row.id, {
      id: row.id,
      name_lo: row.name_lo,
      name_en: row.name_en,
      lat: row.lat,
      lon: row.lon,
      patterns: [],
    })
  }

  const patternsById = new Map<string, NetPattern>()
  for (const row of rows.patterns) {
    const route = routesById.get(row.route_id)
    if (route === undefined) throw new Error(`pattern ${row.id} references an unknown route`)

    const pattern: NetPattern = {
      id: row.id,
      route_id: row.route_id,
      direction: asDirection(row.direction),
      headsign_lo: row.headsign_lo,
      headsign_en: row.headsign_en,
      shape: parseShape(row.shape),
      length_m: Math.round(row.length_m),
      stops: [],
      headways: [],
      segments: new Map(),
    }
    patternsById.set(row.id, pattern)
    route.patternIds.push(row.id)
  }

  const orderedStops = [...rows.patternStops].sort(
    (a, b) => a.seq - b.seq || compareId(a.pattern_id, b.pattern_id),
  )
  for (const row of orderedStops) {
    const pattern = patternsById.get(row.pattern_id)
    if (pattern === undefined) {
      throw new Error(`pattern stop references an unknown pattern ${row.pattern_id}`)
    }
    const stop = stopsById.get(row.stop_id)
    if (stop === undefined)
      throw new Error(`pattern stop references an unknown stop ${row.stop_id}`)

    pattern.stops.push({
      stop_id: row.stop_id,
      seq: row.seq,
      dist_m: Math.round(row.dist_m),
    })
    stop.patterns.push({ pattern_id: row.pattern_id, seq: row.seq })
  }

  for (const stop of stopsById.values()) {
    stop.patterns.sort((a, b) => compareId(a.pattern_id, b.pattern_id) || a.seq - b.seq)
  }

  for (const row of rows.headways) {
    const pattern = patternsById.get(row.pattern_id)
    if (pattern === undefined)
      throw new Error(`headway references an unknown pattern ${row.pattern_id}`)
    pattern.headways.push({
      start_time: hhmm(row.start_time),
      end_time: hhmm(row.end_time),
      headway_s: row.headway_s,
    })
  }

  for (const pattern of patternsById.values()) {
    pattern.headways.sort((a, b) => compareId(a.start_time, b.start_time))
  }

  for (const row of rows.segmentTimes) {
    const pattern = patternsById.get(row.pattern_id)
    if (pattern === undefined) {
      throw new Error(`segment time references an unknown pattern ${row.pattern_id}`)
    }
    const day = asDayType(row.day_type)
    pattern.segments.set(segmentKey(row.hour_band, day, row.from_seq), {
      median_s: row.median_s,
      p90_s: row.p90_s,
    })
  }

  return { routesById, patternsById, stopsById }
}

/**
 * The six queries from architecture.md §3. PostGIS functions go through `sql`
 * templates. Times come back as `HH:MM`.
 */
export async function loadNetwork(db: Db): Promise<NetworkRows> {
  const routeRows = await db.select().from(routes)

  const patternRows = await db
    .select({
      id: patterns.id,
      route_id: patterns.route_id,
      direction: patterns.direction,
      headsign_lo: patterns.headsign_lo,
      headsign_en: patterns.headsign_en,
      shape: sql<string>`ST_AsGeoJSON(${patterns.shape})`.as('shape'),
      length_m: patterns.length_m,
    })
    .from(patterns)

  const stopRows = await db
    .select({
      id: stops.id,
      name_lo: stops.name_lo,
      name_en: stops.name_en,
      lat: sql<number>`ST_Y(${stops.location})`.as('lat'),
      lon: sql<number>`ST_X(${stops.location})`.as('lon'),
    })
    .from(stops)

  const patternStopRows = await db.select().from(patternStops).orderBy(patternStops.seq)

  const headwayRows = await db
    .select({
      pattern_id: headways.pattern_id,
      start_time: sql<string>`to_char(${headways.start_time}, 'HH24:MI')`.as('start_time'),
      end_time: sql<string>`to_char(${headways.end_time}, 'HH24:MI')`.as('end_time'),
      headway_s: headways.headway_s,
    })
    .from(headways)

  const segmentRows = await db
    .select({
      pattern_id: segmentTimes.pattern_id,
      from_seq: segmentTimes.from_seq,
      hour_band: segmentTimes.hour_band,
      day_type: segmentTimes.day_type,
      median_s: segmentTimes.median_s,
      p90_s: segmentTimes.p90_s,
    })
    .from(segmentTimes)

  return {
    routes: routeRows.map((row) => ({
      id: row.id,
      short_name: row.short_name,
      name_lo: row.name_lo,
      name_en: row.name_en,
      color: row.color,
    })),
    patterns: patternRows.map((row) => ({
      id: row.id,
      route_id: row.route_id,
      direction: finiteNumber(row.direction),
      headsign_lo: row.headsign_lo,
      headsign_en: row.headsign_en,
      shape: row.shape,
      length_m: finiteNumber(row.length_m),
    })),
    stops: stopRows.map((row) => ({
      id: row.id,
      name_lo: row.name_lo,
      name_en: row.name_en,
      lat: finiteNumber(row.lat),
      lon: finiteNumber(row.lon),
    })),
    patternStops: patternStopRows.map((row) => ({
      pattern_id: row.pattern_id,
      seq: finiteNumber(row.seq),
      stop_id: row.stop_id,
      dist_m: finiteNumber(row.dist_m),
    })),
    headways: headwayRows.map((row) => ({
      pattern_id: row.pattern_id,
      start_time: textValue(row.start_time),
      end_time: textValue(row.end_time),
      headway_s: finiteNumber(row.headway_s),
    })),
    segmentTimes: segmentRows.map((row) => ({
      pattern_id: row.pattern_id,
      from_seq: finiteNumber(row.from_seq),
      hour_band: finiteNumber(row.hour_band),
      day_type: textValue(row.day_type),
      median_s: finiteNumber(row.median_s),
      p90_s: finiteNumber(row.p90_s),
    })),
  }
}

function stopListItem(stop: NetStop): StopListItem {
  return {
    id: stop.id,
    name_lo: stop.name_lo,
    name_en: stop.name_en,
    lat: stop.lat,
    lon: stop.lon,
    patterns: stop.patterns.map((pattern) => ({
      pattern_id: pattern.pattern_id,
      seq: pattern.seq,
    })),
  }
}

/**
 * Holds one network and swaps it in a single assignment on reload.
 * `defaultSegmentS` is passed in (config.tuning); this module does not read config.
 * The no-arg constructor is the empty network `createApp` uses before a load.
 */
export class NetworkStore {
  private network: Network = emptyNetwork()
  private readonly defaultSegmentS: number
  private readonly typicalMemo = new Map<string, Map<number, number>>()

  constructor(defaultSegmentS = 90) {
    this.defaultSegmentS = defaultSegmentS
  }

  async reload(loader: () => Promise<NetworkRows>): Promise<void> {
    const rows = await loader()
    const next = buildNetwork(rows)
    this.typicalMemo.clear()
    this.network = next
  }

  /** The current network, for the live tick and `ride`. */
  snapshot(): Network {
    return this.network
  }

  routes(): RouteItem[] {
    return [...this.network.routesById.values()]
      .sort((a, b) => compareId(a.id, b.id))
      .map((route) => ({
        id: route.id,
        short_name: route.short_name,
        name_lo: route.name_lo,
        name_en: route.name_en,
        color: route.color,
        patterns: route.patternIds
          .map((id) => {
            const pattern = this.network.patternsById.get(id)
            if (pattern === undefined)
              throw new Error(`route ${route.id} references an unknown pattern`)
            return pattern
          })
          .sort((a, b) => a.direction - b.direction || compareId(a.id, b.id))
          .map((pattern) => ({
            id: pattern.id,
            direction: pattern.direction,
            headsign_lo: pattern.headsign_lo,
            headsign_en: pattern.headsign_en,
          })),
      }))
  }

  /**
   * `typical_s` at stop seq k is the sum of `median_s` for `from_seq` from the
   * first stop through k−1. The first stop is 0. A missing segment uses
   * `defaultSegmentS` and warns once per pattern, band and day type.
   */
  pattern(id: string, now: Date): PatternDetail | null {
    const pattern = this.network.patternsById.get(id)
    if (pattern === undefined) return null

    const band = hourBand(now)
    const day = dayType(now)
    const typical = this.typicalSeconds(pattern, band, day)

    return {
      id: pattern.id,
      route_id: pattern.route_id,
      direction: pattern.direction,
      headsign_lo: pattern.headsign_lo,
      headsign_en: pattern.headsign_en,
      length_m: pattern.length_m,
      shape: pattern.shape,
      stops: pattern.stops.map((stop) => {
        const place = this.network.stopsById.get(stop.stop_id)
        if (place === undefined) throw new Error(`pattern ${pattern.id} references an unknown stop`)
        const typical_s = typical.get(stop.seq)
        if (typical_s === undefined)
          throw new Error(`pattern ${pattern.id} is missing a typical time`)
        return {
          id: place.id,
          seq: stop.seq,
          dist_m: stop.dist_m,
          name_lo: place.name_lo,
          name_en: place.name_en,
          lat: place.lat,
          lon: place.lon,
          typical_s,
        }
      }),
      typical_at: { hour_band: band, day_type: day },
      service: serviceWindow(pattern.headways),
      headways: pattern.headways.map((headway) => ({ ...headway })),
    }
  }

  stops(): StopListItem[] {
    return [...this.network.stopsById.values()]
      .sort((a, b) => compareId(a.id, b.id))
      .map((stop) => stopListItem(stop))
  }

  stop(id: string): StopDetail | null {
    const stop = this.network.stopsById.get(id)
    if (stop === undefined) return null

    return {
      id: stop.id,
      name_lo: stop.name_lo,
      name_en: stop.name_en,
      lat: stop.lat,
      lon: stop.lon,
      patterns: stop.patterns.map((ref) => {
        const pattern = this.network.patternsById.get(ref.pattern_id)
        if (pattern === undefined) throw new Error(`stop ${stop.id} references an unknown pattern`)
        return {
          pattern_id: ref.pattern_id,
          seq: ref.seq,
          direction: pattern.direction,
          route_id: pattern.route_id,
          headsign_lo: pattern.headsign_lo,
          headsign_en: pattern.headsign_en,
        }
      }),
    }
  }

  /** Nearest stops by haversine. Ties break by stop id. The position is not logged. */
  nearby(origin: { lat: number; lon: number }, limit: number): NearbyStop[] {
    const from: [number, number] = [origin.lon, origin.lat]
    return [...this.network.stopsById.values()]
      .map((stop) => ({
        stop,
        distance_m: Math.round(haversineM(from, [stop.lon, stop.lat])),
      }))
      .sort((a, b) => a.distance_m - b.distance_m || compareId(a.stop.id, b.stop.id))
      .slice(0, limit)
      .map(({ stop, distance_m }) => ({ ...stopListItem(stop), distance_m }))
  }

  private typicalSeconds(pattern: NetPattern, band: number, day: DayType): Map<number, number> {
    const key = `${pattern.id}|${band}|${day}`
    const cached = this.typicalMemo.get(key)
    if (cached !== undefined) return cached

    const typical = new Map<number, number>()
    const first = pattern.stops[0]
    if (first === undefined) {
      this.typicalMemo.set(key, typical)
      return typical
    }

    const missing: number[] = []
    let sum = 0
    let coveredUntil = first.seq

    for (const stop of pattern.stops) {
      for (let fromSeq = coveredUntil; fromSeq < stop.seq; fromSeq += 1) {
        const segment = pattern.segments.get(segmentKey(band, day, fromSeq))
        if (segment === undefined) {
          missing.push(fromSeq)
          sum += this.defaultSegmentS
        } else {
          sum += segment.median_s
        }
      }
      coveredUntil = stop.seq
      typical.set(stop.seq, sum)
    }

    if (missing.length > 0) {
      console.warn(`missing segment time for pattern ${pattern.id} from_seq ${missing.join(',')}`)
    }

    this.typicalMemo.set(key, typical)
    return typical
  }
}
