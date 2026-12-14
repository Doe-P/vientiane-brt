import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import i18n from '../lib/i18n'
import { Dialog } from './Dialog'

describe('Dialog', () => {
  afterEach(async () => {
    await i18n.changeLanguage('lo')
  })

  test('renders the title when open and nothing when closed', () => {
    const { rerender } = render(
      <Dialog open onClose={() => undefined} title="Notice">
        Details
      </Dialog>,
    )

    expect(screen.getByRole('dialog', { name: 'Notice' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Notice' })).toBeInTheDocument()
    expect(screen.getByText('Details')).toBeInTheDocument()

    rerender(
      <Dialog open={false} onClose={() => undefined} title="Notice">
        Details
      </Dialog>,
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Notice' })).not.toBeInTheDocument()
    expect(screen.queryByText('Details')).not.toBeInTheDocument()
  })

  test('Escape calls onClose', () => {
    const onClose = vi.fn()
    render(
      <Dialog open onClose={onClose} title="Notice">
        Details
      </Dialog>,
    )

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('focus returns to the opener after it closes', () => {
    const opener = document.createElement('button')
    opener.type = 'button'
    opener.textContent = 'Open alert'
    document.body.appendChild(opener)
    opener.focus()

    try {
      const { rerender } = render(
        <Dialog open onClose={() => undefined} title="Notice">
          Details
        </Dialog>,
      )

      const dialog = screen.getByRole('dialog', { name: 'Notice' })
      expect(dialog.contains(document.activeElement)).toBe(true)

      rerender(
        <Dialog open={false} onClose={() => undefined} title="Notice">
          Details
        </Dialog>,
      )

      expect(opener).toHaveFocus()
    } finally {
      opener.remove()
    }
  })
})
