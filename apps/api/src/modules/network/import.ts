import { haversineM } from '@vientiane-brt/shared'
import { inArray } from 'drizzle-orm'
import type { Db } from '../../db/client'
import {
  alerts,
  headways,
  patternStops,
  patterns,
  routes,
  segmentTimes,
  stops,
} from '../../db/schema'
import type { GeoJsonLineString } from '../../db/types'

/**
 * GTFS import (ARR-D-21). `parseGtfs` is pure: it reads a file name → text map
 * and returns the rows of the six network tables, or throws `ImportError`. The
 * feature `admin` reuses it later.
 */

/** Rejected input. `message` is shown to the operator as-is. */
export class ImportError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ImportError'
  }
}

export interface ImportRouteRow {
  id: string
  short_name: string
  name_lo: string
  name_en: string
  color: string
}

export interface ImportPatternRow {
  id: string
  route_id: string
  direction: 0 | 1
  headsign_lo: string
  headsign_en: string
  shape: GeoJsonLineString
  length_m: number
}

export interface ImportStopRow {
  id: string
  name_lo: string
  name_en: string
  lat: number
  lon: number
}

export interface ImportPatternStopRow {
  pattern_id: string
  seq: number
  stop_id: string
  dist_m: number
}

export interface ImportHeadwayRow {
  pattern_id: string
  start_time: string
  end_time: string
  headway_s: number
}

export interface ImportSegmentTimeRow {
  pattern_id: string
  from_seq: number
  hour_band: number
  day_type: 'weekday' | 'weekend'
  median_s: number
  p90_s: number
  sample_count: number
}

/** The rows of the six network tables, ready for `writeImport`. */
export interface ImportRows {
  routes: ImportRouteRow[]
  patterns: ImportPatternRow[]
  stops: ImportStopRow[]
  patternStops: ImportPatternStopRow[]
  headways: ImportHeadwayRow[]
  segmentTimes: ImportSegmentTimeRow[]
}

const ROUTE_COLUMNS = ['route_id', 'route_short_name', 'route_long_name', 'route_color'] as const
const TRIP_COLUMNS = ['route_id', 'trip_id', 'direction_id', 'trip_headsign', 'shape_id'] as const
const STOP_COLUMNS = ['stop_id', 'stop_name', 'stop_lat', 'stop_lon'] as const
const STOP_TIME_COLUMNS = ['trip_id', 'stop_sequence', 'stop_id', 'shape_dist_traveled'] as const
const SHAPE_COLUMNS = ['shape_id', 'shape_pt_lat', 'shape_pt_lon', 'shape_pt_sequence'] as const
const FREQUENCY_COLUMNS = ['trip_id', 'start_time', 'end_time', 'headway_secs'] as const
const SEGMENT_COLUMNS = [
  'pattern_id',
  'from_seq',
  'hour_band',
  'day_type',
  'median_s',
  'p90_s',
  'sample_count',
] as const
const TRANSLATION_COLUMNS = [
  'table_name',
  'field_name',
  'language',
  'translation',
  'record_id',
] as const

/**
 * RFC 4180 CSV: a header row, comma separated fields, `"` quoting with `""`
 * escapes, CRLF or LF line ends, and a leading UTF-8 BOM.
 */
export function parseCsv(text: string): string[][] {
  const input = text.startsWith('\uFEFF') ? text.slice(1) : text
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  let index = 0

  const endField = () => {
    row.push(field)
    field = ''
  }
  const endRow = () => {
    endField()
    rows.push(row)
    row = []
  }

  while (index < input.length) {
    const char = input[index]

    if (quoted) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          field += '"'
          index += 2
          continue
        }
        quoted = false
        index += 1
        continue
      }
      field += char
      index += 1
      continue
    }

    if (char === '"') {
      quoted = true
      index += 1
      continue
    }
    if (char === ',') {
      endField()
      index += 1
      continue
    }
    if (char === '\r') {
      if (input[index + 1] === '\n') index += 1
      endRow()
      index += 1
      continue
    }
    if (char === '\n') {
      endRow()
      index += 1
      continue
    }

    field += char
    index += 1
  }

  if (quoted) throw new ImportError('Unterminated quoted field in CSV')
  if (field !== '' || row.length > 0) endRow()
  return rows
}

