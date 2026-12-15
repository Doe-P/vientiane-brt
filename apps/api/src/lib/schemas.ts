import { t } from 'elysia'

/** `HH:MM` in 24-hour form, matching the shared `Headway` times. */
export const hhmmSchema = t.String({ pattern: '^([01][0-9]|2[0-3]):[0-5][0-9]$' })

/** GeoJSON LineString. Coordinates are `[lon, lat]` pairs (api-spec.md). */
export const lineStringSchema = t.Object({
  type: t.Literal('LineString'),
  coordinates: t.Array(t.Tuple([t.Number(), t.Number()]), { minItems: 2 }),
})

/** One headway window from the timetable. */
export const headwaySchema = t.Object({
  start_time: hhmmSchema,
  end_time: hhmmSchema,
  headway_s: t.Integer({ minimum: 1 }),
})

/** Shared `Arrival` object (api-spec.md, api-mapping.md → `lib/schemas.ts`). */
export const arrivalSchema = t.Object({
  source: t.Union([t.Literal('live'), t.Literal('report'), t.Literal('schedule')]),
  eta_s: t.Integer({ minimum: 0 }),
  eta_min_s: t.Integer({ minimum: 0 }),
  eta_max_s: t.Integer({ minimum: 0 }),
  headway_s: t.Nullable(t.Integer({ minimum: 1 })),
  vehicle_id: t.Nullable(t.String()),
  data_age_s: t.Nullable(t.Integer({ minimum: 0 })),
})
