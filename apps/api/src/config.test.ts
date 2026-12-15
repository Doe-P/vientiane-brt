import { describe, expect, test } from 'bun:test'
import { ConfigError, databaseUrlFromEnv, loadConfig } from './config'

const validEnv = {
  DATABASE_URL: 'postgres://brt:brt@localhost:5432/brt',
  CORS_ORIGIN: 'http://localhost:5173',
} as const

function messageOf(fn: () => unknown): string {
  try {
    fn()
  } catch (error) {
    expect(error).toBeInstanceOf(ConfigError)
    return (error as Error).message
  }
  throw new Error('expected loadConfig to throw')
}

describe('loadConfig', () => {
  test('applies defaults for PORT and NODE_ENV', () => {
    const config = loadConfig(validEnv)

    expect(config.env).toEqual({
      DATABASE_URL: validEnv.DATABASE_URL,
      PORT: 3000,
      CORS_ORIGIN: validEnv.CORS_ORIGIN,
      NODE_ENV: 'development',
      DEV_FAKE_VEHICLES: '',
    })
    expect(config.devFakeVehicles).toEqual([])
  })

  test('returns the ADR-0005 tuning values', () => {
    expect(loadConfig(validEnv).tuning).toEqual({
      liveMaxAgeS: 60,
      staleToScheduleS: 300,
      arrivalsPerDirection: 3,
      liveTickMs: 5000,
      patternArrivalsThrottleMs: 5000,
      wsMaxSubscriptions: 10,
      defaultSegmentS: 90,
    })
  })

  test('is frozen', () => {
    const config = loadConfig(validEnv)

    expect(Object.isFrozen(config)).toBe(true)
    expect(Object.isFrozen(config.env)).toBe(true)
    expect(Object.isFrozen(config.tuning)).toBe(true)
  })

  test('accepts explicit PORT and NODE_ENV', () => {
    const config = loadConfig({ ...validEnv, PORT: '8080', NODE_ENV: 'production' })

    expect(config.env.PORT).toBe(8080)
    expect(config.env.NODE_ENV).toBe('production')
  })

  test('names DATABASE_URL when it is missing', () => {
    expect(messageOf(() => loadConfig({ CORS_ORIGIN: validEnv.CORS_ORIGIN }))).toContain(
      'DATABASE_URL',
    )
  })

  test('names both required variables when both are missing', () => {
    const message = messageOf(() => loadConfig({}))

    expect(message).toContain('DATABASE_URL')
    expect(message).toContain('CORS_ORIGIN')
  })

  test('names PORT when it is not a number', () => {
    const message = messageOf(() => loadConfig({ ...validEnv, PORT: 'abc' }))

    expect(message).toBe('Missing or invalid env: PORT')
  })

  test('never includes the value of an environment variable', () => {
    const secret = 'postgres://user:super-secret@example.com:5432/db'
    const message = messageOf(() => loadConfig({ DATABASE_URL: secret }))

    expect(message).toContain('CORS_ORIGIN')
    expect(message).not.toContain(secret)
    expect(message).not.toContain('super-secret')
  })

  test('parses DEV_FAKE_VEHICLES into trimmed pattern ids', () => {
    const config = loadConfig({ ...validEnv, DEV_FAKE_VEHICLES: ' L1-0, L1-1 ,, ' })

    expect(config.env.DEV_FAKE_VEHICLES).toBe(' L1-0, L1-1 ,, ')
    expect(config.devFakeVehicles).toEqual(['L1-0', 'L1-1'])
  })

  test('defaults DEV_FAKE_VEHICLES to an empty list', () => {
    expect(loadConfig(validEnv).devFakeVehicles).toEqual([])
  })

  test('refuses DEV_FAKE_VEHICLES in production', () => {
    const message = messageOf(() =>
      loadConfig({ ...validEnv, NODE_ENV: 'production', DEV_FAKE_VEHICLES: 'L1-0' }),
    )

    expect(message).toBe('DEV_FAKE_VEHICLES is not allowed in production')
  })

  test('allows DEV_FAKE_VEHICLES outside production', () => {
    expect(() =>
      loadConfig({ ...validEnv, NODE_ENV: 'development', DEV_FAKE_VEHICLES: 'L1-0' }),
    ).not.toThrow()
  })
})

describe('databaseUrlFromEnv', () => {
  test('returns DATABASE_URL when it is set', () => {
    expect(databaseUrlFromEnv({ DATABASE_URL: 'postgres://brt:brt@localhost:5432/brt_t03' })).toBe(
      'postgres://brt:brt@localhost:5432/brt_t03',
    )
  })

  test('returns undefined when DATABASE_URL is unset', () => {
    expect(databaseUrlFromEnv({})).toBeUndefined()
  })

  test('returns undefined when DATABASE_URL is empty', () => {
    expect(databaseUrlFromEnv({ DATABASE_URL: '' })).toBeUndefined()
  })
})
