import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inArray, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/bun-sql/migrator'
import { databaseUrlFromEnv } from '../../config'
import { createDb, type Db } from '../../db/client'
import { headways, patternStops, patterns, routes, segmentTimes, stops } from '../../db/schema'
import { parseGtfs, writeImport, type ImportRows } from './import'
import { loadNetwork, NetworkStore } from './service'

const url = databaseUrlFromEnv()
const migrationsFolder = fileURLToPath(new URL('../../../drizzle', import.meta.url))
const fixtureFolder = fileURLToPath(new URL('../../../fixtures/gtfs-line1', import.meta.url))

const fixtureRouteId = 'L1'
const fixturePatternIds = ['L1-0', 'L1-1'] as const
const fixtureStopIds = [
  ...Array.from({ length: 20 }, (_value, index) => `S${String(index + 1).padStart(2, '0')}`),
  'S99',
]

function fixtureFiles(): Record<string, string> {
  const files: Record<string, string> = {}
  for (const name of readdirSync(fixtureFolder)) {
    files[name] = readFileSync(join(fixtureFolder, name), 'utf8')
  }
  return files
}

interface Snapshot {
  routes: unknown[]
  patterns: unknown[]
  stops: unknown[]
  patternStops: unknown[]
  headways: unknown[]
  segmentTimes: unknown[]
}

/**
 * Imports the fixture folder into the DB in `DATABASE_URL` and checks the rows
 * and the network load. Skipped when `DATABASE_URL` is unset, same as the
 * migration smoke test.
 */
describe.skipIf(url === undefined)('GTFS import', () => {
  const databaseUrl = url ?? ''
  let db: Db
  let rows: ImportRows

  async function cleanup(): Promise<void> {
    await db.delete(segmentTimes).where(inArray(segmentTimes.pattern_id, [...fixturePatternIds]))
    await db.delete(headways).where(inArray(headways.pattern_id, [...fixturePatternIds]))
    await db.delete(patternStops).where(inArray(patternStops.pattern_id, [...fixturePatternIds]))
    await db.delete(patterns).where(inArray(patterns.id, [...fixturePatternIds]))
    await db.delete(stops).where(inArray(stops.id, fixtureStopIds))
    await db.delete(routes).where(inArray(routes.id, [fixtureRouteId]))
  }

  async function snapshot(): Promise<Snapshot> {
    return {
      routes: await db.select().from(routes).orderBy(routes.id),
      patterns: await db
        .select({
          id: patterns.id,
          route_id: patterns.route_id,
          direction: patterns.direction,
          headsign_lo: patterns.headsign_lo,
          headsign_en: patterns.headsign_en,
          length_m: patterns.length_m,
          shape: sql<string>`ST_AsGeoJSON(${patterns.shape})`.as('shape'),
        })
        .from(patterns)
        .orderBy(patterns.id),
      stops: await db
        .select({
          id: stops.id,
          name_lo: stops.name_lo,
          name_en: stops.name_en,
          lat: sql<number>`ST_Y(${stops.location})`.as('lat'),
          lon: sql<number>`ST_X(${stops.location})`.as('lon'),
          verified: stops.verified,
        })
        .from(stops)
        .orderBy(stops.id),
      patternStops: await db
        .select()
        .from(patternStops)
        .orderBy(patternStops.pattern_id, patternStops.seq),
      headways: await db
        .select({
          pattern_id: headways.pattern_id,
          start_time: sql<string>`to_char(${headways.start_time}, 'HH24:MI:SS')`.as('start_time'),
          end_time: sql<string>`to_char(${headways.end_time}, 'HH24:MI:SS')`.as('end_time'),
          headway_s: headways.headway_s,
        })
        .from(headways)
        .orderBy(headways.pattern_id, headways.start_time),
      segmentTimes: await db
        .select({
          pattern_id: segmentTimes.pattern_id,
          from_seq: segmentTimes.from_seq,
          hour_band: segmentTimes.hour_band,
          day_type: segmentTimes.day_type,
          median_s: segmentTimes.median_s,
          p90_s: segmentTimes.p90_s,
          sample_count: segmentTimes.sample_count,
        })
        .from(segmentTimes)
        .orderBy(
          segmentTimes.pattern_id,
          segmentTimes.from_seq,
          segmentTimes.hour_band,
          segmentTimes.day_type,
        ),
    }
  }

  beforeAll(async () => {
    db = createDb(databaseUrl)
    await migrate(db, { migrationsFolder })
    await cleanup()
    rows = parseGtfs(fixtureFiles())
    await writeImport(db, rows)
  })

  afterAll(async () => {
    if (!db) return
    await cleanup()
    await db.$client.close()
  })

  test('writes the fixture rows', async () => {
    const snapshotRows = await snapshot()

    expect(snapshotRows.routes).toHaveLength(1)
    expect(snapshotRows.patterns).toHaveLength(2)
    expect(snapshotRows.stops).toHaveLength(21)
    expect(snapshotRows.patternStops).toHaveLength(40)
    expect(snapshotRows.headways).toHaveLength(10)
    expect(snapshotRows.segmentTimes).toHaveLength(1216)
  })

  test('keeps the placeholder values the API reads', async () => {
    const [route] = await db.select().from(routes)
    expect(route).toEqual({
      id: 'L1',
      short_name: '1',
      name_lo: 'ສາຍ 1: ປະຕູໄຊ – ດົງໂດກ',
      name_en: 'Line 1: Patuxai – Dongdok',
      color: '1E88E5',
    })

    const [depot] = await db
      .select({ id: stops.id, verified: stops.verified })
      .from(stops)
      .where(inArray(stops.id, ['S99']))
    expect(depot).toEqual({ id: 'S99', verified: false })

    const [firstWindow] = await db
      .select({
        pattern_id: headways.pattern_id,
        start_time: sql<string>`to_char(${headways.start_time}, 'HH24:MI:SS')`.as('start_time'),
        end_time: sql<string>`to_char(${headways.end_time}, 'HH24:MI:SS')`.as('end_time'),
      })
      .from(headways)
      .orderBy(headways.pattern_id, headways.start_time)
      .limit(1)
    expect(firstWindow).toEqual({
      pattern_id: 'L1-0',
      start_time: '06:00:00',
      end_time: '07:00:00',
    })
  })

  test('importing twice gives the same rows', async () => {
    const before = await snapshot()

    await writeImport(db, rows)

    expect(await snapshot()).toEqual(before)
  })

  test('a failing import leaves the previous rows untouched', async () => {
    const before = await snapshot()
    const broken: ImportRows = {
      ...rows,
      headways: rows.headways.map((row, index) => (index === 0 ? { ...row, headway_s: 0 } : row)),
    }

    let failed = false
    try {
      await writeImport(db, broken)
    } catch {
      failed = true
    }

    expect(failed).toBe(true)
    expect(await snapshot()).toEqual(before)
  })

  test('the imported network loads, with S99 on no pattern', async () => {
    const store = new NetworkStore()
    await store.reload(() => loadNetwork(db))

    const line = store.routes().find((route) => route.id === 'L1')
    expect(line?.patterns.map((pattern) => pattern.id)).toEqual(['L1-0', 'L1-1'])
    expect(store.stop('S99')?.patterns).toEqual([])
    expect(
      store
        .stop('S01')
        ?.patterns.map((pattern) => pattern.pattern_id)
        .sort(),
    ).toEqual(['L1-0', 'L1-1'])
    expect(store.pattern('L1-0', new Date('2026-12-16T03:00:00.000Z'))?.service).toEqual({
      first: '06:00',
      last: '22:00',
    })
  })
})
