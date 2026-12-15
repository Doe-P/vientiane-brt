import { cors } from '@elysiajs/cors'
import { Elysia } from 'elysia'
import { ConfigError, getConfig, type Config } from './config'
import { getDb } from './db/client'
import { errorHandler } from './lib/errors'
import { alertsModule } from './modules/alerts'
import { AlertsService, dbAlertsSource } from './modules/alerts/service'
import { networkModule } from './modules/network'
import { loadNetwork, NetworkStore } from './modules/network/service'

export interface AppDeps {
  network: NetworkStore
  alerts: AlertsService
}

/** Builds the app. Tests pass a config so they never need env vars. */
export function createApp(cfg: Config, deps: Partial<AppDeps> = {}) {
  const lazyDb = () => getDb()
  const network = deps.network ?? new NetworkStore()
  const alerts = deps.alerts ?? new AlertsService(dbAlertsSource(lazyDb))

  return new Elysia()
    .use(errorHandler)
    .use(cors({ origin: cfg.env.CORS_ORIGIN }))
    .group('/api/v1', (app) =>
      app
        .get('/health', () => ({ ok: true }))
        .use(networkModule(network))
        .use(alertsModule(alerts)),
    )
}

/** The type the web imports for Eden Treaty; never its runtime code. */
export type App = ReturnType<typeof createApp>

if (import.meta.main) {
  void main()
}

async function main(): Promise<void> {
  let databaseUrl = ''
  try {
    const cfg = getConfig()
    databaseUrl = cfg.env.DATABASE_URL
    const store = new NetworkStore(cfg.tuning.defaultSegmentS)
    await store.reload(() => loadNetwork(getDb()))
    createApp(cfg, { network: store }).listen(cfg.env.PORT)
    console.log(`API listening on http://localhost:${cfg.env.PORT}`)
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(error.message)
      process.exit(1)
    }
    const detail = error instanceof Error ? error.message : 'Unknown error'
    console.error('Failed to load the network', redactUrl(detail, databaseUrl))
    process.exit(1)
  }
}

/** Drops the database URL so a connection error cannot print it. */
function redactUrl(detail: string, databaseUrl: string): string {
  const stripped = databaseUrl === '' ? detail : detail.replaceAll(databaseUrl, '')
  return stripped.replace(/postgres(?:ql)?:\/\/\S+/gi, '')
}
