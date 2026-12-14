import type { ReactNode } from 'react'
import { AlertIcon, ChevRightIcon, InfoIcon, WifiOffIcon } from './icons'

type BannerKind = 'alert' | 'offline' | 'warning'

const KIND = {
  alert: { icon: AlertIcon, className: 'bg-danger-soft text-danger' },
  offline: { icon: WifiOffIcon, className: 'bg-offline text-surface' },
  warning: { icon: InfoIcon, className: 'bg-warning-soft text-warning' },
} as const

type BannerProps = {
  kind: BannerKind
  children: ReactNode
  onClick?: () => void
}

export function Banner({ kind, children, onClick }: BannerProps) {
  const { icon: Icon, className: tone } = KIND[kind]
  // 14px horizontal padding is not on the 4px spacing scale. gap-2.5 is the 10px gap.
  const className = `flex w-full items-center gap-2.5 rounded-md px-[14px] py-3 text-left text-small-strong ${tone}`
  const body = (
    <>
      <Icon />
      <span className="min-w-0 flex-1">{children}</span>
      {onClick ? <ChevRightIcon /> : null}
    </>
  )

  if (onClick) {
    return (
      <div role="status">
        <button
          type="button"
          onClick={onClick}
          className={`${className} focus-visible:outline focus-visible:outline-primary`}
        >
          {body}
        </button>
      </div>
    )
  }

  return (
    <div role="status" className={className}>
      {body}
    </div>
  )
}
