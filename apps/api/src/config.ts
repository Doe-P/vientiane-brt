import { Value } from '@sinclair/typebox/value'
import { t } from 'elysia'

/**
 * Configuration for the API (ADR-0005).
 *
 * This is the only module that reads `Bun.env`; every other module imports
 * `getConfig()` or receives a `Config` from a factory.
 */

const configSchema = t.Object({
  DATABASE_URL: t.String({ minLength: 1 }),
  PORT: t.Integer({ minimum: 1, maximum: 65535, default: 3000 }),
  CORS_ORIGIN: t.String({ minLength: 1 }),
  NODE_ENV: t.Union([t.Literal('development'), t.Literal('test'), t.Literal('production')], {
    default: 'development',
  }),
  DEV_FAKE_VEHICLES: t.Optional(t.String()),
})

export type NodeEnv = 'development' | 'test' | 'production'

export interface Config {
  readonly env: {
    readonly DATABASE_URL: string
    readonly PORT: number
    readonly CORS_ORIGIN: string
    readonly NODE_ENV: NodeEnv
    /** Raw `DEV_FAKE_VEHICLES`, empty by default. */
    readonly DEV_FAKE_VEHICLES: string
  }
  /** Dev-only fake vehicle pattern ids (task ARR-T-07); empty by default. */
  readonly devFakeVehicles: readonly string[]
  readonly tuning: {
    readonly liveMaxAgeS: number
    readonly staleToScheduleS: number
    readonly arrivalsPerDirection: number
    readonly liveTickMs: number
    readonly patternArrivalsThrottleMs: number
    readonly wsMaxSubscriptions: number
    /** Seconds used when a segment time is missing. 90 s is about 500 m at 20 km/h. */
    readonly defaultSegmentS: number
  }
}

/** Thrown when the process environment is missing a required value or has a bad one. */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ConfigError'
  }
}

const tuning: Config['tuning'] = Object.freeze({
  liveMaxAgeS: 60,
  staleToScheduleS: 300,
  arrivalsPerDirection: 3,
  liveTickMs: 5000,
  patternArrivalsThrottleMs: 5000,
  wsMaxSubscriptions: 10,
  defaultSegmentS: 90,
})

const ENV_KEYS = ['DATABASE_URL', 'PORT', 'CORS_ORIGIN', 'NODE_ENV', 'DEV_FAKE_VEHICLES'] as const

function toCandidate(env: Record<string, string | undefined>): Record<string, unknown> {
  const candidate: Record<string, unknown> = {}

  for (const key of ENV_KEYS) {
    const raw = env[key]
    if (raw === undefined || raw === '') continue
    candidate[key] = key === 'PORT' ? Number(raw) : raw
  }

  return candidate
}

/** Comma-separated pattern ids, trimmed; empty entries are ignored. */
function parsePatternIds(value: string): string[] {
  return value
    .split(',')
    .map((patternId) => patternId.trim())
    .filter((patternId) => patternId !== '')
}

/**
 * Validates an environment object and returns the frozen config.
 *
 * The error message lists the offending variable names and never their values.
 */
export function loadConfig(env: Record<string, string | undefined>): Config {
  const candidate = Value.Default(configSchema, toCandidate(env))

  if (!Value.Check(configSchema, candidate)) {
    const errors = [...Value.Errors(configSchema, candidate)]
    const names = [
      ...new Set(
        errors.map((error) => error.path.split('/').filter(Boolean)[0]).filter((name) => !!name),
      ),
    ]
    throw new ConfigError(`Missing or invalid env: ${names.join(', ')}`)
  }

  const devFakeVehicles = parsePatternIds(candidate.DEV_FAKE_VEHICLES ?? '')

  if (candidate.NODE_ENV === 'production' && devFakeVehicles.length > 0) {
    throw new ConfigError('DEV_FAKE_VEHICLES is not allowed in production')
  }

  return Object.freeze({
    env: Object.freeze({
      DATABASE_URL: candidate.DATABASE_URL,
      PORT: candidate.PORT,
      CORS_ORIGIN: candidate.CORS_ORIGIN,
      NODE_ENV: candidate.NODE_ENV,
      DEV_FAKE_VEHICLES: candidate.DEV_FAKE_VEHICLES ?? '',
    }),
    devFakeVehicles: Object.freeze(devFakeVehicles),
    tuning,
  })
}

let cached: Config | undefined

/** Loads the config from `Bun.env` once and caches it. Nothing reads env at import time. */
export function getConfig(): Config {
  cached ??= loadConfig(Bun.env)
  return cached
}

/**
 * Reads `DATABASE_URL` for tooling that must not require the rest of the config
 * (`drizzle.config.ts`, the migration smoke test). Returns `undefined` when it is
 * unset or empty.
 *
 * `process.env` is used because drizzle-kit runs the config under Node, where
 * `Bun.env` does not exist. Bun exposes the same variable through `process.env`.
 */
export function databaseUrlFromEnv(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const url = env.DATABASE_URL
  return url === undefined || url === '' ? undefined : url
}
