import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import i18n from '../lib/i18n'
import { Badge, type Source } from './Badge'

const SOURCES: Array<{
  source: Source
  lo: string
  en: string
  classes: string[]
}> = [
  { source: 'live', lo: 'ສົດ', en: 'Live', classes: ['bg-live-soft', 'text-live'] },
  {
    source: 'report',
    lo: 'ລາຍງານລ່າສຸດ',
    en: 'Recent report',
    classes: ['bg-report-soft', 'text-report'],
  },
  {
    source: 'schedule',
    lo: 'ຕາມຕາຕະລາງ',
    en: 'Schedule',
    classes: ['bg-schedule-soft', 'text-schedule'],
  },
]

function expectBadge(word: string, classes: string[]) {
  const label = screen.getByText(word)
  const root = label.parentElement

  expect(root).toHaveClass('text-badge', ...classes)
  const icon = root?.querySelector('svg')
  expect(icon).toHaveAttribute('aria-hidden', 'true')
  expect(icon).not.toHaveTextContent(word)
}

describe('Badge', () => {
  afterEach(async () => {
    await i18n.changeLanguage('lo')
  })

  test.each(SOURCES)('$source shows its word, colour and icon in Lao and English', async (item) => {
    await i18n.changeLanguage('lo')
    const { rerender } = render(<Badge source={item.source} />)
    expectBadge(item.lo, item.classes)

    await i18n.changeLanguage('en')
    rerender(<Badge source={item.source} />)
    expectBadge(item.en, item.classes)
  })
})
