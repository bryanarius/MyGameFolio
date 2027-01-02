# Version 2 Design: Backlit

A redesign of every main page, made in Figma after Version 1 shipped. The pages move to it one at a time: the header, landing page, My collection and game details are built and live; Discover, Gaming DNA and the sign-in pages come next (see the [roadmap](../../planning/roadmap.md)).

The editable source is the **V2 · Backlit** page of the [Figma file](https://www.figma.com/design/AoJqZqCnzEYoyzE4emaHYp/My-GameFolio?node-id=177-55). These images are snapshots of it, exported at 1× as JPEG to keep the repo small. If a design changes in Figma, export it again.

## Why redesign

A review of Version 1 found five problems:

1. **A generic look.** Inter on navy with coral and teal could belong to any app.
2. **The same header block on every page** (small label, heading, subtitle, stat tiles), with stats that repeat the tab counts below them.
3. **Small artwork.** Covers and screenshots sat in small boxed tiles instead of leading the page.
4. **Cards that look like forms.** Each collection card had two dropdowns, and the Gaming DNA bars used colours that meant nothing.
5. **Everything in the same bordered, rounded card,** with 10 different corner radii.

## The direction

The game art is the light source: big covers and screenshots, with the interface sitting quietly on graphite around them.

| Role | Colour |
| --- | --- |
| Background | `#1C1F26` graphite |
| Raised surface | `#272B34` |
| Border | `#353A46` |
| Text | `#E8EBF0`, secondary `#9097A6` |
| Action | `#FF5E7A` coral |
| Playing | `#4CC38A` |
| Backlog | `#E9A23B` |
| Completed | `#6E9BFF` |
| Dropped | `#EF6461` |
| Retired | `#B49BFA` |

- **Type:** Archivo, with its heaviest, widest style for headings (Archivo Black in Figma) and regular widths for everything else.
- **Colour means something.** The five status colours are the only accent colours besides coral, so a green strip always means Playing. Charts of genres and platforms are one colour.
- **Fewer boxes.** Sections are separated by space and thin lines, not cards.
- **Editing moves to the Edit modal.** Collection cards show a cover, a rating, and a status strip, with no dropdowns.

## Screens

Desktop frames are 1440 px wide; phone frames are 390 px.

| Page | Desktop | Phone |
| --- | --- | --- |
| Landing | [landing-desktop.jpg](landing-desktop.jpg) | [landing-phone.jpg](landing-phone.jpg) |
| Discover | [discover-desktop.jpg](discover-desktop.jpg) | [discover-phone.jpg](discover-phone.jpg), [filters open](discover-phone-filters.jpg) |
| Game details | [game-details-desktop.jpg](game-details-desktop.jpg) | [game-details-phone.jpg](game-details-phone.jpg) |
| My collection | [collection-desktop.jpg](collection-desktop.jpg) | [collection-phone.jpg](collection-phone.jpg) |
| Gaming DNA | [gaming-dna-desktop.jpg](gaming-dna-desktop.jpg) | [gaming-dna-phone.jpg](gaming-dna-phone.jpg) |
| Sign up | [sign-up-desktop.jpg](sign-up-desktop.jpg) | [sign-up-phone.jpg](sign-up-phone.jpg) |
| Sign in | [sign-in-desktop.jpg](sign-in-desktop.jpg) | [sign-in-phone.jpg](sign-in-phone.jpg), [with an error](sign-in-phone-error.jpg) |
| Profile | [profile-desktop.jpg](profile-desktop.jpg) | [profile-phone.jpg](profile-phone.jpg) |

The numbers in the Gaming DNA and Profile designs are calculated from the sample collection. The counts on Discover ("552 games", "Page 1 of 69") are placeholders. The profile page needs new server routes; they're listed in the [roadmap](../../planning/roadmap.md#profile-page-after-the-items-above-before-version-2).

Game covers and screenshots come from IGDB and belong to their publishers.
