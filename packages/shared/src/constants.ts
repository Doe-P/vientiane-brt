/** Vientiane is UTC+7 all year, with no daylight saving. */
export const SERVICE_TZ_OFFSET_MIN = 420

/** Walking speed for "Where to?" minutes (ARR-D-16). */
export const WALK_M_PER_MIN = 80

/** Straight-line distance is multiplied by this before the walking time (ARR-D-16). */
export const WALK_DETOUR_FACTOR = 1.3

/** How many schedule slots to build and keep (ARR-REQ-05). */
export const SCHEDULE_SLOTS = 3

/** Mean Earth radius in metres, for great-circle distance. */
export const EARTH_RADIUS_M = 6_371_008.8
