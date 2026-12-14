import { defineConfig } from 'drizzle-kit'
import { databaseUrlFromEnv } from './src/config'

/**
 * drizzle-kit entry point (ADR-0001). The URL comes from `config.ts`, the only
 * module that reads the environment; drizzle-kit itself must not need
 * `CORS_ORIGIN`, so it uses `databaseUrlFromEnv()` rather than `getConfig()`.
 */
const url = databaseUrlFromEnv()

if (url === undefined) {
  throw new Error('DATABASE_URL is required to generate or run migrations (pass it in the shell)')
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url },
})
