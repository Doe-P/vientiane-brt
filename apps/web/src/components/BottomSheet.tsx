import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

export type SheetState = 'peek' | 'half' | 'full'

const NEXT_STATE = {
  peek: 'half',
  half: 'full',
  full: 'peek',
} as const satisfies Record<SheetState, SheetState>

const FOCUS = 'focus-visible:outline focus-visible:outline-primary'

type BottomSheetProps = {
  state: SheetState
  onStateChange: (next: SheetState) => void
  children: ReactNode
  'aria-label': string
}

/** Visual sheet only. Drag and snap heights belong to ARR-T-14. */
export function BottomSheet({
  state,
  onStateChange,
  children,
  'aria-label': ariaLabel,
}: BottomSheetProps) {
  const { t } = useTranslation()

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      data-state={state}
      className="flex flex-col gap-3 rounded-t-xl bg-surface px-4 pt-2 pb-6 shadow-lg"
    >
      <div className="flex justify-center">
        <button
          type="button"
          aria-label={t('arrivals.sheet.more')}
          onClick={() => {
            onStateChange(NEXT_STATE[state])
          }}
          className={`inline-flex size-12 items-center justify-center ${FOCUS}`}
        >
          {/* Drawn bar is 40×4 inside the 48×48 hit area. */}
          <span className="h-1 w-10 rounded-full bg-border" />
        </button>
      </div>
      {children}
    </div>
  )
}
