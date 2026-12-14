import { customType } from 'drizzle-orm/pg-core'

/**
 * GeoJSON LineString as the API works with it. Coordinates are `[lon, lat]`
 * pairs in WGS84 (SRID 4326), the same order PostGIS and GeoJSON use.
 */
export interface GeoJsonLineString {
  type: 'LineString'
  coordinates: [number, number][]
}

const SRID = 4326

function coordinateAt(value: unknown, index: number): [number, number] {
  if (!Array.isArray(value) || value.length < 2) {
    throw new Error(`LineString coordinate ${index} must be a [lon, lat] pair`)
  }

  const tuple: unknown[] = value
  const lon = tuple[0]
  const lat = tuple[1]

  if (
    typeof lon !== 'number' ||
    typeof lat !== 'number' ||
    !Number.isFinite(lon) ||
    !Number.isFinite(lat)
  ) {
    throw new Error(`LineString coordinate ${index} must be two finite numbers`)
  }

  return [lon, lat]
}

/**
 * Converts a GeoJSON LineString to the EWKT string PostGIS accepts.
 * Numbers are written with `String()` so a read-back parses the same doubles.
 */
export function lineStringToDriver(value: GeoJsonLineString): string {
  if (value.type !== 'LineString') {
    throw new Error(`Expected a LineString, got ${String(value.type)}`)
  }

  if (!Array.isArray(value.coordinates) || value.coordinates.length < 2) {
    throw new Error('A LineString needs at least 2 points')
  }

  const points = value.coordinates.map((coordinate, index) => coordinateAt(coordinate, index))
  const body = points.map(([lon, lat]) => `${lon} ${lat}`).join(',')

  return `SRID=${SRID};LINESTRING(${body})`
}

const HEX_VALUE = /^[0-9a-f]+$/i

/**
 * Parses what Postgres sends for a `geometry` column. PostGIS returns hex EWKB
 * by default, so both EWKB and EWKT/WKT are accepted: the smoke test reads
 * EWKB from the database, while the unit tests round-trip EWKT.
 */
export function lineStringFromDriver(value: string): GeoJsonLineString {
  const trimmed = value.trim()

  if (trimmed === '') throw new Error('Cannot parse an empty geometry value')
  if (HEX_VALUE.test(trimmed) && trimmed.length % 2 === 0) return parseEwkb(trimmed)
  return parseEwkt(trimmed)
}

const EWKT_LINESTRING = /^(?:SRID=(\d+);)?\s*LINESTRING\s*(?:ZM|Z|M)?\s*\(([^)]*)\)$/i

function parseEwkt(value: string): GeoJsonLineString {
  const match = EWKT_LINESTRING.exec(value)

  if (!match) throw new Error(`Unsupported geometry value: ${value}`)

  const srid = match[1]
  if (srid !== undefined && Number(srid) !== SRID) {
    throw new Error(`Unsupported SRID ${srid}; expected ${SRID}`)
  }

  const body = match[2]?.trim() ?? ''
  if (body === '') throw new Error('A LineString needs at least 2 points')

  const coordinates = body.split(',').map((tuple, index) => {
    const parts = tuple.trim().split(/\s+/)

    if (parts.length < 2) {
      throw new Error(`LineString coordinate ${index} must be a [lon, lat] pair`)
    }

    return coordinateAt([Number(parts[0]), Number(parts[1])], index)
  })

  if (coordinates.length < 2) throw new Error('A LineString needs at least 2 points')

  return { type: 'LineString', coordinates }
}

function parseEwkb(hex: string): GeoJsonLineString {
  const bytes = new Uint8Array(hex.length / 2)

  for (let index = 0; index < bytes.length; index += 1) {
    const byte = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16)
    if (!Number.isInteger(byte)) throw new Error('Invalid hex EWKB value')
    bytes[index] = byte
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

  if (view.byteLength < 9) throw new Error('Invalid EWKB value: too short')

  const byteOrder = view.getUint8(0)
  if (byteOrder !== 0 && byteOrder !== 1) throw new Error('Invalid EWKB value: bad byte order')

  const littleEndian = byteOrder === 1
  let offset = 1

  const rawType = view.getUint32(offset, littleEndian)
  offset += 4

  const hasZ = (rawType & 0x80000000) !== 0
  const hasM = (rawType & 0x40000000) !== 0
  const hasSrid = (rawType & 0x20000000) !== 0
  const geometryType = rawType & 0x1fffffff

  if (geometryType !== 2) {
    throw new Error(`Unsupported geometry type ${geometryType}; expected a LineString`)
  }

  if (hasSrid) {
    if (offset + 4 > view.byteLength) throw new Error('Invalid EWKB value: truncated SRID')
    const srid = view.getUint32(offset, littleEndian)
    offset += 4

    if (srid !== SRID) throw new Error(`Unsupported SRID ${srid}; expected ${SRID}`)
  }

  if (offset + 4 > view.byteLength) throw new Error('Invalid EWKB value: missing point count')
  const pointCount = view.getUint32(offset, littleEndian)
  offset += 4

  if (pointCount < 2) throw new Error('A LineString needs at least 2 points')

  const dimensions = 2 + (hasZ ? 1 : 0) + (hasM ? 1 : 0)
  const coordinates: [number, number][] = []

  for (let index = 0; index < pointCount; index += 1) {
    if (offset + 8 * dimensions > view.byteLength) {
      throw new Error('Invalid EWKB value: truncated coordinates')
    }

    const lon = view.getFloat64(offset, littleEndian)
    offset += 8
    const lat = view.getFloat64(offset, littleEndian)
    offset += 8

    // Z and M values are not part of the app type; skip them.
    offset += 8 * (dimensions - 2)

    if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
      throw new Error('Invalid EWKB value: non-finite coordinate')
    }

    coordinates.push([lon, lat])
  }

  return { type: 'LineString', coordinates }
}

/**
 * `geometry(LineString,4326)` column. The app side is GeoJSON; the driver side
 * is EWKT on write and hex EWKB on read (see `lineStringFromDriver`).
 */
export const lineString = customType<{
  data: GeoJsonLineString
  driverData: string
}>({
  dataType() {
    return `geometry(LineString,${SRID})`
  },
  toDriver(value) {
    return lineStringToDriver(value)
  },
  fromDriver(value) {
    return lineStringFromDriver(value)
  },
})
