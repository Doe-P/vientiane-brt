import { migrate } from 'drizzle-orm/bun-sql/migrator'
import { fileURLToPath } from 'node:url'
import { databaseUrlFromEnv } from '../config'
import { createDb } from './client'

/**
 * Applies `apps/api/drizzle` with Bun.sql (ADR-0001). `drizzle-kit migrate`
 * needs a separate `pg`/`postgres` driver, which ADR-0001 does not allow; the
 * Bun migrator is the same runner the smoke test uses.
 */
const url = databaseUrlFromEnv()

if (url === undefined) {
  console.error('DATABASE_URL is required to run migrations (pass it in the shell)')
  process.exit(1)
}

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url))

await migrate(createDb(url), { migrationsFolder })
console.log('Migrations applied')
