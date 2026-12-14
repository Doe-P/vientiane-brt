import { useTranslation } from 'react-i18next'
import { TopBar } from '../components/TopBar'
import { useDocumentTitle } from '../lib/useDocumentTitle'

export function HomePage() {
  const { t } = useTranslation()
  useDocumentTitle('arrivals.app.name')

  return (
    <>
      <TopBar />
      <main className="p-4">
        <h1 className="font-sans text-title text-text">{t('arrivals.app.name')}</h1>
      </main>
    </>
  )
}
