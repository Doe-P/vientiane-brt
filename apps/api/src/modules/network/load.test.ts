import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/bun-sql/migrator'
import { fileURLToPath } from 'node:url'
import { databaseUrlFromEnv } from '../../config'
import { createDb, type Db } from '../../db/client'
import { buildNetwork, loadNetwork, type Network } from './service'

const url = databaseUrlFromEnv()
const migrationsFolder = fileURLToPath(new URL('../../../drizzle', import.meta.url))

const routeId = 't06_route'
const p0 = 't06_p0'
const p1 = 't06_p1'
const s1 = 't06_s1'
const s2 = 't06_s2'
const s3 = 't06_s3'

const shape0 = {
  type: 'LineString',
  coordinates: [
    [102.61, 17.96],
    [102.62, 17.97],
  ],
}
const shape1 = {
  type: 'LineString',
  coordinates: [
    [102.7, 17.9],
    [102.71, 17.91],
  ],
}

/**
 * Loads a two-direction fixture through PostGIS and checks the built network.
 * Skipped when `DATABASE_URL` is unset, same as the migration smoke test.
 */
describe.skipIf(url === undefined)('loadNetwork', () => {
  const databaseUrl = url ?? ''
  let db: Db
  let network: Network

  async function cleanup(): Promise<void> {
    await db.execute(sql`DELETE FROM segment_times WHERE pattern_id = ${p0} OR pattern_id = ${p1}`)
    await db.execute(sql`DELETE FROM headways WHERE pattern_id = ${p0} OR pattern_id = ${p1}`)
    await db.execute(sql`DELETE FROM pattern_stops WHERE pattern_id = ${p0} OR pattern_id = ${p1}`)
    await db.execute(sql`DELETE FROM patterns WHERE id = ${p0} OR id = ${p1}`)
    await db.execute(sql`DELETE FROM stops WHERE id = ${s1} OR id = ${s2} OR id = ${s3}`)
    await db.execute(sql`DELETE FROM routes WHERE id = ${routeId}`)
  }

  beforeAll(async () => {
    db = createDb(databaseUrl)
    await migrate(db, { migrationsFolder })
    await cleanup()

    await db.execute(sql`
      INSERT INTO routes (id, short_name, name_lo, name_en, color)
      VALUES (${routeId}, 'T6', ${'ທົດສອບ'}, 'Load test', '1e88e5')
    `)
    await db.execute(sql`
      INSERT INTO stops (id, name_lo, name_en, location, verified)
      VALUES
        (${s1}, ${'ປ້າຍ 1'}, 'Stop 1', ST_SetSRID(ST_MakePoint(${102.61}, ${17.96}), 4326), false),
        (${s2}, ${'ປ້າຍ 2'}, 'Stop 2', ST_SetSRID(ST_MakePoint(${102.634}, ${17.975}), 4326), false),
        (${s3}, ${'ປ້າຍ 3'}, 'Stop 3', ST_SetSRID(ST_MakePoint(${102.7}, ${17.9}), 4326), false)
    `)
    await db.execute(sql`
      INSERT INTO patterns (id, route_id, direction, headsign_lo, headsign_en, shape, length_m)
      VALUES
        (
          ${p0}, ${routeId}, 0, ${'ທິດ 0'}, 'Direction 0',
          ST_SetSRID(ST_GeomFromGeoJSON(${JSON.stringify(shape0)}), 4326),
          1500.6
        ),
        (
          ${p1}, ${routeId}, 1, ${'ທິດ 1'}, 'Direction 1',
          ST_SetSRID(ST_GeomFromGeoJSON(${JSON.stringify(shape1)}), 4326),
          900
        )
    `)
    await db.execute(sql`
      INSERT INTO pattern_stops (pattern_id, seq, stop_id, dist_m)
      VALUES
        (${p0}, 2, ${s2}, 500.4),
        (${p0}, 1, ${s1}, 0),
        (${p1}, 2, ${s3}, 400),
        (${p1}, 1, ${s2}, 0)
    `)
    await db.execute(sql`
      INSERT INTO headways (pattern_id, start_time, end_time, headway_s)
      VALUES
        (${p0}, '06:05:00', '09:10:00', 300),
        (${p1}, '07:00:00', '21:40:00', 480)
    `)
    await db.execute(sql`
      INSERT INTO segment_times (
        pattern_id, from_seq, hour_band, day_type, median_s, p90_s, sample_count, updated_at
      )
      VALUES (${p0}, 1, 10, 'weekday', 80, 100, 4, now())
    `)

    network = buildNetwork(await loadNetwork(db))
  })

  afterAll(async () => {
    if (!db) return
    await cleanup()
    await db.$client.close()
  })

  test('parses both pattern shapes from ST_AsGeoJSON', () => {
    const outbound = network.patternsById.get(p0)
    const inbound = network.patternsById.get(p1)

    expect(outbound?.shape.type).toBe('LineString')
    expect(outbound?.shape.coordinates[0]?.[0]).toBeCloseTo(102.61)
    expect(outbound?.shape.coordinates[0]?.[1]).toBeCloseTo(17.96)
    expect(outbound?.shape.coordinates[1]?.[0]).toBeCloseTo(102.62)
    expect(outbound?.shape.coordinates[1]?.[1]).toBeCloseTo(17.97)
    expect(inbound?.shape.coordinates[0]?.[0]).toBeCloseTo(102.7)
    expect(inbound?.shape.coordinates[0]?.[1]).toBeCloseTo(17.9)
    expect(outbound?.direction).toBe(0)
    expect(inbound?.direction).toBe(1)
  })

  test('reads lat and lon from the point', () => {
    const shared = network.stopsById.get(s2)

    expect(shared?.lat).toBeCloseTo(17.975)
    expect(shared?.lon).toBeCloseTo(102.634)
    expect(shared?.name_lo).toBe('ປ້າຍ 2')
    expect(shared?.name_en).toBe('Stop 2')
  })

  test('orders stops by seq when the rows were inserted out of order', () => {
    expect(network.patternsById.get(p0)?.stops.map((stop) => stop.stop_id)).toEqual([s1, s2])
    expect(network.patternsById.get(p1)?.stops.map((stop) => stop.stop_id)).toEqual([s2, s3])
    expect(network.stopsById.get(s2)?.patterns).toEqual([
      { pattern_id: p0, seq: 2 },
      { pattern_id: p1, seq: 1 },
    ])
  })

  test('formats headways as HH:MM and keeps segment medians', () => {
    expect(network.patternsById.get(p0)?.headways).toEqual([
      { start_time: '06:05', end_time: '09:10', headway_s: 300 },
    ])
    expect(network.patternsById.get(p1)?.headways).toEqual([
      { start_time: '07:00', end_time: '21:40', headway_s: 480 },
    ])
    expect(network.patternsById.get(p0)?.segments.get('10|weekday|1')).toEqual({
      median_s: 80,
      p90_s: 100,
    })
  })
})
