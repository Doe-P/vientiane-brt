import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from '../locales/en.json' with { type: 'json' }
import lo from '../locales/lo.json' with { type: 'json' }
import { getLanguage, LOCALES, setLanguage as persistLanguage, type Locale } from './storage'

export { LOCALES }
export type { Locale }

function applyDocumentLanguage(lng: string): void {
  if (typeof document === 'undefined') return
  document.documentElement.lang = lng
}

const initialLanguage = getLanguage() ?? 'lo'

if (!i18n.isInitialized) {
  i18n.on('languageChanged', applyDocumentLanguage)
  void i18n.use(initReactI18next).init({
    lng: initialLanguage,
    fallbackLng: 'lo',
    supportedLngs: [...LOCALES],
    resources: {
      lo: { translation: lo },
      en: { translation: en },
    },
    interpolation: { escapeValue: false, prefix: '{', suffix: '}' },
    react: { useSuspense: false },
  })
} else {
  void i18n.changeLanguage(initialLanguage)
}

/** Switches the UI language and stores it for the next visit. */
export function setLanguage(lng: Locale): void {
  void i18n.changeLanguage(lng)
  persistLanguage(lng)
}

export default i18n
