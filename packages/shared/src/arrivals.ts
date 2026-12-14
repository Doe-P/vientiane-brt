import { SCHEDULE_SLOTS } from './constants'
import type { Arrival, Source } from './types'

const SOURCE_RANK: Record<Source, number> = { live: 0, report: 1, schedule: 2 }

/** Index of the soonest slot that this vehicle arrives before the end of. */
function earliestSlotIndex(slots: Arrival[], etaS: number): number {
  let found = -1
  for (let index = 0; index < slots.length; index += 1) {
    const slot = slots[index]
    if (slot === undefined || slot.eta_max_s <= etaS) continue
    const best = found === -1 ? undefined : slots[found]
    if (best === undefined || slot.eta_min_s < best.eta_min_s) found = index
  }
  return found
}

function compareArrivals(a: Arrival, b: Arrival): number {
  if (a.eta_min_s !== b.eta_min_s) return a.eta_min_s - b.eta_min_s
  if (a.eta_s !== b.eta_s) return a.eta_s - b.eta_s
  return SOURCE_RANK[a.source] - SOURCE_RANK[b.source]
}

/** Vehicles plus the schedule slots they did not replace, soonest first (ARR-REQ-05/AC-3). */
export function mergeArrivals(
  vehicles: Arrival[],
  slots: Arrival[],
  n = SCHEDULE_SLOTS,
): Arrival[] {
  const ordered = [...vehicles].sort((a, b) => a.eta_s - b.eta_s)
  const remaining = [...slots]
  for (const vehicle of ordered) {
    const index = earliestSlotIndex(remaining, vehicle.eta_s)
    if (index !== -1) remaining.splice(index, 1)
  }
  return [...ordered, ...remaining].sort(compareArrivals).slice(0, n)
}
