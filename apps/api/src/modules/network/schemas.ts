import { t } from 'elysia'
import { headwaySchema, hhmmSchema, lineStringSchema } from '../../lib/schemas'

/** Path id for `/patterns/:id` and `/stops/:id` (api-mapping.md). */
export const idParams = t.Object({
  id: t.String({ minLength: 1, maxLength: 64 }),
})

/**
 * Query for `GET /stops/nearby`.
 * Elysia coerces `t.Integer` query strings, so `limit` stays an integer.
 */
export const nearbyQuery = t.Object({
  lat: t.Numeric({ minimum: -90, maximum: 90 }),
  lon: t.Numeric({ minimum: -180, maximum: 180 }),
  limit: t.Optional(t.Integer({ minimum: 1, maximum: 10, default: 5 })),
})

const directionSchema = t.Union([t.Literal(0), t.Literal(1)])

const colorSchema = t.String({ pattern: '^#[0-9A-F]{6}$' })

const routePatternSchema = t.Object({
  id: t.String(),
  direction: directionSchema,
  headsign_lo: t.String(),
  headsign_en: t.String(),
})

const stopPatternSchema = t.Object({
  pattern_id: t.String(),
  seq: t.Integer(),
})

const stopDetailPatternSchema = t.Object({
  pattern_id: t.String(),
  seq: t.Integer(),
  direction: directionSchema,
  route_id: t.String(),
  headsign_lo: t.String(),
  headsign_en: t.String(),
})

const stopListItemSchema = t.Object({
  id: t.String(),
  name_lo: t.String(),
  name_en: t.String(),
  lat: t.Number(),
  lon: t.Number(),
  patterns: t.Array(stopPatternSchema),
})

const patternStopSchema = t.Object({
  id: t.String(),
  seq: t.Integer(),
  dist_m: t.Integer(),
  name_lo: t.String(),
  name_en: t.String(),
  lat: t.Number(),
  lon: t.Number(),
  typical_s: t.Integer({ minimum: 0 }),
})

export const routesResponse = t.Object({
  routes: t.Array(
    t.Object({
      id: t.String(),
      short_name: t.String(),
      name_lo: t.String(),
      name_en: t.String(),
      color: colorSchema,
      patterns: t.Array(routePatternSchema),
    }),
  ),
})

export const patternResponse = t.Object({
  id: t.String(),
  route_id: t.String(),
  direction: directionSchema,
  headsign_lo: t.String(),
  headsign_en: t.String(),
  length_m: t.Integer(),
  shape: lineStringSchema,
  stops: t.Array(patternStopSchema),
  typical_at: t.Object({
    hour_band: t.Integer({ minimum: 0, maximum: 23 }),
    day_type: t.Union([t.Literal('weekday'), t.Literal('weekend')]),
  }),
  service: t.Object({
    first: hhmmSchema,
    last: hhmmSchema,
  }),
  headways: t.Array(headwaySchema),
})

export const stopsResponse = t.Object({
  stops: t.Array(stopListItemSchema),
})

export const nearbyResponse = t.Object({
  stops: t.Array(
    t.Object({
      id: t.String(),
      name_lo: t.String(),
      name_en: t.String(),
      lat: t.Number(),
      lon: t.Number(),
      distance_m: t.Integer({ minimum: 0 }),
      patterns: t.Array(stopPatternSchema),
    }),
  ),
})

export const stopResponse = t.Object({
  id: t.String(),
  name_lo: t.String(),
  name_en: t.String(),
  lat: t.Number(),
  lon: t.Number(),
  patterns: t.Array(stopDetailPatternSchema),
})
