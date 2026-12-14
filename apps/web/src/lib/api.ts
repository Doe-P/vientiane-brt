import { treaty } from '@elysiajs/eden'
import type { App } from '@vientiane-brt/api'
import { getConfig } from '../config'

export function createApi(baseUrl: string) {
  return treaty<App>(baseUrl)
}

type ApiClient = ReturnType<typeof createApi>

let cached: ApiClient | undefined

/** The Eden client for `getConfig().env.apiUrl`, created once. */
export function getApi(): ApiClient {
  cached ??= createApi(getConfig().env.apiUrl)
  return cached
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Reads an ADR-0003 `error.code` from an Eden error (`error.value`).
 * A network failure, a non-JSON body, or any other shape is `NETWORK`.
 */
export function errorCode(error: unknown): string {
  if (!isRecord(error)) return 'NETWORK'

  const body = error.value
  if (!isRecord(body)) return 'NETWORK'

  const inner = body.error
  if (!isRecord(inner)) return 'NETWORK'

  const code = inner.code
  if (typeof code !== 'string') return 'NETWORK'

  return code
}
