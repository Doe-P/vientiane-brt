import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { SQL } from 'bun'
import { eq, inArray } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/bun-sql/migrator'
import { fileURLToPath } from 'node:url'
import { databaseUrlFromEnv } from '../../config'
import { createDb, type Db } from '../../db/client'
import { alerts, routes } from '../../db/schema'
import { dbAlertsSource } from './service'

const url = databaseUrlFromEnv()
const migrationsFolder = fileURLToPath(new URL('../../../drizzle', import.meta.url))
const routeId = 't08_alerts_route'
const titles = ['t08 ended', 't08 current', 't08 future', 't08 open'] as const

/**
 * Migrates `DATABASE_URL` and checks `notEnded` keeps current, future and
 * open-ended alerts. Skipped when `DATABASE_URL` is unset, same as the
 * migration smoke test.
 */
describe.skipIf(url === undefined)('dbAlertsSource', () => {
  const databaseUrl = url ?? ''
  let db: Db
  let client: SQL
  const insertedIds: number[] = []

  beforeAll(async () => {
    client = new SQL(databaseUrl)
    db = createDb(databaseUrl)
    await migrate(db, { migrationsFolder })
  })

  afterAll(async () => {
    if (!client) return

    if (insertedIds.length > 0) {
      await db.delete(alerts).where(inArray(alerts.id, insertedIds))
    }
    await db.delete(alerts).where(inArray(alerts.title_en, [...titles]))
    await db.delete(routes).where(eq(routes.id, routeId))
    await client.close()
  })

  test('notEnded returns the current, future and open-ended rows', async () => {
    const now = new Date('2026-12-14T03:00:00.000Z')
    const createdAt = new Date('2026-12-01T00:00:00.000Z')

    await db.delete(alerts).where(inArray(alerts.title_en, [...titles]))
    await db.delete(alerts).where(eq(alerts.route_id, routeId))
    await db.delete(routes).where(eq(routes.id, routeId))

    await db.insert(routes).values({
      id: routeId,
      short_name: 'T08',
      name_lo: 'ທົດສອບ',
      name_en: 'Alerts test',
      color: '112233',
    })

    const inserted = await db
      .insert(alerts)
      .values([
        {
          route_id: routeId,
          title_lo: 'ຈົບ',
          title_en: 't08 ended',
          body_lo: 'ຈົບ',
          body_en: 'ended',
          starts_at: new Date('2026-12-13T00:00:00.000Z'),
          ends_at: new Date('2026-12-14T02:00:00.000Z'),
          created_at: createdAt,
        },
        {
          route_id: routeId,
          title_lo: 'ປັດຈຸບັນ',
          title_en: 't08 current',
          body_lo: 'ປັດຈຸບັນ',
          body_en: 'current',
          starts_at: new Date('2026-12-14T00:00:00.000Z'),
          ends_at: new Date('2026-12-14T06:00:00.000Z'),
          created_at: createdAt,
        },
        {
          route_id: routeId,
          title_lo: 'ອະນາຄົດ',
          title_en: 't08 future',
          body_lo: 'ອະນາຄົດ',
          body_en: 'future',
          starts_at: new Date('2026-12-15T00:00:00.000Z'),
          ends_at: new Date('2026-12-16T00:00:00.000Z'),
          created_at: createdAt,
        },
        {
          route_id: null,
          title_lo: 'ເປີດ',
          title_en: 't08 open',
          body_lo: 'ເປີດ',
          body_en: 'open',
          starts_at: new Date('2026-12-14T01:00:00.000Z'),
          ends_at: null,
          created_at: createdAt,
        },
      ])
      .returning()

    insertedIds.push(...inserted.map((insertedRow) => insertedRow.id))

    const found = await dbAlertsSource(db).notEnded(now)
    const idFor = (title: string): number => {
      const match = inserted.find((insertedRow) => insertedRow.title_en === title)
      if (match === undefined) throw new Error(`missing inserted alert ${title}`)
      return match.id
    }

    expect(found.map((foundRow) => foundRow.title_en)).toEqual([
      't08 current',
      't08 open',
      't08 future',
    ])
    expect(found.map((foundRow) => foundRow.id)).toEqual([
      idFor('t08 current'),
      idFor('t08 open'),
      idFor('t08 future'),
    ])
  })
})
