import { describe, expect, test } from 'bun:test'
import { lineStringFromDriver, lineStringToDriver, type GeoJsonLineString } from './types'

const twoPoints: GeoJsonLineString = {
  type: 'LineString',
  coordinates: [
    [102.600001, 17.900002],
    [102.700003, 18.000004],
  ],
}

const fivePoints: GeoJsonLineString = {
  type: 'LineString',
  coordinates: [
    [102.6, 17.9],
    [102.61, 17.91],
    [102.62, 17.92],
    [102.63, 17.93],
    [102.64, 17.94],
  ],
}

describe('lineString custom type', () => {
  test('writes EWKT with the 4326 SRID', () => {
    expect(lineStringToDriver(twoPoints)).toBe(
      'SRID=4326;LINESTRING(102.600001 17.900002,102.700003 18.000004)',
    )
  })

  test('round-trips a 2-point line through the driver value', () => {
    expect(lineStringFromDriver(lineStringToDriver(twoPoints))).toEqual(twoPoints)
  })

  test('round-trips an n-point line through the driver value', () => {
    expect(lineStringFromDriver(lineStringToDriver(fivePoints))).toEqual(fivePoints)
  })

  test('reads hex EWKB, which is what PostGIS returns for a geometry column', () => {
    const ewkb =
      '0102000020E6100000020000006666666666A659406666666666E63140CDCCCCCCCCAC59400000000000003240'

    expect(lineStringFromDriver(ewkb)).toEqual({
      type: 'LineString',
      coordinates: [
        [102.6, 17.9],
        [102.7, 18],
      ],
    })
  })

  test('rejects a line with fewer than 2 points on write', () => {
    expect(() => lineStringToDriver({ type: 'LineString', coordinates: [[102.6, 17.9]] })).toThrow(
      'at least 2 points',
    )
  })

  test('rejects a driver value with fewer than 2 points', () => {
    expect(() => lineStringFromDriver('SRID=4326;LINESTRING(102.6 17.9)')).toThrow(
      'at least 2 points',
    )
  })

  test('rejects an unparsable driver value', () => {
    expect(() => lineStringFromDriver('not-a-geometry')).toThrow('Unsupported geometry value')
  })

  test('rejects a different SRID', () => {
    expect(() => lineStringFromDriver('SRID=3857;LINESTRING(1 2,3 4)')).toThrow('Unsupported SRID')
  })
})
