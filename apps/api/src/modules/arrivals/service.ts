import type { Config } from '../../config'
import { NotFoundError } from '../../lib/errors'
import { recompute } from '../../live/tick'
import type {
  LiveState,
  PatternArrivalsBody,
  PatternVehiclesBody,
  StopArrivalsBody,
} from '../../live/state'
import type { Network, NetworkStore } from '../network/service'

/**
 * Reads the three arrivals bodies from memory (architecture.md §3). The tick
 * keeps them current; an id requested before the first tick runs recomputes
 * once so a fresh app still answers.
 */
export class ArrivalsService {
  constructor(
    private readonly network: NetworkStore,
    private readonly live: LiveState,
    private readonly tuning: Config['tuning'],
    private readonly now: () => Date = () => new Date(),
  ) {}

  stopArrivals(id: string): StopArrivalsBody {
    const network = this.requireNetwork()
    if (!network.stopsById.has(id)) throw new NotFoundError('Stop not found')
    this.ensureComputed(network)
    const body = this.live.stopArrivals.get(id)
    if (body === undefined) throw new NotFoundError('Stop not found')
    return body
  }

  patternArrivals(id: string): PatternArrivalsBody {
    const network = this.requireNetwork()
    if (!network.patternsById.has(id)) throw new NotFoundError('Pattern not found')
    this.ensureComputed(network)
    const body = this.live.patternArrivals.get(id)
    if (body === undefined) throw new NotFoundError('Pattern not found')
    return body
  }

  patternVehicles(id: string): PatternVehiclesBody {
    const network = this.requireNetwork()
    if (!network.patternsById.has(id)) throw new NotFoundError('Pattern not found')
    this.ensureComputed(network)
    const body = this.live.patternVehicles.get(id)
    if (body === undefined) throw new NotFoundError('Pattern not found')
    return body
  }

  private requireNetwork(): Network {
    return this.network.snapshot()
  }

  /** A known id with no entry yet means no tick has run in this process. */
  private ensureComputed(network: Network): void {
    if (this.live.computedAt !== null) return
    recompute(network, this.live, this.now(), this.tuning)
  }
}
