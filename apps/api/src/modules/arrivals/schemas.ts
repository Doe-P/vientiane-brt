import { t } from 'elysia'
import { arrivalSchema } from '../../lib/schemas'

const directionSchema = t.Union([t.Literal(0), t.Literal(1)])
const vehicleSourceSchema = t.Union([t.Literal('live'), t.Literal('report')])
const isoDateTime = t.String({ format: 'date-time' })

const stopArrivalDirectionSchema = t.Object({
  pattern_id: t.String(),
  route_id: t.String(),
  direction: directionSchema,
  headsign_lo: t.String(),
  headsign_en: t.String(),
  arrivals: t.Array(arrivalSchema),
})

/** `GET /stops/:id/arrivals` (api-spec.md). */
export const stopArrivalsResponse = t.Object({
  stop_id: t.String(),
  updated_at: isoDateTime,
  in_service: t.Boolean(),
  service_starts_at: t.Nullable(isoDateTime),
  directions: t.Array(stopArrivalDirectionSchema),
})

/** `GET /patterns/:id/arrivals` (api-spec.md). */
export const patternArrivalsResponse = t.Object({
  pattern_id: t.String(),
  updated_at: isoDateTime,
  in_service: t.Boolean(),
  stops: t.Array(
    t.Object({
      stop_id: t.String(),
      seq: t.Integer(),
      next: t.Nullable(arrivalSchema),
    }),
  ),
})

const nextStopSchema = t.Object({
  stop_id: t.String(),
  seq: t.Integer(),
  eta_min_s: t.Integer({ minimum: 0 }),
  eta_max_s: t.Integer({ minimum: 0 }),
})

/** `GET /patterns/:id/vehicles` (api-spec.md). */
export const patternVehiclesResponse = t.Object({
  pattern_id: t.String(),
  updated_at: isoDateTime,
  vehicles: t.Array(
    t.Object({
      id: t.String(),
      source: vehicleSourceSchema,
      dist_m: t.Integer(),
      lat: t.Number(),
      lon: t.Number(),
      next_stop_seq: t.Nullable(t.Integer()),
      data_age_s: t.Integer({ minimum: 0 }),
      next_stops: t.Array(nextStopSchema),
    }),
  ),
})
