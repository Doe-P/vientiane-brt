import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { Banner } from './Banner'

const KINDS = [
  { kind: 'alert' as const, text: 'Service alert', classes: ['bg-danger-soft', 'text-danger'] },
  { kind: 'offline' as const, text: 'No connection', classes: ['bg-offline', 'text-surface'] },
  { kind: 'warning' as const, text: 'Heads up', classes: ['bg-warning-soft', 'text-warning'] },
]

describe('Banner', () => {
  test.each(KINDS)(
    '$kind renders a status region with its text, an aria-hidden icon and no button',
    ({ kind, text, classes }) => {
      render(<Banner kind={kind}>{text}</Banner>)

      const status = screen.getByRole('status')
      expect(status).toHaveTextContent(text)
      expect(status.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      expect(status).toHaveClass(...classes)
    },
  )

  test.each(KINDS)(
    'a clickable $kind keeps a button inside the status region',
    ({ kind, text, classes }) => {
      const onClick = vi.fn()
      render(
        <Banner kind={kind} onClick={onClick}>
          {text}
        </Banner>,
      )

      const status = screen.getByRole('status')
      const button = screen.getByRole('button', { name: text })
      expect(status).toContainElement(button)
      expect(button).not.toHaveAttribute('role')
      expect(button).toHaveClass(
        ...classes,
        'focus-visible:outline',
        'focus-visible:outline-primary',
      )
      fireEvent.click(button)
      expect(onClick).toHaveBeenCalledOnce()
    },
  )
})