function readTable(
  files: Record<string, string>,
  name: string,
  columns: readonly string[],
  required = true,
): Record<string, string>[] {
  const text = files[name]
  if (text === undefined) {
    if (required) throw new ImportError(`Missing ${name}`)
    return []
  }

  const records = parseCsv(text)
  const header = records[0]
  if (header === undefined) {
    if (required) throw new ImportError(`Missing ${name}`)
    return []
  }

  const positions = new Map<string, number>()
  header.forEach((cell, position) => {
    positions.set(cell.trim(), position)
  })
  for (const column of columns) {
    if (!positions.has(column)) throw new ImportError(`Missing column ${column} in ${name}`)
  }

  const rows: Record<string, string>[] = []
  for (const cells of records.slice(1)) {
    if (cells.every((cell) => cell.trim() === '')) continue
    const record: Record<string, string> = {}
    for (const column of columns) {
      const position = positions.get(column) ?? -1
      record[column] = cells[position]?.trim() ?? ''
    }
    rows.push(record)
  }
  return rows
}

function textValue(value: string | undefined, message: string): string {
  const text = value?.trim() ?? ''
  if (text === '') throw new ImportError(message)
  return text
}

function numberValue(value: string | undefined, message: string): number {
  const text = value?.trim() ?? ''
  const number = text === '' ? Number.NaN : Number(text)
  if (!Number.isFinite(number)) throw new ImportError(message)
  return number
}

function integerValue(value: string | undefined, message: string): number {
  const text = value?.trim() ?? ''
  if (!/^-?\d+$/.test(text)) throw new ImportError(message)
  const number = Number(text)
  if (!Number.isSafeInteger(number)) throw new ImportError(message)
  return number
}

const HHMMSS = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/

function clockValue(value: string, message: string): { seconds: number; text: string } {
  const match = HHMMSS.exec(value)
  if (!match) throw new ImportError(message)

  const hours = Number(match[1])
  if (hours > 23) throw new ImportError(message)

  return {
    seconds: hours * 3600 + Number(match[2]) * 60 + Number(match[3]),
    text: `${String(hours).padStart(2, '0')}:${match[2]}:${match[3]}`,
  }
}

interface ShapePoint {
  seq: number
  lat: number
  lon: number
}

interface Shape {
  shape: GeoJsonLineString
  length_m: number
}

interface HeadwayWindow {
  start_seconds: number
  end_seconds: number
  start_time: string
  end_time: string
  headway_s: number
}

function readShapes(files: Record<string, string>): Map<string, Shape> {
  const records = readTable(files, 'shapes.txt', SHAPE_COLUMNS)
  const pointsByShape = new Map<string, ShapePoint[]>()

  for (const record of records) {
    const shapeId = textValue(record.shape_id, 'Missing shape_id in shapes.txt')
    const seq = integerValue(
      record.shape_pt_sequence,
      `Bad shape point sequence in shape ${shapeId}`,
    )
    const lat = numberValue(record.shape_pt_lat, `Bad point in shape ${shapeId}`)
    const lon = numberValue(record.shape_pt_lon, `Bad point in shape ${shapeId}`)
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      throw new ImportError(`Bad point in shape ${shapeId}`)
    }

    const points = pointsByShape.get(shapeId)
    if (points === undefined) pointsByShape.set(shapeId, [{ seq, lat, lon }])
    else points.push({ seq, lat, lon })
  }

  const shapes = new Map<string, Shape>()
  for (const [shapeId, points] of pointsByShape) {
    points.sort((a, b) => a.seq - b.seq)
    for (let index = 1; index < points.length; index += 1) {
      const previous = points[index - 1]
      const current = points[index]
      if (previous === undefined || current === undefined) continue
      if (current.seq <= previous.seq) {
        throw new ImportError(`Bad shape point sequence in shape ${shapeId}`)
      }
    }
    if (points.length < 2) throw new ImportError(`Shape ${shapeId} has fewer than 2 points`)

    const coordinates: [number, number][] = []
    let length_m = 0
    for (const point of points) {
      const coordinate: [number, number] = [point.lon, point.lat]
      const previous = coordinates[coordinates.length - 1]
      if (previous !== undefined) length_m += haversineM(previous, coordinate)
      coordinates.push(coordinate)
    }

    shapes.set(shapeId, { shape: { type: 'LineString', coordinates }, length_m })
  }
  return shapes
}

