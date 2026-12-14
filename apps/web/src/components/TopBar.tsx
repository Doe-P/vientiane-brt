import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevLeftIcon } from './icons'
import { LangSwitch } from './LangSwitch'

const FOCUS = 'focus-visible:outline focus-visible:outline-primary'

type TopBarProps = {
  onBack?: () => void
  title?: string
  actions?: ReactNode
}

export function TopBar({ onBack, title, actions }: TopBarProps) {
  const { t } = useTranslation()

  return (
    <header className="flex min-h-14 w-full items-center justify-between bg-surface pr-3 pl-4 shadow-sm">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {onBack ? (
          <>
            <button
              type="button"
              onClick={onBack}
              aria-label={t('arrivals.common.back')}
              className={`inline-flex size-12 shrink-0 items-center justify-center text-text ${FOCUS}`}
            >
              <ChevLeftIcon />
            </button>
            {title ? <span className="min-w-0 text-h text-text">{title}</span> : null}
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary text-small-strong text-on-primary"
            >
              B
            </span>
            <span className="min-w-0 text-h text-text">{t('arrivals.app.name')}</span>
          </>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <LangSwitch />
        {actions}
      </div>
    </header>
  )
}
