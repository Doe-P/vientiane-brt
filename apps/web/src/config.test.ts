import { describe, expect, test } from 'vitest'
import { ConfigError, loadConfig } from './config'

const validEnv = {
  VITE_API_URL: 'http://localhost:3000',
  VITE_WS_URL: 'ws://localhost:3000/ws',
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
  test('returns the api url, the socket url and the poll fallback', () => {
    const config = loadConfig(validEnv)

    expect(config.env).toEqual({
      apiUrl: validEnv.VITE_API_URL,
      wsUrl: validEnv.VITE_WS_URL,
    })
    expect(config.pollFallbackMs).toBe(20000)
  })

  test('is frozen', () => {
    const config = loadConfig(validEnv)

    expect(Object.isFrozen(config)).toBe(true)
    expect(Object.isFrozen(config.env)).toBe(true)
  })

  test('names VITE_API_URL when it is missing', () => {
    const message = messageOf(() => loadConfig({ VITE_WS_URL: validEnv.VITE_WS_URL }))

    expect(message).toBe('Missing or invalid env: VITE_API_URL')
    expect(message).not.toContain(validEnv.VITE_WS_URL)
  })

  test('names VITE_WS_URL when it is missing', () => {
    const message = messageOf(() => loadConfig({ VITE_API_URL: validEnv.VITE_API_URL }))

    expect(message).toBe('Missing or invalid env: VITE_WS_URL')
    expect(message).not.toContain(validEnv.VITE_API_URL)
  })

  test('names a variable when it is empty', () => {
    const secret = 'http://user:super-secret@example.com'
    const message = messageOf(() => loadConfig({ VITE_API_URL: '', VITE_WS_URL: secret }))

    expect(message).toBe('Missing or invalid env: VITE_API_URL')
    expect(message).not.toContain(secret)
    expect(message).not.toContain('super-secret')
  })

  test('names both variables when both are missing', () => {
    expect(messageOf(() => loadConfig({}))).toBe(
      'Missing or invalid env: VITE_API_URL, VITE_WS_URL',
    )
  })
})
