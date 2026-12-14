import type { ReactNode } from 'react'

type IconProps = {
  className?: string
}

function iconClass(source: boolean, className: string | undefined): string {
  return ['shrink-0', source ? 'size-3' : 'size-5', className].filter(Boolean).join(' ')
}

function Svg({
  className,
  source = false,
  viewBox,
  children,
}: IconProps & { source?: boolean; viewBox: string; children: ReactNode }) {
  return (
    <svg
      viewBox={viewBox}
      aria-hidden="true"
      focusable="false"
      className={iconClass(source, className)}
    >
      {children}
    </svg>
  )
}

export function ChevRightIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path d="M7 4 L13 10 L7 16" stroke="currentColor" strokeWidth="1.8" fill="none" />
    </Svg>
  )
}

export function ChevLeftIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path d="M13 4 L7 10 L13 16" stroke="currentColor" strokeWidth="1.8" fill="none" />
    </Svg>
  )
}

export function PinIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path
        d="M10 18 C6 13 4 10.5 4 8 C4 4.7 6.7 2 10 2 C13.3 2 16 4.7 16 8 C16 10.5 14 13 10 18 Z"
        stroke="currentColor"
        strokeWidth="1.8"
        fill="none"
      />
      <ellipse
        cx="10"
        cy="8"
        rx="2.5"
        ry="2.5"
        stroke="currentColor"
        strokeWidth="1.8"
        fill="none"
      />
    </Svg>
  )
}

export function SearchIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <ellipse cx="8" cy="8" rx="6" ry="6" stroke="currentColor" strokeWidth="1.8" fill="none" />
      <path d="M12.5 12.5 L18 18" stroke="currentColor" strokeWidth="1.8" fill="none" />
    </Svg>
  )
}

export function SwapIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path d="M3 7 L16 7 M12 3 L16 7 L12 11" stroke="currentColor" strokeWidth="1.8" fill="none" />
      <path d="M17 13 L4 13 M8 9 L4 13 L8 17" stroke="currentColor" strokeWidth="1.8" fill="none" />
    </Svg>
  )
}

export function AlertIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path
        d="M10 2.5 L18.5 17.5 L1.5 17.5 L10 2.5 Z"
        stroke="currentColor"
        strokeWidth="1.8"
        fill="none"
      />
      <path d="M10 8 L10 12" stroke="currentColor" strokeWidth="1.8" fill="none" />
      <ellipse cx="10" cy="14.8" rx="1" ry="1" fill="currentColor" />
    </Svg>
  )
}

export function WifiOffIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path
        d="M2 7.5 C6.5 3.5 13.5 3.5 18 7.5"
        stroke="currentColor"
        strokeWidth="1.8"
        fill="none"
      />
      <path d="M5 11 C8 8.6 12 8.6 15 11" stroke="currentColor" strokeWidth="1.8" fill="none" />
      <path
        d="M8 14.5 C9.2 13.6 10.8 13.6 12 14.5"
        stroke="currentColor"
        strokeWidth="1.8"
        fill="none"
      />
      <path d="M3 3 L17 17" stroke="currentColor" strokeWidth="1.8" fill="none" />
    </Svg>
  )
}

export function MoonIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path
        d="M15.5 13 C10.5 14 6 9.5 7 4.5 C4.2 5.5 2.5 8.2 2.5 11 C2.5 15 5.7 18 9.5 18 C12.3 18 14.7 16 15.5 13 Z"
        fill="currentColor"
      />
    </Svg>
  )
}

export function CloseIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path d="M5 5 L15 15 M15 5 L5 15" stroke="currentColor" strokeWidth="1.8" fill="none" />
    </Svg>
  )
}

export function StarIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path
        d="M10 2.5 L12.3 7.3 L17.5 7.9 L13.6 11.4 L14.7 16.6 L10 14 L5.3 16.6 L6.4 11.4 L2.5 7.9 L7.7 7.3 L10 2.5 Z"
        stroke="currentColor"
        strokeWidth="1.8"
        fill="none"
      />
    </Svg>
  )
}

export function StarFillIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path
        d="M10 2.5 L12.3 7.3 L17.5 7.9 L13.6 11.4 L14.7 16.6 L10 14 L5.3 16.6 L6.4 11.4 L2.5 7.9 L7.7 7.3 L10 2.5 Z"
        fill="currentColor"
      />
    </Svg>
  )
}

export function InfoIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <ellipse cx="10" cy="10" rx="8" ry="8" stroke="currentColor" strokeWidth="1.8" fill="none" />
      <path d="M10 9 L10 14" stroke="currentColor" strokeWidth="1.8" fill="none" />
      <ellipse cx="10" cy="6.5" rx="1" ry="1" fill="currentColor" />
    </Svg>
  )
}

export function RefreshIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path
        d="M16 10 C16 13.3 13.3 16 10 16 C6.7 16 4 13.3 4 10 C4 6.7 6.7 4 10 4 C12 4 13.7 5 14.8 6.5"
        stroke="currentColor"
        strokeWidth="1.8"
        fill="none"
      />
      <path d="M15 2.5 L15 6.8 L10.8 6.8" stroke="currentColor" strokeWidth="1.8" fill="none" />
    </Svg>
  )
}

export function ListIcon({ className }: IconProps) {
  return (
    <Svg className={className} viewBox="0 0 20 20">
      <path
        d="M3 5 L17 5 M3 10 L17 10 M3 15 L17 15"
        stroke="currentColor"
        strokeWidth="1.8"
        fill="none"
      />
    </Svg>
  )
}

export function LiveIcon({ className }: IconProps) {
  return (
    <Svg className={className} source viewBox="0 0 12 12">
      <ellipse cx="6" cy="6" rx="6" ry="6" fill="currentColor" opacity="0.3" />
      <ellipse cx="6" cy="6" rx="3" ry="3" fill="currentColor" />
    </Svg>
  )
}

export function ReportIcon({ className }: IconProps) {
  return (
    <Svg className={className} source viewBox="0 0 12 12">
      <path
        d="M2.5 1.5 L2.5 11 M2.5 1.5 L10 1.5 L8.3 4.3 L10 7 L2.5 7"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
    </Svg>
  )
}

export function ScheduleIcon({ className }: IconProps) {
  return (
    <Svg className={className} source viewBox="0 0 12 12">
      <ellipse
        cx="6"
        cy="6"
        rx="5.5"
        ry="5.5"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
      <path d="M6 3 L6 6 L8.2 7.4" stroke="currentColor" strokeWidth="1.5" fill="none" />
    </Svg>
  )
}
