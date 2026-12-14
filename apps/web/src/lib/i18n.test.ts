import { describe, expect, test } from 'vitest'
import en from '../locales/en.json' with { type: 'json' }
import lo from '../locales/lo.json' with { type: 'json' }
import i18n from './i18n'

const BANNED = /eta|gtfs|pattern/i

function keyPaths(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return prefix === '' ? [] : [prefix]
  }

  return Object.entries(value).flatMap(([key, child]) =>
    keyPaths(child, prefix === '' ? key : `${prefix}.${key}`),
  )
}

function stringsOf(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return []
  return Object.values(value).flatMap((child) => stringsOf(child))
}

function leaves(value: unknown, prefix = ''): Array<[string, string]> {
  if (typeof value === 'string') return prefix === '' ? [] : [[prefix, value]]
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return []
  return Object.entries(value).flatMap(([key, child]) =>
    leaves(child, prefix === '' ? key : `${prefix}.${key}`),
  )
}

describe('i18n', () => {
  test('lo and en have the same key paths', () => {
    expect(keyPaths(lo).sort()).toEqual(keyPaths(en).sort())
  })

  test('no value contains ETA, GTFS or pattern', () => {
    const hits = [...stringsOf(lo), ...stringsOf(en)].filter((text) => BANNED.test(text))

    expect(hits).toEqual([])
  })

  test('the default language is lo', () => {
    expect(i18n.isInitialized).toBe(true)
    expect(i18n.language).toBe('lo')
  })

  test('resolves every copy key, including a string that also has a child', () => {
    for (const [path, text] of leaves(lo)) {
      expect(i18n.getResource('lo', 'translation', path)).toBe(text)
    }
    for (const [path, text] of leaves(en)) {
      expect(i18n.getResource('en', 'translation', path)).toBe(text)
    }
  })
})
