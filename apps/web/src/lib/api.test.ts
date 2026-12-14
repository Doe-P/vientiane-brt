import { describe, expect, test } from 'vitest'
import { errorCode } from './api'

describe('errorCode', () => {
  test('returns the API error code', () => {
    expect(errorCode({ value: { error: { code: 'NOT_FOUND', message: 'missing' } } })).toBe(
      'NOT_FOUND',
    )
  })

  test('returns NETWORK for a network error', () => {
    expect(errorCode(new TypeError('Failed to fetch'))).toBe('NETWORK')
    expect(errorCode({ value: new TypeError('Failed to fetch') })).toBe('NETWORK')
  })

  test('returns NETWORK for an unparsable or non-JSON body', () => {
    expect(errorCode({ value: '<html>not json</html>' })).toBe('NETWORK')
    expect(errorCode({ value: undefined })).toBe('NETWORK')
  })

  test('returns NETWORK for an unexpected shape', () => {
    expect(errorCode({ value: { error: { message: 'no code' } } })).toBe('NETWORK')
    expect(errorCode({ value: { ok: false } })).toBe('NETWORK')
    expect(errorCode({ value: { error: { code: 404 } } })).toBe('NETWORK')
  })

  test('returns NETWORK for null and undefined', () => {
    expect(errorCode(null)).toBe('NETWORK')
    expect(errorCode(undefined)).toBe('NETWORK')
  })
})
