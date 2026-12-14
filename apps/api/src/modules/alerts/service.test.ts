import { describe, expect, test } from 'bun:test'
import {
  AlertsService,
  isActive,
  matchesRoute,
  toAlertDto,
  type AlertRow,
  type AlertsSource,
} from './service'

const t0 = new Date('2026-12-14T03:00:00.000Z')

function row(
  overrides: Partial<AlertRow> & Pick<AlertRow, 'id' | 'starts_at' | 'ends_at'>,
): AlertRow {
  return {
    route_id: null,
    title_lo: 'ຫົວຂໍ້',
    title_en: 'Title',
    body_lo: 'ເນື້ອ',
    body_en: 'Body',
    created_at: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

describe('isActive', () => {
  test('a start equal to now is active', () => {
    expect(isActive(row({ id: 1, starts_at: t0, ends_at: null }), t0)).toBe(true)
  })

  test('an end equal to now is not active', () => {
    const started = new Date(t0.getTime() - 60_000)

    expect(isActive(row({ id: 1, starts_at: started, ends_at: t0 }), t0)).toBe(false)
  })

  test('a null end stays active', () => {
    const started = new Date(t0.getTime() - 60_000)

    expect(isActive(row({ id: 1, starts_at: started, ends_at: null }), t0)).toBe(true)
  })

  test('a future start is not active', () => {
    const starts = new Date(t0.getTime() + 1_000)

    expect(isActive(row({ id: 1, starts_at: starts, ends_at: null }), t0)).toBe(false)
  })
})

describe('matchesRoute', () => {
  const allRoutes = row({ id: 1, route_id: null, starts_at: t0, ends_at: null })
  const line1 = row({ id: 2, route_id: 'L1', starts_at: t0, ends_at: null })
  const line2 = row({ id: 3, route_id: 'L2', starts_at: t0, ends_at: null })

  test('matches every row when there is no route id', () => {
    expect(matchesRoute(allRoutes)).toBe(true)
    expect(matchesRoute(line1)).toBe(true)
    expect(matchesRoute(line2)).toBe(true)
  })

  test('matches that route and all-route alerts', () => {
    expect(matchesRoute(allRoutes, 'L1')).toBe(true)
    expect(matchesRoute(line1, 'L1')).toBe(true)
    expect(matchesRoute(line2, 'L1')).toBe(false)
  })
})

describe('toAlertDto', () => {
  test('stringifies id and formats both instants in Vientiane', () => {
    expect(
      toAlertDto(
        row({
          id: 12,
          route_id: 'L1',
          title_lo: 'ຫົວຂໍ້',
          title_en: 'Detour',
          body_lo: 'ເນື້ອ',
          body_en: 'Body',
          starts_at: new Date('2026-12-10T23:00:00.000Z'),
          ends_at: new Date('2026-12-11T11:00:00.000Z'),
        }),
      ),
    ).toEqual({
      id: '12',
      route_id: 'L1',
      title_lo: 'ຫົວຂໍ້',
      title_en: 'Detour',
      body_lo: 'ເນື້ອ',
      body_en: 'Body',
      starts_at: '2026-12-11T06:00:00+07:00',
      ends_at: '2026-12-11T18:00:00+07:00',
    })
  })

  test('keeps a null end as null', () => {
    expect(toAlertDto(row({ id: 1, starts_at: t0, ends_at: null })).ends_at).toBeNull()
  })
})

describe('AlertsService cache', () => {
  function harness(initial: AlertRow[] = []) {
    let now = t0
    let rows = initial
    let fail = false
    let calls = 0
    const source: AlertsSource = {
      notEnded() {
        calls += 1
        if (fail) return Promise.reject(new Error('db down'))
        return Promise.resolve(rows)
      },
    }
    const service = new AlertsService(source, () => now)

    return {
      service,
      calls: () => calls,
      setRows(next: AlertRow[]) {
        rows = next
      },
      setFail(next: boolean) {
        fail = next
      },
      advance(ms: number) {
        now = new Date(now.getTime() + ms)
      },
    }
  }

  const active = row({
    id: 1,
    route_id: 'L1',
    starts_at: new Date(t0.getTime() - 60_000),
    ends_at: new Date(t0.getTime() + 3_600_000),
  })

  test('calls the source once within 60 s', async () => {
    const clock = harness([active])

    await clock.service.active()
    clock.advance(60_000)
    await clock.service.active()

    expect(clock.calls()).toBe(1)
  })

  test('calls the source again after 60 s', async () => {
    const clock = harness([active])

    await clock.service.active()
    clock.advance(60_001)
    await clock.service.active()

    expect(clock.calls()).toBe(2)
  })

  test('drops an alert that ends inside the window without a new source call', async () => {
    const ending = row({
      id: 1,
      starts_at: new Date(t0.getTime() - 60_000),
      ends_at: new Date(t0.getTime() + 30_000),
    })
    const clock = harness([ending])

    expect(await clock.service.active()).toHaveLength(1)
    clock.advance(30_000)

    expect(await clock.service.active()).toEqual([])
    expect(clock.calls()).toBe(1)
  })

  test('includes a future alert once it starts inside the window without a new source call', async () => {
    const future = row({
      id: 2,
      route_id: 'L1',
      starts_at: new Date(t0.getTime() + 30_000),
      ends_at: null,
    })
    const clock = harness([future])

    expect(await clock.service.active()).toEqual([])
    clock.advance(30_000)
    const started = await clock.service.active()

    expect(started.map((alert) => alert.id)).toEqual(['2'])
    expect(clock.calls()).toBe(1)
  })

  test('retries a failing source on the next call', async () => {
    const clock = harness([active])
    clock.setFail(true)

    let thrown: unknown
    try {
      await clock.service.active()
    } catch (error) {
      thrown = error
    }
    expect(thrown).toBeInstanceOf(Error)
    expect(thrown instanceof Error ? thrown.message : undefined).toBe('db down')

    clock.setFail(false)

    expect(await clock.service.active()).toHaveLength(1)
    expect(clock.calls()).toBe(2)
  })

  test('concurrent first calls share one load', async () => {
    let calls = 0
    let release: ((rows: AlertRow[]) => void) | undefined
    const source: AlertsSource = {
      notEnded() {
        calls += 1
        return new Promise((resolve) => {
          release = resolve
        })
      },
    }
    const service = new AlertsService(source, () => t0)
    const first = service.active()
    const second = service.active()

    expect(calls).toBe(1)
    if (release === undefined) throw new Error('load did not start')
    release([active])

    const [left, right] = await Promise.all([first, second])

    expect(left).toEqual(right)
    expect(calls).toBe(1)
  })
})
