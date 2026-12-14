import { asc, gt, isNull, or } from 'drizzle-orm'
import { toVientianeIso } from '../../../../../packages/shared/src/time'
import type { Db } from '../../db/client'
import { alerts } from '../../db/schema'

/** One `alerts` table row. `id` is a number and the instants are `Date`s. */
export type AlertRow = typeof alerts.$inferSelect

export interface AlertsSource {
  notEnded(now: Date): Promise<AlertRow[]>
}

export interface AlertDto {
  id: string
  route_id: string | null
  title_lo: string
  title_en: string
  body_lo: string
  body_en: string
  starts_at: string
  ends_at: string | null
}

/** Rows that have not ended, including ones that have not started yet. */
export function dbAlertsSource(db: Db | (() => Db)): AlertsSource {
  return {
    async notEnded(now) {
      const client = typeof db === 'function' ? db() : db
      const stillOpen = or(isNull(alerts.ends_at), gt(alerts.ends_at, now))
      return client
        .select()
        .from(alerts)
        .where(stillOpen)
        .orderBy(asc(alerts.starts_at), asc(alerts.id))
    },
  }
}

/** `starts_at <= now` and the alert has not reached `ends_at`. */
export function isActive(row: AlertRow, now: Date): boolean {
  return (
    row.starts_at.getTime() <= now.getTime() &&
    (row.ends_at === null || row.ends_at.getTime() > now.getTime())
  )
}

/** No route keeps every alert. A route keeps its own alerts and all-route alerts. */
export function matchesRoute(row: AlertRow, routeId?: string): boolean {
  if (routeId === undefined) return true
  return row.route_id === null || row.route_id === routeId
}

export function toAlertDto(row: AlertRow): AlertDto {
  return {
    id: String(row.id),
    route_id: row.route_id,
    title_lo: row.title_lo,
    title_en: row.title_en,
    body_lo: row.body_lo,
    body_en: row.body_en,
    starts_at: toVientianeIso(row.starts_at),
    ends_at: row.ends_at === null ? null : toVientianeIso(row.ends_at),
  }
}

/**
 * Active alerts, with the not-ended rows cached for `ttlMs`.
 * Filtering runs on every call, so an alert can start or end inside the window
 * without another query. A failed load is not cached.
 */
export class AlertsService {
  private cache: { rows: AlertRow[]; loadedAt: number } | undefined
  private inflight: Promise<AlertRow[]> | undefined

  constructor(
    private readonly source: AlertsSource,
    private readonly now: () => Date = () => new Date(),
    private readonly ttlMs = 60_000,
  ) {}

  async active(routeId?: string): Promise<AlertDto[]> {
    const now = this.now()
    const rows = await this.load(now)
    return rows.filter((row) => isActive(row, now) && matchesRoute(row, routeId)).map(toAlertDto)
  }

  private load(now: Date): Promise<AlertRow[]> {
    const cached = this.cache
    if (cached !== undefined && now.getTime() - cached.loadedAt <= this.ttlMs) {
      return Promise.resolve(cached.rows)
    }
    if (this.inflight) return this.inflight

    const loadedAt = now.getTime()
    const tracked = this.source
      .notEnded(now)
      .then((rows) => {
        this.cache = { rows, loadedAt }
        return rows
      })
      .finally(() => {
        this.inflight = undefined
      })
    this.inflight = tracked
    return tracked
  }
}