function readRoutes(files: Record<string, string>): ImportRouteRow[] {
  const records = readTable(files, 'routes.txt', ROUTE_COLUMNS)
  const rows: ImportRouteRow[] = []
  const seen = new Set<string>()

  for (const record of records) {
    const id = textValue(record.route_id, 'Missing route_id in routes.txt')
    if (seen.has(id)) throw new ImportError(`Duplicate route ${id}`)
    seen.add(id)

    const shortName = textValue(record.route_short_name, `Missing route_short_name for route ${id}`)
    const nameLo = textValue(record.route_long_name, `Missing route_long_name for route ${id}`)
    const color = textValue(record.route_color, `Missing route_color for route ${id}`)
    if (!/^[0-9a-fA-F]{6}$/.test(color)) {
      throw new ImportError(`Bad route_color ${color} for route ${id}`)
    }

    rows.push({
      id,
      short_name: shortName,
      name_lo: nameLo,
      name_en: nameLo,
      color: color.toUpperCase(),
    })
  }
  return rows
}

function readStops(files: Record<string, string>): ImportStopRow[] {
  const records = readTable(files, 'stops.txt', STOP_COLUMNS)
  const rows: ImportStopRow[] = []
  const seen = new Set<string>()

  for (const record of records) {
    const id = textValue(record.stop_id, 'Missing stop_id in stops.txt')
    if (seen.has(id)) throw new ImportError(`Duplicate stop ${id}`)
    seen.add(id)

    const name = textValue(record.stop_name, `Missing stop_name for stop ${id}`)
    const lat = numberValue(record.stop_lat, `Bad location for stop ${id}`)
    const lon = numberValue(record.stop_lon, `Bad location for stop ${id}`)
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      throw new ImportError(`Bad location for stop ${id}`)
    }

    rows.push({ id, name_lo: name, name_en: name, lat, lon })
  }
  return rows
}

/**
 * Parses the GTFS subset plus `segment_times.csv` (see the handoff table).
 * `translations.txt` is optional: a missing English value falls back to Lao.
 */
