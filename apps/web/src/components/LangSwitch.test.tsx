import { fireEvent, render, screen } from '@testing-library/react'
import { useTranslation } from 'react-i18next'
import { afterEach, describe, expect, test } from 'vitest'
import i18n from '../lib/i18n'
import { LangSwitch } from './LangSwitch'

function Sample() {
  const { t } = useTranslation()
  return (
    <>
      <LangSwitch />
      <p>{t('arrivals.app.name')}</p>
    </>
  )
}

describe('LangSwitch', () => {
  afterEach(async () => {
    localStorage.removeItem('brt.lang')
    await i18n.changeLanguage('lo')
  })

  test('starts on Lao', () => {
    render(<Sample />)

    const lao = screen.getByRole('button', { name: 'ລາວ' })
    const en = screen.getByRole('button', { name: 'EN' })

    expect(lao).toHaveAttribute('lang', 'lo')
    expect(lao).toHaveAttribute('aria-pressed', 'true')
    expect(en).toHaveAttribute('lang', 'en')
    expect(en).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('BRT ວຽງຈັນ')).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('lo')
  })

  test('switches to English and back to Lao', async () => {
    render(<Sample />)

    fireEvent.click(screen.getByRole('button', { name: 'EN' }))

    expect(await screen.findByText('Vientiane BRT')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'ລາວ' })).toHaveAttribute('aria-pressed', 'false')
    expect(localStorage.getItem('brt.lang')).toBe('en')
    expect(document.documentElement.lang).toBe('en')

    fireEvent.click(screen.getByRole('button', { name: 'ລາວ' }))

    expect(await screen.findByText('BRT ວຽງຈັນ')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ລາວ' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'false')
    expect(localStorage.getItem('brt.lang')).toBe('lo')
    expect(document.documentElement.lang).toBe('lo')
  })
})
