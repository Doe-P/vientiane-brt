import { cors } from '@elysiajs/cors'
import { Elysia } from 'elysia'
import { ConfigError, getConfig, type Config } from './config'
import { errorHandler } from './lib/errors'

/** Builds the app. Tests pass a config so they never need env vars. */
export function createApp(cfg: Config) {
  return new Elysia()
    .use(errorHandler)
    .use(cors({ origin: cfg.env.CORS_ORIGIN }))
    .group('/api/v1', (app) => app.get('/health', () => ({ ok: true })))
}

/** The type the web imports for Eden Treaty; never its runtime code. */
export type App = ReturnType<typeof createApp>

if (import.meta.main) {
  try {
    const cfg = getConfig()
    createApp(cfg).listen(cfg.env.PORT)
    console.log(`API listening on http://localhost:${cfg.env.PORT}`)
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(error.message)
      process.exit(1)
    }
    throw error
  }
}
