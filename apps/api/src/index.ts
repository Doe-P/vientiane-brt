import { cors } from '@elysiajs/cors'
import { Elysia } from 'elysia'
import { ConfigError, getConfig, type Config } from './config'
import { getDb } from './db/client'
import { errorHandler } from './lib/errors'
import { alertsModule } from './modules/alerts'
import { AlertsService, dbAlertsSource } from './modules/alerts/service'

export interface AppDeps {
  alerts: AlertsService
}

/** Builds the app. Tests pass a config so they never need env vars. */
export function createApp(cfg: Config, deps: Partial<AppDeps> = {}) {
  const lazyDb = () => getDb()
  const alerts = deps.alerts ?? new AlertsService(dbAlertsSource(lazyDb))

  return new Elysia()
    .use(errorHandler)
    .use(cors({ origin: cfg.env.CORS_ORIGIN }))
    .group('/api/v1', (app) => app.get('/health', () => ({ ok: true })).use(alertsModule(alerts)))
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