export function parseGtfs(files: Record<string, string>): ImportRows {
  const routeRows = readRoutes(files)
  const routeIds = new Set(routeRows.map((route) => route.id))

  const stopRows = readStops(files)
  const stopIds = new Set(stopRows.map((stop) => stop.id))

  const shapes = readShapes(files)

  const tripRecords = readTable(files, 'trips.txt', TRIP_COLUMNS)
  const patternRows: ImportPatternRow[] = []
  const patternByTrip = new Map<string, ImportPatternRow>()
  const patternByTripId = new Map<string, string>()
  const patternIds = new Set<string>()

  for (const record of tripRecords) {
    const tripId = textValue(record.trip_id, 'Missing trip_id in trips.txt')
    if (patternByTripId.has(tripId)) throw new ImportError(`Duplicate trip ${tripId}`)

    const routeId = textValue(record.route_id, `Missing route_id for trip ${tripId}`)
    if (!routeIds.has(routeId)) throw new ImportError(`Unknown route ${routeId} in trip ${tripId}`)

    const direction = integerValue(
      record.direction_id,
      `Bad direction_id ${record.direction_id ?? ''} in trip ${tripId}`,
    )
    if (direction !== 0 && direction !== 1) {
      throw new ImportError(`Bad direction_id ${direction} in trip ${tripId}`)
    }

    const shapeId = textValue(record.shape_id, `Missing shape_id for trip ${tripId}`)
    const shape = shapes.get(shapeId)
    if (shape === undefined) throw new ImportError(`Unknown shape ${shapeId} in trip ${tripId}`)

    const id = `${routeId}-${direction}`
    if (patternIds.has(id)) throw new ImportError(`Duplicate pattern ${id}`)
    patternIds.add(id)

    const headsign = textValue(record.trip_headsign, `Missing trip_headsign for trip ${tripId}`)
    const pattern: ImportPatternRow = {
      id,
      route_id: routeId,
      direction,
      headsign_lo: headsign,
      headsign_en: headsign,
      shape: shape.shape,
      length_m: shape.length_m,
    }
    patternRows.push(pattern)
    patternByTrip.set(tripId, pattern)
    patternByTripId.set(tripId, id)
  }

  const stopTimeRecords = readTable(files, 'stop_times.txt', STOP_TIME_COLUMNS)
  const stopsByPattern = new Map<string, ImportPatternStopRow[]>()

  for (const record of stopTimeRecords) {
    const tripId = textValue(record.trip_id, 'Missing trip_id in stop_times.txt')
    const patternId = patternByTripId.get(tripId)
    if (patternId === undefined) {
      throw new ImportError(`Unknown trip ${tripId} in stop_times.txt`)
    }

    const seq = integerValue(record.stop_sequence, `Bad stop_sequence in pattern ${patternId}`)
    const stopId = textValue(record.stop_id, `Missing stop_id in pattern ${patternId}`)
    if (!stopIds.has(stopId))
      throw new ImportError(`Unknown stop ${stopId} in pattern ${patternId}`)

    const dist = numberValue(
      record.shape_dist_traveled,
      `Bad dist_m in pattern ${patternId} at seq ${seq}`,
    )

    const entries = stopsByPattern.get(patternId)
    const entry: ImportPatternStopRow = {
      pattern_id: patternId,
      seq,
      stop_id: stopId,
      dist_m: dist,
    }
    if (entries === undefined) stopsByPattern.set(patternId, [entry])
    else entries.push(entry)
  }

  const patternStopRows: ImportPatternStopRow[] = []
  for (const pattern of patternRows) {
    const entries = stopsByPattern.get(pattern.id) ?? []
    if (entries.length === 0) throw new ImportError(`Pattern ${pattern.id} has no stops`)
    entries.sort((a, b) => a.seq - b.seq)

    entries.forEach((entry, index) => {
      if (entry.seq !== index + 1) {
        throw new ImportError(`Sequence gap in pattern ${pattern.id} after ${index}`)
      }
      const previous = entries[index - 1]
      if (previous !== undefined && entry.dist_m <= previous.dist_m) {
        throw new ImportError(`Bad dist_m in pattern ${pattern.id} at seq ${entry.seq}`)
      }
      patternStopRows.push(entry)
    })
  }

  const frequencyRecords = readTable(files, 'frequencies.txt', FREQUENCY_COLUMNS)
  const windowsByPattern = new Map<string, HeadwayWindow[]>()

  for (const record of frequencyRecords) {
    const tripId = textValue(record.trip_id, 'Missing trip_id in frequencies.txt')
    const patternId = patternByTripId.get(tripId)
    if (patternId === undefined) {
      throw new ImportError(`Unknown trip ${tripId} in frequencies.txt`)
    }

    const start = clockValue(
      record.start_time ?? '',
      `Bad headway time ${record.start_time ?? ''} in pattern ${patternId}`,
    )
    const end = clockValue(
      record.end_time ?? '',
      `Bad headway time ${record.end_time ?? ''} in pattern ${patternId}`,
    )
    const headwayS = integerValue(
      record.headway_secs ?? '',
      `Bad headway_secs in pattern ${patternId}`,
    )
    if (headwayS <= 0) throw new ImportError(`Bad headway_secs in pattern ${patternId}`)
    if (end.seconds <= start.seconds) {
      throw new ImportError(`Bad headway window in pattern ${patternId}`)
    }

    const window: HeadwayWindow = {
      start_seconds: start.seconds,
      end_seconds: end.seconds,
      start_time: start.text,
      end_time: end.text,
      headway_s: headwayS,
    }
    const windows = windowsByPattern.get(patternId)
    if (windows === undefined) windowsByPattern.set(patternId, [window])
    else windows.push(window)
  }

  const headwayRows: ImportHeadwayRow[] = []
  for (const pattern of patternRows) {
    const windows = windowsByPattern.get(pattern.id)
    if (windows === undefined || windows.length === 0) {
      throw new ImportError(`Pattern ${pattern.id} has no headways`)
    }
    windows.sort((a, b) => a.start_seconds - b.start_seconds)

    for (let index = 1; index < windows.length; index += 1) {
      const previous = windows[index - 1]
      const current = windows[index]
      if (previous === undefined || current === undefined) continue
      if (current.start_seconds < previous.end_seconds) {
        throw new ImportError(`Overlapping headways in pattern ${pattern.id}`)
      }
    }

    for (const window of windows) {
      headwayRows.push({
        pattern_id: pattern.id,
        start_time: window.start_time,
        end_time: window.end_time,
        headway_s: window.headway_s,
      })
    }
  }

  const stopCountByPattern = new Map<string, number>()
  for (const row of patternStopRows) {
    stopCountByPattern.set(row.pattern_id, (stopCountByPattern.get(row.pattern_id) ?? 0) + 1)
  }

  const segmentRecords = readTable(files, 'segment_times.csv', SEGMENT_COLUMNS)
  const segmentRows: ImportSegmentTimeRow[] = []
  const seenSegments = new Set<string>()

  for (const record of segmentRecords) {
    const patternId = textValue(record.pattern_id, 'Missing pattern_id in segment_times.csv')
    const stopCount = stopCountByPattern.get(patternId)
    if (stopCount === undefined) {
      throw new ImportError(`Unknown pattern ${patternId} in segment_times.csv`)
    }

    const fromSeq = integerValue(record.from_seq ?? '', `Bad from_seq in pattern ${patternId}`)
    if (fromSeq < 1 || fromSeq > stopCount - 1) {
      throw new ImportError(`Bad from_seq ${fromSeq} in pattern ${patternId}`)
    }

    const hourBand = integerValue(record.hour_band ?? '', `Bad hour_band in pattern ${patternId}`)
    if (hourBand < 0 || hourBand > 23) {
      throw new ImportError(`Bad hour_band ${hourBand} in pattern ${patternId}`)
    }

    const dayType = record.day_type
    if (dayType !== 'weekday' && dayType !== 'weekend') {
      throw new ImportError(`Bad day_type ${dayType ?? ''} in pattern ${patternId}`)
    }

    const median = integerValue(record.median_s ?? '', `Bad median_s in pattern ${patternId}`)
    const p90 = integerValue(record.p90_s ?? '', `Bad p90_s in pattern ${patternId}`)
    const sampleCount = integerValue(
      record.sample_count ?? '',
      `Bad sample_count in pattern ${patternId}`,
    )
    if (median < 0 || sampleCount < 0) {
      throw new ImportError(`Bad median_s in pattern ${patternId} at from_seq ${fromSeq}`)
    }
    if (p90 < median)
      throw new ImportError(`Bad p90_s in pattern ${patternId} at from_seq ${fromSeq}`)

    const key = `${patternId}|${fromSeq}|${hourBand}|${dayType}`
    if (seenSegments.has(key)) {
      throw new ImportError(`Duplicate segment time in pattern ${patternId} at from_seq ${fromSeq}`)
    }
    seenSegments.add(key)

    segmentRows.push({
      pattern_id: patternId,
      from_seq: fromSeq,
      hour_band: hourBand,
      day_type: dayType,
      median_s: median,
      p90_s: p90,
      sample_count: sampleCount,
    })
  }

  applyTranslations(files, routeRows, stopRows, patternByTrip)

  return {
    routes: routeRows,
    patterns: patternRows,
    stops: stopRows,
    patternStops: patternStopRows,
    headways: headwayRows,
    segmentTimes: segmentRows,
  }
}

