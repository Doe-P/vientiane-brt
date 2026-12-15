# Placeholder GTFS — Line 1

**Placeholder data.** The stop coordinates and Lao names are invented for development (ARR-Q-01);
a field survey replaces them. There is no real survey data here and no Line 2 (ARR-D-18).

The folder is a GTFS subset plus `segment_times.csv`, the files `import:gtfs` reads
(ARR-D-21). Service hours, 06:00–22:00, live only in `frequencies.txt` (ARR-D-19): changing
them is a data change, not a code change.

| File | Contents |
|---|---|
| `routes.txt` | one route `L1`, short name `1`, colour `1e88e5` |
| `trips.txt` | two trips, one per direction: `L1_T0` (`S01` → `S20`) and `L1_T1` (`S20` → `S01`) |
| `stops.txt` | `S01`…`S20` on the line, plus `S99` (depot) that no pattern serves |
| `stop_times.txt` | the 20 stops of each trip with `shape_dist_traveled` in metres |
| `shapes.txt` | `L1_S0` and `L1_S1`, the same line in opposite directions |
| `frequencies.txt` | both trips, 06:00–22:00 in five windows (15, 10, 15, 10 and 20 minutes) |
| `translations.txt` | English names for the route, the stops and the headsigns |
| `segment_times.csv` | every segment of both patterns, hour bands 6–21, weekday and weekend |

An import replaces the network tables in one transaction: 1 route, 2 patterns, 21 stops,
40 pattern stops, 10 headways and 1216 segment times.

## Import locally

Run these from the repository root against a migrated database; restart the API afterwards so
the in-memory network reloads.

```sh
DATABASE_URL=postgres://brt:brt@localhost:5432/brt bun run --filter '@vientiane-brt/api' db:migrate
DATABASE_URL=postgres://brt:brt@localhost:5432/brt bun run --filter '@vientiane-brt/api' import:gtfs apps/api/fixtures/gtfs-line1
```

The command prints one line of counts per table. A rejected input prints its message and exits 1
without changing the database.
