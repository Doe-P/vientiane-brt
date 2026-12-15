import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ImportError, parseCsv, parseGtfs, type ImportRows } from './import'

const fixtureFolder = fileURLToPath(new URL('../../../fixtures/gtfs-line1', import.meta.url))

/** Every file in the fixture folder, keyed by name, as `parseGtfs` expects. */
function fixtureFiles(): Record<string, string> {
  const files: Record<string, string> = {}
  for (const name of readdirSync(fixtureFolder)) {
    files[name] = readFileSync(join(fixtureFolder, name), 'utf8')
  }
  return files
}

function parseFixture(): ImportRows {
  return parseGtfs(fixtureFiles())
}

function toCsv(rows: readonly (readonly string[])[]): string {
  return `${rows
    .map((row) =>
      row
        .map((cell) => (/[",\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell))
        .join(','),
    )
    .join('\n')}\n`
}

/** Returns a copy of `files` with `name` parsed, changed by `change`, and written back. */
function edit(
  files: Record<string, string>,
  name: string,
  change: (rows: string[][]) => string[][],
): Record<string, string> {
  const text = files[name]
  if (text === undefined) throw new Error(`fixture is missing ${name}`)
  return { ...files, [name]: toCsv(change(parseCsv(text))) }
}

describe('parseCsv', () => {
  test('parses a header and data rows with a trailing newline', () => {
    expect(parseCsv('a,b\n1,2\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })

  test('handles quotes and "" escapes', () => {
    expect(parseCsv('name,note\n"Talat Sao, gate","say ""hi"""\n')).toEqual([
      ['name', 'note'],
      ['Talat Sao, gate', 'say "hi"'],
    ])
  })

  test('handles CRLF and a UTF-8 BOM', () => {
    expect(parseCsv('\uFEFFa,b\r\n1,2\r\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })

  test('keeps a newline inside a quoted field', () => {
    expect(parseCsv('a\n"line 1\nline 2"\n')).toEqual([['a'], ['line 1\nline 2']])
  })
})

describe('parseGtfs on apps/api/fixtures/gtfs-line1', () => {
  const rows = parseFixture()

  test('reads the one route with English name and upper-case colour', () => {
    expect(rows.routes).toHaveLength(1)
    expect(rows.routes[0]).toEqual({
      id: 'L1',
      short_name: '1',
      name_lo: 'ສາຍ 1: ປະຕູໄຊ – ດົງໂດກ',
      name_en: 'Line 1: Patuxai – Dongdok',
      color: '1E88E5',
    })
  })

  test('creates one pattern per direction with a shape and a length', () => {
    expect(rows.patterns.map((pattern) => pattern.id)).toEqual(['L1-0', 'L1-1'])
    expect(rows.patterns.map((pattern) => pattern.direction)).toEqual([0, 1])

    for (const pattern of rows.patterns) {
      expect(pattern.route_id).toBe('L1')
      expect(pattern.shape.type).toBe('LineString')
      expect(pattern.shape.coordinates).toHaveLength(20)
      expect(pattern.length_m).toBeGreaterThan(0)
    }

    expect(rows.patterns[0]?.headsign_en).toBe('Dongdok')
    expect(rows.patterns[1]?.headsign_en).toBe('Patuxai')
    expect(rows.patterns[1]?.shape.coordinates[0]).toEqual(
      rows.patterns[0]?.shape.coordinates[19] as [number, number],
    )
  })

  test('reads 21 stops, S99 served by no pattern', () => {
    expect(rows.stops).toHaveLength(21)
    expect(rows.stops.find((stop) => stop.id === 'S99')?.name_en).toBe('Depot')
    expect(rows.patternStops).toHaveLength(40)
    expect(rows.patternStops.some((row) => row.stop_id === 'S99')).toBe(false)
  })

  test('orders pattern stops 1…20 per pattern with increasing distances', () => {
    for (const patternId of ['L1-0', 'L1-1']) {
      const stopsOnPattern = rows.patternStops.filter((row) => row.pattern_id === patternId)
      expect(stopsOnPattern.map((row) => row.seq)).toEqual(
        Array.from({ length: 20 }, (_value, index) => index + 1),
      )
      for (let index = 1; index < stopsOnPattern.length; index += 1) {
        const previous = stopsOnPattern[index - 1]
        const current = stopsOnPattern[index]
        expect(previous).toBeDefined()
        expect(current).toBeDefined()
        if (previous === undefined || current === undefined) continue
        expect(current.dist_m).toBeGreaterThan(previous.dist_m)
      }
    }
  })

  test('reads HH:MM:SS headways 06:00–22:00 for both patterns', () => {
    expect(rows.headways).toHaveLength(10)
    for (const patternId of ['L1-0', 'L1-1']) {
      const windows = rows.headways.filter((row) => row.pattern_id === patternId)
      expect(windows).toHaveLength(5)
      expect(windows[0]).toEqual({
        pattern_id: patternId,
        start_time: '06:00:00',
        end_time: '07:00:00',
        headway_s: 900,
      })
      expect(windows[4]?.start_time).toBe('18:00:00')
      expect(windows[4]?.end_time).toBe('22:00:00')
    }
  })

  test('reads every segment for hour bands 6–21 on both day types', () => {
    expect(rows.segmentTimes).toHaveLength(2 * 19 * 16 * 2)
    const segment = rows.segmentTimes.find(
      (row) =>
        row.pattern_id === 'L1-0' &&
        row.from_seq === 1 &&
        row.hour_band === 6 &&
        row.day_type === 'weekday',
    )
    expect(segment?.median_s).toBeGreaterThanOrEqual(60)
    expect(segment?.p90_s).toBeGreaterThanOrEqual(segment?.median_s ?? 0)
    expect(segment?.sample_count).toBe(0)
  })

  test('falls back to Lao names when translations.txt is absent', () => {
    const files = fixtureFiles()
    delete files['translations.txt']
    const withoutEnglish = parseGtfs(files)

    expect(withoutEnglish.routes[0]?.name_en).toBe(withoutEnglish.routes[0]?.name_lo)
    expect(withoutEnglish.stops[0]?.name_en).toBe(withoutEnglish.stops[0]?.name_lo)
    expect(withoutEnglish.patterns[0]?.headsign_en).toBe(withoutEnglish.patterns[0]?.headsign_lo)
  })
})

describe('parseGtfs rejections', () => {
  const files = fixtureFiles()

  function rejects(changed: Record<string, string>, message: string): void {
    expect(() => parseGtfs(changed)).toThrow(message)
  }

  test('a missing file', () => {
    const changed = { ...files }
    delete changed['routes.txt']
    rejects(changed, 'Missing routes.txt')
  })

  test('a missing column', () => {
    rejects(
      edit(files, 'trips.txt', (rows) =>
        rows.map((cells) => cells.filter((_cell, index) => index !== 4)),
      ),
      'Missing column shape_id in trips.txt',
    )
  })

  test('a pattern with no headways', () => {
    rejects(
      edit(files, 'frequencies.txt', (rows) => [
        rows[0] ?? [],
        ...rows.slice(1).filter((cells) => cells[0] !== 'L1_T1'),
      ]),
      'Pattern L1-1 has no headways',
    )
  })

  test('an unknown stop id', () => {
    rejects(
      edit(files, 'stop_times.txt', (rows) =>
        rows.map((cells) =>
          cells[0] === 'L1_T0' && cells[1] === '5'
            ? [cells[0] ?? '', cells[1] ?? '', 'S50']
            : cells,
        ),
      ),
      'Unknown stop S50 in pattern L1-0',
    )
  })

  test('a stop_sequence gap', () => {
    rejects(
      edit(files, 'stop_times.txt', (rows) =>
        rows.filter((cells) => !(cells[0] === 'L1_T0' && cells[1] === '5')),
      ),
      'Sequence gap in pattern L1-0 after 4',
    )
  })

  test('a bad dist_m', () => {
    const distances = new Map(
      parseCsv(files['stop_times.txt'] ?? '')
        .slice(1)
        .filter((cells) => cells[0] === 'L1_T0')
        .map((cells) => [cells[1] ?? '', cells[3] ?? '']),
    )
    rejects(
      edit(files, 'stop_times.txt', (rows) =>
        rows.map((cells) =>
          cells[0] === 'L1_T0' && cells[1] === '6'
            ? [cells[0] ?? '', cells[1] ?? '', cells[2] ?? '', distances.get('5') ?? '0']
            : cells,
        ),
      ),
      'Bad dist_m in pattern L1-0 at seq 6',
    )
  })

  test('a duplicate pattern', () => {
    rejects(
      edit(files, 'trips.txt', (rows) => [...rows, ['L1', 'L1_T0B', '0', 'ດົງໂດກ', 'L1_S0']]),
      'Duplicate pattern L1-0',
    )
  })

  test('overlapping headway windows', () => {
    rejects(
      edit(files, 'frequencies.txt', (rows) =>
        rows.map((cells) =>
          cells[0] === 'L1_T0' && cells[1] === '07:00:00'
            ? [cells[0] ?? '', '06:30:00', cells[2] ?? '', cells[3] ?? '']
            : cells,
        ),
      ),
      'Overlapping headways in pattern L1-0',
    )
  })

  test('a bad segment_times row', () => {
    rejects(
      edit(files, 'segment_times.csv', (rows) =>
        rows.map((cells, index) =>
          index === 1
            ? [cells[0] ?? '', cells[1] ?? '', cells[2] ?? '', cells[3] ?? '', '100', '50', '0']
            : cells,
        ),
      ),
      'Bad p90_s in pattern L1-0 at from_seq 1',
    )
  })

  test('an unknown pattern in segment_times.csv', () => {
    rejects(
      edit(files, 'segment_times.csv', (rows) =>
        rows.map((cells, index) => (index === 1 ? ['L9-0', ...cells.slice(1)] : cells)),
      ),
      'Unknown pattern L9-0 in segment_times.csv',
    )
  })

  test('ImportError is the class the CLI catches', () => {
    expect(() => parseGtfs({})).toThrow(ImportError)
  })
})
