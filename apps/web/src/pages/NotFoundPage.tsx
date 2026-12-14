import { useTranslation } from 'react-i18next'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function NotFoundPage() {
  const { t } = useTranslation()
  useDocumentTitle('arrivals.stop.notFound.title', 'arrivals.app.name')

  return (
    <main className="p-4">
      <h1 className="font-sans text-title text-text">{t('arrivals.stop.notFound.title')}</h1>
      <p className="mt-2 font-sans text-body text-text">{t('arrivals.stop.notFound.body')}</p>
    </main>
  )
}
