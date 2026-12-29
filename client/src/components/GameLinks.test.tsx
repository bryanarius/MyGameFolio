import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import type { Game } from '../types/collection'
import { CoverLink, TitleLink } from './GameLinks'

const celeste: Game = {
  igdbId: 26226,
  title: 'Celeste',
  coverUrl: null,
  releaseYear: 2018,
  genres: ['Platform'],
  platforms: ['Switch'],
}

function renderCard() {
  render(
    <MemoryRouter>
      <article className="game-card">
        <CoverLink game={celeste} />
        <h3>
          <TitleLink game={celeste} />
        </h3>
      </article>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

describe('CoverLink and TitleLink', () => {
  it('both go to the game’s page', () => {
    const { container } = render(
      <MemoryRouter>
        <CoverLink game={celeste} />
        <TitleLink game={celeste} />
      </MemoryRouter>,
    )

    const hrefs = [...container.querySelectorAll('a')].map((link) => link.getAttribute('href'))
    expect(hrefs).toEqual(['/games/26226', '/games/26226'])
  })

  it('gives screen readers one link per game, named after the title', () => {
    renderCard()

    // The cover link is aria-hidden, so only the title link is in the accessibility tree.
    expect(screen.getAllByRole('link')).toEqual([screen.getByRole('link', { name: 'Celeste' })])
  })

  it('lets Tab reach only the title link', async () => {
    const user = renderCard()

    await user.tab()
    expect(screen.getByRole('link', { name: 'Celeste' })).toHaveFocus()
    await user.tab()
    expect(document.body).toHaveFocus()
  })
})
