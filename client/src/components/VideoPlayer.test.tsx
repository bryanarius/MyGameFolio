import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { GameVideo } from '../types/collection'
import { VideoPlayer } from './VideoPlayer'

const trailer: GameVideo = { title: 'Launch Trailer', youtubeId: 'FqBj2IGg6Uw' }
const gameplay: GameVideo = { title: 'Gameplay video', youtubeId: '7XKSMt7NW6Q' }

describe('VideoPlayer', () => {
  it('shows a play button, not YouTube’s player, until someone presses play', () => {
    const { container } = render(<VideoPlayer videos={[trailer]} />)

    expect(screen.getByRole('button', { name: 'Play Launch Trailer' })).toBeInTheDocument()
    expect(container.querySelector('iframe')).toBeNull()
  })

  it('loads the privacy-enhanced player on play, and moves focus to it', async () => {
    const user = userEvent.setup()
    render(<VideoPlayer videos={[trailer]} />)

    await user.click(screen.getByRole('button', { name: 'Play Launch Trailer' }))

    const player = screen.getByTitle('Launch Trailer')
    expect(player).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/FqBj2IGg6Uw?autoplay=1')
    expect(player).toHaveFocus()
  })

  // Focus stays where it was: a dialog opening the player decides where it goes.
  it('skips the play button when told to start playing, without taking focus', () => {
    render(<VideoPlayer videos={[trailer]} startPlaying />)

    expect(screen.queryByRole('button', { name: 'Play Launch Trailer' })).not.toBeInTheDocument()
    expect(screen.getByTitle('Launch Trailer')).not.toHaveFocus()
  })

  it('starts at the video it is told to', () => {
    render(<VideoPlayer videos={[trailer, gameplay]} startPlaying startAt={1} />)

    expect(screen.getByTitle('Gameplay video')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Gameplay video/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('lists the other videos only when there’s more than one', () => {
    const { rerender } = render(<VideoPlayer videos={[trailer]} />)
    expect(screen.queryByRole('list', { name: 'More videos' })).not.toBeInTheDocument()

    rerender(<VideoPlayer videos={[trailer, gameplay]} />)
    expect(within(screen.getByRole('list', { name: 'More videos' })).getAllByRole('button')).toHaveLength(2)
  })

  it('plays the video picked from the list, and marks it as the current one', async () => {
    const user = userEvent.setup()
    render(<VideoPlayer videos={[trailer, gameplay]} />)
    const choices = within(screen.getByRole('list', { name: 'More videos' }))

    expect(choices.getByRole('button', { name: 'Launch Trailer' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(choices.getByRole('button', { name: 'Gameplay video' }))

    expect(screen.getByTitle('Gameplay video')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/7XKSMt7NW6Q?autoplay=1',
    )
    expect(choices.getByRole('button', { name: 'Gameplay video' })).toHaveAttribute('aria-pressed', 'true')
    expect(choices.getByRole('button', { name: 'Launch Trailer' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('shows nothing when there are no videos', () => {
    const { container } = render(<VideoPlayer videos={[]} />)

    expect(container).toBeEmptyDOMElement()
  })
})
