import { Elysia } from 'elysia'
import { idParams } from '../network/schemas'
import { patternArrivalsResponse, patternVehiclesResponse, stopArrivalsResponse } from './schemas'
import type { ArrivalsService } from './service'

/** Public reads answered from live memory; never cached (api-spec.md). */
const NO_STORE = 'no-store'

/** Public routes (architecture.md §6): no guard. */
export function arrivalsModule(arrivals: ArrivalsService) {
  return new Elysia({ name: 'arrivals' })
    .get(
      '/stops/:id/arrivals',
      ({ params, set }) => {
        set.headers['cache-control'] = NO_STORE
        return arrivals.stopArrivals(params.id)
      },
      { params: idParams, response: { 200: stopArrivalsResponse } },
    )
    .get(
      '/patterns/:id/arrivals',
      ({ params, set }) => {
        set.headers['cache-control'] = NO_STORE
        return arrivals.patternArrivals(params.id)
      },
      { params: idParams, response: { 200: patternArrivalsResponse } },
    )
    .get(
      '/patterns/:id/vehicles',
      ({ params, set }) => {
        set.headers['cache-control'] = NO_STORE
        return arrivals.patternVehicles(params.id)
      },
      { params: idParams, response: { 200: patternVehiclesResponse } },
    )
}