/** `translations.txt` is optional; only English names are used, with a Lao fallback. */
function applyTranslations(
  files: Record<string, string>,
  routeRows: ImportRouteRow[],
  stopRows: ImportStopRow[],
  patternByTrip: Map<string, ImportPatternRow>,
): void {
  const records = readTable(files, 'translations.txt', TRANSLATION_COLUMNS, false)
  if (records.length === 0) return

  const routesById = new Map(routeRows.map((route) => [route.id, route]))
  const stopsById = new Map(stopRows.map((stop) => [stop.id, stop]))

  for (const record of records) {
    if (record.language !== 'en') continue
    const translation = record.translation ?? ''
    if (translation === '') continue
    const recordId = record.record_id ?? ''

    if (record.table_name === 'routes' && record.field_name === 'route_long_name') {
      const route = routesById.get(recordId)
      if (route !== undefined) route.name_en = translation
      continue
    }
    if (record.table_name === 'stops' && record.field_name === 'stop_name') {
      const stop = stopsById.get(recordId)
      if (stop !== undefined) stop.name_en = translation
      continue
    }
    if (record.table_name === 'trips' && record.field_name === 'trip_headsign') {
      const pattern = patternByTrip.get(recordId)
      if (pattern !== undefined) pattern.headsign_en = translation
    }
  }
}

