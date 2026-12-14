import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import i18n from '../lib/i18n'
import { NotFoundPage } from './NotFoundPage'

describe('NotFoundPage', () => {
  afterEach(async () => {
    await i18n.changeLanguage('lo')
  })

  test('shows the Lao not-found copy and sets the document title', async () => {
    await i18n.changeLanguage('lo')
    render(<NotFoundPage />)

    expect(screen.getByRole('heading', { name: 'ບໍ່ພົບປ້າຍນີ້' })).toBeInTheDocument()
    expect(screen.getByText('ລິ້ງນີ້ອາດຜິດ ຫຼື ປ້າຍຖືກຍ້າຍແລ້ວ')).toBeInTheDocument()
    expect(document.title).toBe('ບໍ່ພົບປ້າຍນີ້ \u2014 BRT ວຽງຈັນ')
  })

  test('follows the current language', async () => {
    await i18n.changeLanguage('en')
    render(<NotFoundPage />)

    expect(screen.getByRole('heading', { name: 'Stop not found' })).toBeInTheDocument()
    expect(screen.getByText('This link may be wrong, or the stop has moved')).toBeInTheDocument()
    expect(document.title).toBe('Stop not found \u2014 Vientiane BRT')
  })
})
