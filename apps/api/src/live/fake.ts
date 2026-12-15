import type { NetPattern } from '../modules/network/service'
import type { LiveVehicle } from './state'

/** 25 km/h in metres per second. */
export const FAKE_SPEED_M_PER_S = 25_000 / 3600

/**
 * Dev-only fake vehicles: one live vehicle per pattern, moving at 25 km/h and
 * wrapping at the pattern length. `ride` replaces this in production.
 */
export function fakeVehicles(
  patterns: Iterable<NetPattern>,
  startedAt: Date,
  now: Date,
): Map<string, LiveVehicle[]> {
  const seconds = Math.max(0, (now.getTime() - startedAt.getTime()) / 1000)
  const travelled = FAKE_SPEED_M_PER_S * seconds
  const vehicles = new Map<string, LiveVehicle[]>()

  for (const pattern of patterns) {
    const dist_m = pattern.length_m > 0 ? travelled % pattern.length_m : 0
    vehicles.set(pattern.id, [
      {
        id: `dev-${pattern.id}`,
        source: 'live',
        dist_m,
        updated_at: now,
      },
    ])
  }

  return vehicles
}
