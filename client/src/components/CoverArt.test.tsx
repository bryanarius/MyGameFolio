import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CoverArt } from './CoverArt'
import type { Game } from '../types/collection'

const game: Game = {
  igdbId: 1,
  title: 'Pragmata',
  coverUrl: null,
  releaseYear: 2026,
  genres: [],
  platforms: [],
}

describe('CoverArt', () => {
  it('shows the cover image with alt text when there is a URL', () => {
    render(<CoverArt game={{ ...game, coverUrl: 'https://example.com/cover.jpg' }} />)

    expect(screen.getByRole('img', { name: 'Pragmata cover art' })).toHaveAttribute(
      'src',
      'https://example.com/cover.jpg',
    )
  })

  it('offers the double-size IGDB cover for high-density screens', () => {
    const url = 'https://images.igdb.com/igdb/image/upload/t_cover_big/abc123.jpg'
    render(<CoverArt game={{ ...game, coverUrl: url }} />)

    expect(screen.getByRole('img')).toHaveAttribute(
      'srcset',
      `${url} 1x, https://images.igdb.com/igdb/image/upload/t_cover_big_2x/abc123.jpg 2x`,
    )
  })

  it('has no srcset for a cover that is not from IGDB', () => {
    render(<CoverArt game={{ ...game, coverUrl: 'https://example.com/cover.jpg' }} />)

    expect(screen.getByRole('img')).not.toHaveAttribute('srcset')
  })

  it('shows a placeholder instead of an image when there is no URL', () => {
    render(<CoverArt game={game} />)

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByText('P')).toBeInTheDocument()
  })

  it.each([
    ['007 First Light', '0F'],
    ['The Legend of Zelda: Ocarina of Time', 'TL'],
    ['Ōkami', 'Ō'],
    ['.hack//Infection', 'H'],
    ['ペルソナ5', 'ペ'],
    ['???', '?'],
  ])('uses the right initials for "%s"', (title, expected) => {
    render(<CoverArt game={{ ...game, title }} />)
    expect(screen.getByText(expected)).toBeInTheDocument()
  })
})
