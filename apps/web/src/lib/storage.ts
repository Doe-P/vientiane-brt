/**
 * Device storage for language, the last stop, saved stops and the install card.
 * Every key is prefixed `brt.`. Reads and writes never throw: corrupt JSON, a
 * wrong shape, or a missing or throwing `localStorage` returns the default.
 */

export const LOCALES = ['lo', 'en'] as const

export type Locale = (typeof LOCALES)[number]

const KEYS = {
  language: 'brt.lang',
  lastStop: 'brt.lastStop',
  savedStops: 'brt.savedStops',
  installDismissed: 'brt.installDismissed',
} as const

const INSTALL_DISMISSED = 'true'

/** `undefined` means the read threw. `null` means the key is absent. */
function readRaw(key: string): string | null | undefined {
  try {
    return localStorage.getItem(key)
  } catch {
    return undefined
  }
}

function writeRaw(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Safari private mode and disabled storage must not break the page.
  }
}

function isLocale(value: string | null | undefined): value is Locale {
  return LOCALES.some((locale) => locale === value)
}

export function getLanguage(): Locale | null {
  const value = readRaw(KEYS.language)
  return isLocale(value) ? value : null
}

export function setLanguage(locale: Locale): void {
  writeRaw(KEYS.language, locale)
}

export function getLastStop(): string | null {
  const value = readRaw(KEYS.lastStop)
  if (value === undefined || value === null || value === '') return null
  return value
}

export function setLastStop(id: string): void {
  writeRaw(KEYS.lastStop, id)
}

function parseStops(raw: string | null): string[] {
  if (raw === null) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) return []
    return parsed
  } catch {
    return []
  }
}

export function getSavedStops(): string[] {
  const raw = readRaw(KEYS.savedStops)
  if (raw === undefined) return []
  return parseStops(raw)
}

function updateSavedStops(update: (current: string[]) => string[]): void {
  const raw = readRaw(KEYS.savedStops)
  if (raw === undefined) return
  writeRaw(KEYS.savedStops, JSON.stringify(update(parseStops(raw))))
}

/** Puts `id` first and drops any earlier copy of it. */
export function addSavedStop(id: string): void {
  updateSavedStops((current) => [id, ...current.filter((stop) => stop !== id)])
}

export function removeSavedStop(id: string): void {
  updateSavedStops((current) => current.filter((stop) => stop !== id))
}

export function isInstallDismissed(): boolean {
  return readRaw(KEYS.installDismissed) === INSTALL_DISMISSED
}

export function setInstallDismissed(): void {
  writeRaw(KEYS.installDismissed, INSTALL_DISMISSED)
}
