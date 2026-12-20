// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('button', () => {
  it('defaults to button and supports submit', () => {
    render(
      <>
        <Button>Default</Button>
        <Button type="submit">Submit</Button>
      </>,
    )

    expect(screen.getByRole('button', { name: 'Default' })).toHaveAttribute(
      'type',
      'button',
    )
    expect(screen.getByRole('button', { name: 'Submit' })).toHaveAttribute(
      'type',
      'submit',
    )
  })

  it('respects disabled state', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(
      <>
        <Button onClick={onClick}>Enabled</Button>
        <Button disabled onClick={onClick}>
          Disabled
        </Button>
      </>,
    )

    await user.click(screen.getByRole('button', { name: 'Enabled' }))
    await user.click(screen.getByRole('button', { name: 'Disabled' }))

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Disabled' })).toBeDisabled()
  })

  it('merges styles and forwards refs', () => {
    let buttonRef: HTMLButtonElement | null = null
    render(
      <Button
        ref={(element) => {
          buttonRef = element
        }}
        variant="outline"
        className="custom-class"
      >
        Styled
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Styled' })
    expect(button).toHaveClass('custom-class', 'border-border')
    expect(buttonRef).toBe(button)
  })
})
