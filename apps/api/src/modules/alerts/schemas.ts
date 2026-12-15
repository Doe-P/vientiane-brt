import { t } from 'elysia'

export const alertSchema = t.Object({
  id: t.String(),
  route_id: t.Nullable(t.String()),
  title_lo: t.String(),
  title_en: t.String(),
  body_lo: t.String(),
  body_en: t.String(),
  starts_at: t.String({ format: 'date-time' }),
  ends_at: t.Nullable(t.String({ format: 'date-time' })),
})

export const alertsResponse = t.Object({
  alerts: t.Array(alertSchema),
})

export const alertsQuery = t.Object({
  route_id: t.Optional(t.String({ minLength: 1, maxLength: 64 })),
})
