import { cors } from '@elysiajs/cors'
import { Elysia } from 'elysia'
import { ConfigError, getConfig, type Config } from './config'
import { getDb } from './db/client'
import { errorHandler } from './lib/errors'
import { fakeVehicles } from './live/fake'
import { LiveState } from './live/state'
import { type Diff, emptyDiff, recompute, startTick } from './live/tick'
import { alertsModule } from './modules/alerts'
import { AlertsService, dbAlertsSource } from './modules/alerts/service'
import { arrivalsModule } from './modules/arrivals'
import { ArrivalsService } from './modules/arrivals/service'
import { networkModule } from './modules/network'
import { loadNetwork, type NetPattern, NetworkStore, type Network } from './modules/network/service'

export interface AppDeps {
  network: NetworkStore
  alerts: AlertsService
  live: LiveState
  now: () => Date
}

/** Builds the app. Tests pass a config so they never need env vars. */
export function createApp(cfg: Config, deps: Partial<AppDeps> = {}) {
  const lazyDb = () => getDb()
  const network = deps.network ?? new NetworkStore()
  const alerts = deps.alerts ?? new AlertsService(dbAlertsSource(lazyDb))
  const live = deps.live ?? new LiveState()
  const now = deps.now ?? (() => new Date())
  const arrivals = new ArrivalsService(network, live, cfg.tuning, now)

  return new Elysia()
    .use(errorHandler)
    .use(cors({ origin: cfg.env.CORS_ORIGIN }))
    .group('/api/v1', (app) =>
      app
        .get('/health', () => ({ ok: true }))
        .use(networkModule(network))
        .use(arrivalsModule(arrivals))
        .use(alertsModule(alerts)),
    )
}

/** The type the web imports for Eden Treaty; never its runtime code. */
export type App = ReturnType<typeof createApp>

if (import.meta.main) {
  void main()
}

/** Resolves configured fake pattern ids; unknown ids warn once and are skipped. */
function fakePatterns(ids: readonly string[], network: Network): NetPattern[] {
  const patterns: NetPattern[] = []
  for (const id of ids) {
    const pattern = network.patternsById.get(id)
    if (pattern === undefined) {
      console.warn(`DEV_FAKE_VEHICLES: unknown pattern id ${id}`)
      continue
    }
    patterns.push(pattern)
  }
  return patterns
}

async function main(): Promise<void> {
  let databaseUrl = ''
  try {
    const cfg = getConfig()
    databaseUrl = cfg.env.DATABASE_URL
    const store = new NetworkStore(cfg.tuning.defaultSegmentS)
    await store.reload(() => loadNetwork(getDb()))

    const live = new LiveState()
    const startedAt = new Date()
    const fake = fakePatterns(cfg.devFakeVehicles, store.snapshot())

    const runTick = (): Diff => {
      const now = new Date()
      if (fake.length > 0) {
        for (const [patternId, vehicles] of fakeVehicles(fake, startedAt, now)) {
          live.setVehicles(patternId, vehicles)
        }
      }
      return recompute(store.snapshot(), live, now, cfg.tuning)
    }

    runTick()
    createApp(cfg, { network: store, live }).listen(cfg.env.PORT)
    console.log(`API listening on http://localhost:${cfg.env.PORT}`)

    startTick({
      intervalMs: cfg.tuning.liveTickMs,
      run: () => {
        try {
          return runTick()
        } catch (error) {
          const detail = error instanceof Error ? error.message : 'Unknown error'
          console.error('Live tick failed', detail)
          return emptyDiff()
        }
      },
    })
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
