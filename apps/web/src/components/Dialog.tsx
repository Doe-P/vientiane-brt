import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  actions?: ReactNode
}

const FOCUS = 'focus-visible:outline focus-visible:outline-primary'

function tabbable(root: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',')

  return [...root.querySelectorAll<HTMLElement>(selector)].filter(
    (element) => element.tabIndex >= 0,
  )
}

/**
 * jsdom's HTMLDialogElement has no showModal(), so this is a small focus trap
 * on a native dialog. Esc and Close call onClose, then focus returns to the
 * element that was focused before the dialog opened.
 */
export function Dialog({ open, onClose, title, children, actions }: DialogProps) {
  const { t } = useTranslation()
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useLayoutEffect(() => {
    if (!open) return
    const node = dialogRef.current
    if (!node) return
    const dialog = node

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const items = tabbable(dialog)
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) {
        event.preventDefault()
        dialog.focus()
        return
      }

      const active = document.activeElement
      if (event.shiftKey) {
        if (active === first || active === dialog || !dialog.contains(active)) {
          event.preventDefault()
          last.focus()
        }
        return
      }
      if (active === last || active === dialog || !dialog.contains(active)) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown, true)
    const initial = tabbable(dialog)[0] ?? dialog
    initial.focus()

    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      if (previous && previous !== dialog) previous.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-scrim lg:items-center lg:justify-center">
      <dialog
        ref={dialogRef}
        open
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={[
          'm-0 flex w-full flex-col gap-3 border-0 bg-surface text-text',
          'max-lg:rounded-t-xl max-lg:px-4 max-lg:pt-3 max-lg:pb-7',
          // 130 spacing steps is 520px, the centred dialog width from 1024px.
          'lg:w-130 lg:rounded-lg lg:p-6',
        ].join(' ')}
      >
        <div className="flex justify-center lg:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-border" />
        </div>
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="min-w-0 flex-1 text-title text-text">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className={`inline-flex min-h-12 shrink-0 items-center rounded-md px-3 text-body-strong text-primary ${FOCUS}`}
          >
            {t('arrivals.common.close')}
          </button>
        </div>
        <div className="text-body text-text">{children}</div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </dialog>
    </div>
  )
}
