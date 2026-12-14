import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import i18n from '../lib/i18n'
import { HomePage } from './HomePage'

describe('HomePage', () => {
  afterEach(async () => {
    await i18n.changeLanguage('lo')
  })

  test('shows the Lao app name and sets the document title', async () => {
    await i18n.changeLanguage('lo')
    render(<HomePage />)

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'BRT ວຽງຈັນ' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ລາວ', pressed: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'EN', pressed: false })).toBeInTheDocument()
    expect(document.title).toBe('BRT ວຽງຈັນ')
  })

  test('follows the current language', async () => {
    await i18n.changeLanguage('en')
    render(<HomePage />)

    expect(screen.getByRole('heading', { name: 'Vientiane BRT' })).toBeInTheDocument()
    expect(document.title).toBe('Vientiane BRT')
  })
})
