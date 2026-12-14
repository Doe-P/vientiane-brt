import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  addSavedStop,
  getLanguage,
  getLastStop,
  getSavedStops,
  isInstallDismissed,
  removeSavedStop,
  setInstallDismissed,
  setLanguage,
  setLastStop,
} from './storage'

function throwingStorage(): Storage {
  const fail = (): never => {
    throw new Error('storage disabled')
  }
  return {
    get length() {
      return fail()
    },
    clear: fail,
    getItem: fail,
    key: fail,
    removeItem: fail,
    setItem: fail,
  }
}

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  test('language accepts only lo and en', () => {
    expect(getLanguage()).toBeNull()

    setLanguage('en')
    expect(localStorage.getItem('brt.lang')).toBe('en')
    expect(getLanguage()).toBe('en')

    setLanguage('lo')
    expect(getLanguage()).toBe('lo')

    localStorage.setItem('brt.lang', 'fr')
    expect(getLanguage()).toBeNull()

    localStorage.setItem('brt.lang', '')
    expect(getLanguage()).toBeNull()
  })

  test('last stop is null until one is stored', () => {
    expect(getLastStop()).toBeNull()

    setLastStop('stop-1')
    expect(localStorage.getItem('brt.lastStop')).toBe('stop-1')
    expect(getLastStop()).toBe('stop-1')

    setLastStop('')
    expect(getLastStop()).toBeNull()
  })

  test('saved stops add newest first, skip duplicates and remove', () => {
    expect(getSavedStops()).toEqual([])

    addSavedStop('a')
    addSavedStop('b')
    addSavedStop('a')

    expect(JSON.parse(localStorage.getItem('brt.savedStops') ?? '[]')).toEqual(['a', 'b'])
    expect(getSavedStops()).toEqual(['a', 'b'])

    removeSavedStop('b')
    expect(getSavedStops()).toEqual(['a'])

    removeSavedStop('missing')
    expect(getSavedStops()).toEqual(['a'])
  })

  test('saved stops read as an empty list for corrupt JSON or a wrong shape', () => {
    localStorage.setItem('brt.savedStops', '{')
    expect(getSavedStops()).toEqual([])

    localStorage.setItem('brt.savedStops', '{"a":1}')
    expect(getSavedStops()).toEqual([])

    localStorage.setItem('brt.savedStops', '[1,2]')
    expect(getSavedStops()).toEqual([])

    localStorage.setItem('brt.savedStops', '["ok", 1]')
    expect(getSavedStops()).toEqual([])

    localStorage.setItem('brt.savedStops', 'null')
    expect(getSavedStops()).toEqual([])

    addSavedStop('repaired')
    expect(getSavedStops()).toEqual(['repaired'])
  })

  test('install dismissal is false until it is set', () => {
    expect(isInstallDismissed()).toBe(false)

    localStorage.setItem('brt.installDismissed', '1')
    expect(isInstallDismissed()).toBe(false)

    setInstallDismissed()
    expect(localStorage.getItem('brt.installDismissed')).toBe('true')
    expect(isInstallDismissed()).toBe(true)
  })

  test('a throwing localStorage returns defaults and ignores writes', () => {
    vi.stubGlobal('localStorage', throwingStorage())

    expect(getLanguage()).toBeNull()
    expect(getLastStop()).toBeNull()
    expect(getSavedStops()).toEqual([])
    expect(isInstallDismissed()).toBe(false)

    expect(() => setLanguage('en')).not.toThrow()
    expect(() => setLastStop('stop-1')).not.toThrow()
    expect(() => addSavedStop('stop-1')).not.toThrow()
    expect(() => removeSavedStop('stop-1')).not.toThrow()
    expect(() => setInstallDismissed()).not.toThrow()

    expect(getLanguage()).toBeNull()
    expect(getSavedStops()).toEqual([])
    expect(isInstallDismissed()).toBe(false)
  })
})
