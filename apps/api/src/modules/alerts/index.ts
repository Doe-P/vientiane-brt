import { Elysia } from 'elysia'
import { alertsQuery, alertsResponse } from './schemas'
import type { AlertsService } from './service'

/** Public `GET /alerts`. A source failure reaches the global error handler. */
export function alertsModule(alerts: AlertsService) {
  return new Elysia({ name: 'alerts' }).get(
    '/alerts',
    async ({ query, set }) => {
      const body = { alerts: await alerts.active(query.route_id) }
      set.headers['cache-control'] = 'public, max-age=60'
      return body
    },
    {
      query: alertsQuery,
      response: alertsResponse,
    },
  )
}
