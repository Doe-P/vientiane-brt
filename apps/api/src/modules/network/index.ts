import { Elysia } from 'elysia'
import { NotFoundError } from '../../lib/errors'
import {
  idParams,
  nearbyQuery,
  nearbyResponse,
  patternResponse,
  routesResponse,
  stopResponse,
  stopsResponse,
} from './schemas'
import type { NetworkStore } from './service'

/** Cached network reads. Nearby is not cached: the answer depends on position. */
const CACHED = 'public, max-age=3600'

/**
 * Public routes (architecture.md §6): no guard.
 * `/stops/nearby` is registered before `/stops/:id` so `nearby` is never an id.
 */
export function networkModule(store: NetworkStore) {
  return new Elysia()
    .get(
      '/routes',
      ({ set }) => {
        set.headers['cache-control'] = CACHED
        return { routes: store.routes() }
      },
      { response: { 200: routesResponse } },
    )
    .get(
      '/patterns/:id',
      ({ params, set }) => {
        set.headers['cache-control'] = CACHED
        const pattern = store.pattern(params.id, new Date())
        if (pattern === null) throw new NotFoundError('Pattern not found')
        return pattern
      },
      { params: idParams, response: { 200: patternResponse } },
    )
    .get(
      '/stops',
      ({ set }) => {
        set.headers['cache-control'] = CACHED
        return { stops: store.stops() }
      },
      { response: { 200: stopsResponse } },
    )
    .get(
      '/stops/nearby',
      ({ query, set }) => {
        set.headers['cache-control'] = 'no-store'
        return {
          stops: store.nearby({ lat: query.lat, lon: query.lon }, query.limit ?? 5),
        }
      },
      { query: nearbyQuery, response: { 200: nearbyResponse } },
    )
    .get(
      '/stops/:id',
      ({ params, set }) => {
        set.headers['cache-control'] = CACHED
        const stop = store.stop(params.id)
        if (stop === null) throw new NotFoundError('Stop not found')
        return stop
      },
      { params: idParams, response: { 200: stopResponse } },
    )
}
