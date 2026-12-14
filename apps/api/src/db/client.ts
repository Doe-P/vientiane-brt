import { drizzle } from 'drizzle-orm/bun-sql'
import { getConfig } from '../config'
import * as schema from './schema'

/** Builds a Drizzle client for `url`. Nothing connects until a query runs. */
export function createDb(url: string) {
  return drizzle(url, { schema })
}

export type Db = ReturnType<typeof createDb>

let cached: Db | undefined

/** Lazily creates the process-wide client from the validated config. */
export function getDb(): Db {
  cached ??= createDb(getConfig().env.DATABASE_URL)
  return cached
}
