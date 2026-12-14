import type { ReactNode } from 'react'
import { StarFillIcon } from './icons'

type ChipProps = {
  kind: 'route' | 'saved'
  children: ReactNode
  onClick?: () => void
  /** Later tasks pass `routes.color` for the route chip. */
  color?: string
}

const FOCUS = 'focus-visible:outline focus-visible:outline-primary'

export function Chip({ kind, children, onClick, color }: ChipProps) {
  if (kind === 'route') {
    return (
      <span
        // 2px vertical padding is not on the 4px spacing scale.
        className="inline-flex items-center rounded-sm bg-primary px-2 py-[2px] text-small-strong text-on-primary"
        style={color ? { backgroundColor: color } : undefined}
      >
        {children}
      </span>
    )
  }

  // 14px and 10px horizontal padding are not on the 4px spacing scale.
  const saved =
    'inline-flex min-h-10 items-center gap-1.5 rounded-full bg-bg py-2 pr-[14px] pl-[10px] text-small-strong text-text'
  const body = (
    <>
      <StarFillIcon className="text-primary" />
      <span>{children}</span>
    </>
  )

  if (!onClick) {
    return <span className={saved}>{body}</span>
  }

  return (
    // py-1 is 4px above and below the 40px chip, so the button's hit area is 48px.
    <button type="button" onClick={onClick} className={`inline-flex items-center py-1 ${FOCUS}`}>
      <span className={saved}>{body}</span>
    </button>
  )
}
