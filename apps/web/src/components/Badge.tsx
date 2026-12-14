import { useTranslation } from 'react-i18next'
import { LiveIcon, ReportIcon, ScheduleIcon } from './icons'

export type Source = 'live' | 'report' | 'schedule'

const SOURCE = {
  live: { icon: LiveIcon, className: 'bg-live-soft text-live' },
  report: { icon: ReportIcon, className: 'bg-report-soft text-report' },
  schedule: { icon: ScheduleIcon, className: 'bg-schedule-soft text-schedule' },
} as const

type BadgeProps = {
  source: Source
}

/** Source pill: colour, a decorative icon and the word (ARR-REQ-04). */
export function Badge({ source }: BadgeProps) {
  const { t } = useTranslation()
  const { icon: Icon, className } = SOURCE[source]
  const label = t(`arrivals.source.${source}`)

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-[10px] py-[3px] text-badge ${className}`}
    >
      {/* 3px × 10px padding is not on the 4px spacing scale (FigCraft badge set 78). */}
      <Icon />
      <span>{label}</span>
    </span>
  )
}
