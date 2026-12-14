import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

const TITLE_SEPARATOR = ' \u2014 '

/**
 * Sets `document.title` from translation keys and updates it when the language changes.
 * Several keys are joined with " — ", as in `ບໍ່ພົບປ້າຍນີ້ — BRT ວຽງຈັນ`.
 */
export function useDocumentTitle(...keys: readonly string[]): void {
  const { t, i18n } = useTranslation()
  const keyList = keys.join('\0')

  useEffect(() => {
    document.title = keyList
      .split('\0')
      .map((key) => t(key))
      .join(TITLE_SEPARATOR)
  }, [keyList, t, i18n.language])
}
