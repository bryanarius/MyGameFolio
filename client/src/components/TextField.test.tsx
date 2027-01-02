import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TextField } from './TextField'

describe('TextField', () => {
  it('labels the input and passes its props through', () => {
    render(<TextField label="Email address" name="email" type="email" required />)

    const input = screen.getByLabelText('Email address')
    expect(input).toHaveAttribute('name', 'email')
    expect(input).toHaveAttribute('type', 'email')
    expect(input).toBeRequired()
  })

  it('reads the hint out with the input', () => {
    render(<TextField label="Password" hint="Use at least 8 characters." />)

    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Use at least 8 characters.')
  })

  it('gives each field its own id, so two labels never point at one input', () => {
    render(
      <>
        <TextField label="First" />
        <TextField label="Second" />
      </>,
    )

    expect(screen.getByLabelText('First')).not.toBe(screen.getByLabelText('Second'))
  })
})
