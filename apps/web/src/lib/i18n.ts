import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from '../locales/en.json' with { type: 'json' }
import lo from '../locales/lo.json' with { type: 'json' }

export const LOCALES = ['lo', 'en'] as const

/**
 * `arrivals.updated` and `arrivals.stops.noResults` are strings that also have
 * children. Those children are sibling keys (`updated.stale`, `noResults.hint`)
 * so i18next can resolve both the parent string and the child.
 */
void i18n.use(initReactI18next).init({
  lng: 'lo',
  fallbackLng: 'lo',
  supportedLngs: [...LOCALES],
  resources: {
    lo: { translation: lo },
    en: { translation: en },
  },
  interpolation: { escapeValue: false, prefix: '{', suffix: '}' },
  react: { useSuspense: false },
})

export default i18n
