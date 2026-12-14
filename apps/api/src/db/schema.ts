import { sql } from 'drizzle-orm'
import {
  bigserial,
  boolean,
  char,
  check,
  geometry,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  time,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core'
import { lineString } from './types'

/**
 * The 7 network tables of `docs/implementation/arrivals/architecture.md` §4.
 * The ride tables (`vehicles`, `reports`, `ride_sessions`, `pings`) come with
 * that feature and are not defined here.
 */

export const routes = pgTable('routes', {
  id: text('id').primaryKey(),
  short_name: varchar('short_name', { length: 16 }).notNull(),
  name_lo: text('name_lo').notNull(),
  name_en: text('name_en').notNull(),
  color: char('color', { length: 6 }).notNull(),
})

export const patterns = pgTable(
  'patterns',
  {
    id: text('id').primaryKey(),
    route_id: text('route_id')
      .notNull()
      .references(() => routes.id),
    direction: smallint('direction').notNull(),
    headsign_lo: text('headsign_lo').notNull(),
    headsign_en: text('headsign_en').notNull(),
    shape: lineString('shape').notNull(),
    length_m: real('length_m').notNull(),
  },
  (table) => [
    check('patterns_direction_check', sql`${table.direction} in (0, 1)`),
    index('patterns_shape_gist').using('gist', table.shape),
  ],
)

export const stops = pgTable(
  'stops',
  {
    id: text('id').primaryKey(),
    name_lo: text('name_lo').notNull(),
    name_en: text('name_en').notNull(),
    // drizzle-kit drops the type and SRID when it generates SQL, so the migration carries geometry(Point,4326) by hand; check the generated SQL whenever this column changes.
    location: geometry('location', { type: 'point', mode: 'xy', srid: 4326 }).notNull(),
    verified: boolean('verified').notNull(),
  },
  (table) => [index('stops_location_gist').using('gist', table.location)],
)

export const patternStops = pgTable(
  'pattern_stops',
  {
    pattern_id: text('pattern_id')
      .notNull()
      .references(() => patterns.id),
    seq: smallint('seq').notNull(),
    stop_id: text('stop_id')
      .notNull()
      .references(() => stops.id),
    dist_m: real('dist_m').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.pattern_id, table.seq] }),
    index('pattern_stops_stop_id_idx').on(table.stop_id),
  ],
)

export const headways = pgTable(
  'headways',
  {
    pattern_id: text('pattern_id')
      .notNull()
      .references(() => patterns.id),
    start_time: time('start_time').notNull(),
    end_time: time('end_time').notNull(),
    headway_s: integer('headway_s').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.pattern_id, table.start_time] }),
    check('headways_headway_s_check', sql`${table.headway_s} > 0`),
    check('headways_time_check', sql`${table.end_time} > ${table.start_time}`),
  ],
)

export const segmentTimes = pgTable(
  'segment_times',
  {
    pattern_id: text('pattern_id')
      .notNull()
      .references(() => patterns.id),
    from_seq: smallint('from_seq').notNull(),
    hour_band: smallint('hour_band').notNull(),
    day_type: text('day_type').notNull(),
    median_s: integer('median_s').notNull(),
    p90_s: integer('p90_s').notNull(),
    sample_count: integer('sample_count').notNull(),
    updated_at: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.pattern_id, table.from_seq, table.hour_band, table.day_type] }),
    check('segment_times_day_type_check', sql`${table.day_type} in ('weekday', 'weekend')`),
    check('segment_times_p90_check', sql`${table.p90_s} >= ${table.median_s}`),
  ],
)

export const alerts = pgTable(
  'alerts',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    route_id: text('route_id').references(() => routes.id),
    title_lo: text('title_lo').notNull(),
    title_en: text('title_en').notNull(),
    body_lo: text('body_lo').notNull(),
    body_en: text('body_en').notNull(),
    starts_at: timestamp('starts_at', { withTimezone: true }).notNull(),
    ends_at: timestamp('ends_at', { withTimezone: true }),
    created_at: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('alerts_starts_at_ends_at_idx').on(table.starts_at, table.ends_at)],
)

export type Route = typeof routes.$inferSelect
export type Pattern = typeof patterns.$inferSelect
export type Stop = typeof stops.$inferSelect
export type PatternStop = typeof patternStops.$inferSelect
export type Headway = typeof headways.$inferSelect
export type SegmentTime = typeof segmentTimes.$inferSelect
export type Alert = typeof alerts.$inferSelect
