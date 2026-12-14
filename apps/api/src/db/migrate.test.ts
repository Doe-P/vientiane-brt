import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { SQL } from 'bun'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/bun-sql/migrator'
import { fileURLToPath } from 'node:url'
import { databaseUrlFromEnv } from '../config'
import { createDb, type Db } from './client'
import { patterns, routes, type Pattern } from './schema'

const url = databaseUrlFromEnv()
const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url))

const tables = [
  'routes',
  'patterns',
  'stops',
  'pattern_stops',
  'headways',
  'segment_times',
  'alerts',
] as const

const checkConstraints = [
  'patterns_direction_check',
  'headways_headway_s_check',
  'headways_time_check',
  'segment_times_day_type_check',
  'segment_times_p90_check',
] as const

const routeId = 't03_smoke_route'
const patternId = 't03_smoke_pattern'

/**
 * Runs the real migrations against the DB in `DATABASE_URL` and checks the
 * schema §4 produced. Skipped in CI and in a plain `bun run test`, because
 * neither sets `DATABASE_URL`.
 */
describe.skipIf(url === undefined)('network migrations', () => {
  const databaseUrl = url ?? ''
  let db: Db
  let client: SQL

  async function migrationCount(): Promise<number> {
    const [row] = await client<{ count: number }[]>`
      SELECT count(*)::int AS count FROM drizzle.__drizzle_migrations
    `
    return row?.count ?? 0
  }

  beforeAll(async () => {
    client = new SQL(databaseUrl)
    db = createDb(databaseUrl)
    await migrate(db, { migrationsFolder })
  })

  afterAll(async () => {
    if (!client) return

    await db.delete(patterns).where(eq(patterns.id, patternId))
    await db.delete(routes).where(eq(routes.id, routeId))
    await client.close()
  })

  test('creates the PostGIS extension', async () => {
    const rows = await client<{ extname: string }[]>`
      SELECT extname FROM pg_extension WHERE extname = 'postgis'
    `

    expect(rows).toHaveLength(1)
  })

  test('creates the 7 network tables', async () => {
    const rows = await client<{ table_name: string }[]>`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    `
    const names = new Set(rows.map((row) => row.table_name))

    for (const table of tables) expect(names.has(table)).toBe(true)
  })

  test('creates the CHECK constraints from §4', async () => {
    const rows = await client<{ conname: string }[]>`
      SELECT conname FROM pg_constraint WHERE contype = 'c'
    `
    const names = new Set(rows.map((row) => row.conname))

    for (const name of checkConstraints) expect(names.has(name)).toBe(true)
  })

  test('creates the GIST index on stops.location', async () => {
    const [row] = await client<{ indexdef: string }[]>`
      SELECT indexdef FROM pg_indexes
      WHERE schemaname = 'public' AND tablename = 'stops' AND indexname = 'stops_location_gist'
    `

    expect(row?.indexdef).toContain('USING gist')
  })

  test('creates the GIST index on patterns.shape', async () => {
    const [row] = await client<{ indexdef: string }[]>`
      SELECT indexdef FROM pg_indexes
      WHERE schemaname = 'public' AND tablename = 'patterns' AND indexname = 'patterns_shape_gist'
    `

    expect(row?.indexdef).toContain('USING gist')
  })

  test('creates the (stop_id) index on pattern_stops', async () => {
    const [row] = await client<{ indexdef: string }[]>`
      SELECT indexdef FROM pg_indexes
      WHERE schemaname = 'public' AND tablename = 'pattern_stops'
        AND indexname = 'pattern_stops_stop_id_idx'
    `

    expect(row?.indexdef).toContain('(stop_id)')
  })

  test('creates the (starts_at, ends_at) index on alerts', async () => {
    const [row] = await client<{ indexdef: string }[]>`
      SELECT indexdef FROM pg_indexes
      WHERE schemaname = 'public' AND tablename = 'alerts' AND indexname = 'alerts_starts_at_ends_at_idx'
    `

    expect(row?.indexdef).toContain('(starts_at, ends_at)')
  })

  test('a second migrate() changes nothing', async () => {
    const before = await migrationCount()

    await migrate(db, { migrationsFolder })

    expect(await migrationCount()).toBe(before)
  })

  test('round-trips a pattern shape through PostGIS', async () => {
    const shape: Pattern['shape'] = {
      type: 'LineString',
      coordinates: [
        [102.6, 17.9],
        [102.61, 17.91],
        [102.62, 17.92],
      ],
    }

    await db.delete(patterns).where(eq(patterns.id, patternId))
    await db.delete(routes).where(eq(routes.id, routeId))

    await db.insert(routes).values({
      id: routeId,
      short_name: 'T03',
      name_lo: 'ທົດສອບ',
      name_en: 'Smoke test',
      color: '112233',
    })
    await db.insert(patterns).values({
      id: patternId,
      route_id: routeId,
      direction: 0,
      headsign_lo: 'ທົດສອບ',
      headsign_en: 'Smoke test',
      shape,
      length_m: 1234.5,
    })

    const [row] = await db.select().from(patterns).where(eq(patterns.id, patternId))

    expect(row?.shape).toEqual(shape)
    expect(row?.length_m).toBeCloseTo(1234.5)

    await db.delete(patterns).where(eq(patterns.id, patternId))
    await db.delete(routes).where(eq(routes.id, routeId))
  })
})
