/**
 * Configuration for the web app (ADR-0005).
 *
 * This is the only web module that reads `import.meta.env`.
 */

export interface Config {
  readonly env: {
    readonly apiUrl: string
    readonly wsUrl: string
  }
  readonly pollFallbackMs: number
}

/** Thrown when a required Vite env var is missing or empty. Names only, never values. */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ConfigError'
  }
}

function required(env: Record<string, string | undefined>, key: string): string | undefined {
  const value = env[key]
  if (value === undefined || value === '') return undefined
  return value
}

/**
 * Validates an environment object and returns the frozen config.
 *
 * The error message lists the offending variable names and never their values.
 */
export function loadConfig(env: Record<string, string | undefined>): Config {
  const apiUrl = required(env, 'VITE_API_URL')
  const wsUrl = required(env, 'VITE_WS_URL')
  const missing = [
    apiUrl === undefined ? 'VITE_API_URL' : undefined,
    wsUrl === undefined ? 'VITE_WS_URL' : undefined,
  ].filter((name) => name !== undefined)

  if (apiUrl === undefined || wsUrl === undefined) {
    throw new ConfigError(`Missing or invalid env: ${missing.join(', ')}`)
  }

  return Object.freeze({
    env: Object.freeze({ apiUrl, wsUrl }),
    pollFallbackMs: 20000,
  })
}

let cached: Config | undefined

/** Loads the config from `import.meta.env` once and caches it. Nothing reads env at import time. */
export function getConfig(): Config {
  cached ??= loadConfig(import.meta.env)
  return cached
}