/**
 * Replaces the network tables in one transaction (ARR-D-21). Routes are
 * upserted because `alerts.route_id` references them; a route outside the
 * import that an alert still uses makes the import fail with no change.
 */
export async function writeImport(db: Db, rows: ImportRows): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(segmentTimes)
    await tx.delete(headways)
    await tx.delete(patternStops)
    await tx.delete(patterns)
    await tx.delete(stops)

    for (const route of rows.routes) {
      await tx
        .insert(routes)
        .values(route)
        .onConflictDoUpdate({
          target: routes.id,
          set: {
            short_name: route.short_name,
            name_lo: route.name_lo,
            name_en: route.name_en,
            color: route.color,
          },
        })
    }

    const kept = new Set(rows.routes.map((route) => route.id))
    const existing = await tx.select({ id: routes.id }).from(routes)
    const removed = existing.map((route) => route.id).filter((id) => !kept.has(id))

    if (removed.length > 0) {
      const [referenced] = await tx
        .select({ route_id: alerts.route_id })
        .from(alerts)
        .where(inArray(alerts.route_id, removed))
        .limit(1)
      if (referenced?.route_id !== undefined && referenced.route_id !== null) {
        throw new ImportError(`Route ${referenced.route_id} is referenced by an alert`)
      }
      await tx.delete(routes).where(inArray(routes.id, removed))
    }

    if (rows.stops.length > 0) {
      await tx.insert(stops).values(
        rows.stops.map((stop) => ({
          id: stop.id,
          name_lo: stop.name_lo,
          name_en: stop.name_en,
          location: { x: stop.lon, y: stop.lat },
          verified: false,
        })),
      )
    }
    if (rows.patterns.length > 0) await tx.insert(patterns).values(rows.patterns)
    if (rows.patternStops.length > 0) await tx.insert(patternStops).values(rows.patternStops)
    if (rows.headways.length > 0) await tx.insert(headways).values(rows.headways)
    if (rows.segmentTimes.length > 0) {
      const updatedAt = new Date()
      await tx
        .insert(segmentTimes)
        .values(rows.segmentTimes.map((row) => ({ ...row, updated_at: updatedAt })))
    }
  })
}
