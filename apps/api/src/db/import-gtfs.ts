import { existsSync } from 'node:fs'
import { isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { databaseUrlFromEnv } from '../config'
import { createDb } from './client'
import { ImportError, parseGtfs, writeImport } from '../modules/network/import'

/**
 * `bun run import:gtfs <folder>` loads the GTFS subset plus `segment_times.csv`
 * from `folder` into the network tables in one transaction (ARR-D-21),
 * then prints the row counts. Run `db:migrate` first.
 */

const FILES = [
  'routes.txt',
  'trips.txt',
  'stops.txt',
  'stop_times.txt',
  'shapes.txt',
  'frequencies.txt',
  'translations.txt',
  'segment_times.csv',
] as const

const requested = process.argv[2]

if (requested === undefined || requested.trim() === '') {
  console.error('Usage: bun run import:gtfs <folder>')
  process.exit(1)
}

// Workspace scripts run with the workspace as the working directory, so a
// repository-relative path (the documented form) is resolved from the root too.
const repositoryRoot = fileURLToPath(new URL('../../../../', import.meta.url))
const folder = isAbsolute(requested)
  ? requested
  : existsSync(resolve(requested))
    ? resolve(requested)
    : join(repositoryRoot, requested)

const url = databaseUrlFromEnv()

if (url === undefined) {
  console.error('DATABASE_URL is required to import GTFS (pass it in the shell)')
  process.exit(1)
}

try {
  const files: Record<string, string> = {}
  for (const name of FILES) {
    const file = Bun.file(join(folder, name))
    if (await file.exists()) files[name] = await file.text()
  }

  const rows = parseGtfs(files)
  await writeImport(createDb(url), rows)

  // One line per table, the same names the schema uses.
  console.log(`routes: ${rows.routes.length}`)
  console.log(`patterns: ${rows.patterns.length}`)
  console.log(`stops: ${rows.stops.length}`)
  console.log(`pattern_stops: ${rows.patternStops.length}`)
  console.log(`headways: ${rows.headways.length}`)
  console.log(`segment_times: ${rows.segmentTimes.length}`)
} catch (error) {
  if (error instanceof ImportError) {
    console.error(error.message)
    process.exit(1)
  }
  throw error
}
