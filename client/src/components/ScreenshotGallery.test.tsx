import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ScreenshotGallery } from './ScreenshotGallery'

const shot = (id: string) => `https://images.igdb.com/igdb/image/upload/t_screenshot_big/${id}.jpg`
const shots = [shot('sc1'), shot('sc2'), shot('sc3')]

function renderGallery(screenshots = shots) {
  const user = userEvent.setup()
  const { container } = render(<ScreenshotGallery screenshots={screenshots} title="Celeste" />)
  // The dialog stays in the page when closed, just hidden, so find it directly.
  const dialog = container.querySelector('dialog')!
  return { user, dialog }
}

describe('ScreenshotGallery', () => {
  it('shows a lighter size of each screenshot in the grid', () => {
    renderGallery()

    const buttons = screen.getAllByRole('button', { name: /View screenshot/ })
    expect(buttons).toHaveLength(3)
    expect(buttons[0].querySelector('img')).toHaveAttribute(
      'src',
      'https://images.igdb.com/igdb/image/upload/t_screenshot_med/sc1.jpg',
    )
  })

  it('shows only the first three, with how many more on the last', async () => {
    const five = [...shots, shot('sc4'), shot('sc5')]
    const { user } = renderGallery(five)

    const buttons = screen.getAllByRole('button', { name: /View screenshot/ })
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'View screenshot 1 of 5',
      'View screenshot 2 of 5',
      'View screenshot 3 of 5',
    ])
    expect(buttons[2]).toHaveTextContent('+2')

    // The viewer still reaches the ones the grid leaves out.
    await user.click(buttons[2])
    await user.click(screen.getByRole('button', { name: 'Next screenshot' }))
    expect(screen.getByText('4 / 5')).toBeInTheDocument()
  })

  it('shows no count when every screenshot fits', () => {
    renderGallery()

    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument()
  })

  it('opens the one picked, full size, in the dialog', async () => {
    const { user, dialog } = renderGallery()
    expect(dialog.open).toBe(false)

    await user.click(screen.getByRole('button', { name: 'View screenshot 2 of 3' }))

    expect(dialog.open).toBe(true)
    expect(screen.getByRole('img', { name: 'Celeste, screenshot 2 of 3' })).toHaveAttribute(
      'src',
      'https://images.igdb.com/igdb/image/upload/t_1080p/sc2.jpg',
    )
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
  })

  it('goes to the next and previous screenshots, wrapping around at the ends', async () => {
    const { user } = renderGallery()
    await user.click(screen.getByRole('button', { name: 'View screenshot 3 of 3' }))

    await user.click(screen.getByRole('button', { name: 'Next screenshot' }))
    expect(screen.getByText('1 / 3')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Previous screenshot' }))
    expect(screen.getByText('3 / 3')).toBeInTheDocument()
  })

  it('moves with the arrow keys', async () => {
    const { user } = renderGallery()
    await user.click(screen.getByRole('button', { name: 'View screenshot 1 of 3' }))

    await user.keyboard('{ArrowRight}')
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(screen.getByText('3 / 3')).toBeInTheDocument()
  })

  it('closes with the Close button, and focus goes back to the screenshot that was opened', async () => {
    const { user, dialog } = renderGallery()
    const opener = screen.getByRole('button', { name: 'View screenshot 2 of 3' })
    await user.click(opener)

    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(dialog.open).toBe(false)
    expect(screen.queryByText('2 / 3')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('keeps its state in step when the browser closes the dialog itself, as on Escape', async () => {
    const { user, dialog } = renderGallery()
    await user.click(screen.getByRole('button', { name: 'View screenshot 1 of 3' }))

    // What a browser does on Escape: close the dialog, which fires "close".
    dialog.close()

    expect(await screen.findByRole('button', { name: 'View screenshot 1 of 3' })).toBeInTheDocument()
    expect(screen.queryByText('1 / 3')).not.toBeInTheDocument()
  })

  it('disables Previous and Next when there’s only one screenshot', async () => {
    const { user } = renderGallery([shot('sc1')])
    await user.click(screen.getByRole('button', { name: 'View screenshot 1 of 1' }))

    expect(screen.getByRole('button', { name: 'Next screenshot' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Previous screenshot' })).toBeDisabled()
  })

  it('shows nothing when there are no screenshots', () => {
    const { container } = render(<ScreenshotGallery screenshots={[]} title="Celeste" />)

    expect(container).toBeEmptyDOMElement()
  })
})
