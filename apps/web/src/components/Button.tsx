import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonProps = {
  variant: 'primary' | 'secondary'
  icon?: ReactNode
  fullWidth?: boolean
} & ButtonHTMLAttributes<HTMLButtonElement>

const FOCUS = 'focus-visible:outline focus-visible:outline-primary'

export function Button({
  variant,
  icon,
  fullWidth = false,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  const tone =
    variant === 'primary'
      ? 'bg-primary text-on-primary'
      : 'border border-border bg-surface text-primary'

  return (
    <button
      type={type}
      className={[
        'inline-flex min-h-13 items-center justify-center gap-2 rounded-md px-5 py-3 text-body-strong',
        FOCUS,
        'disabled:cursor-not-allowed disabled:opacity-50',
        tone,
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}
