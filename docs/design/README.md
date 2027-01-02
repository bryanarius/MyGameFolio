# Design

How MyGameFolio was designed, stage by stage: the user flow, low-fidelity wireframes, high-fidelity mockups for Version 1, and the Version 2 "Backlit" redesign. The [project outline](../planning/project-outline.md) came first and defines the goals, users, scope, screens, and data.

## User Flow

The user flow maps every path through Version 1 before implementation: entry for visitors and logged-in users, sign-up and login, collection actions, search, and stats. It also covers the states that are easy to miss, such as loading, failed saves, expired sessions, and unknown URLs. Version 2's recommendations flow is shown dashed.

**Key:** green = start, blue = screen, yellow = decision, gray = state or message, red = error, dashed box = go to another section.

### 1. Entry

![User Flow: Entry](user-flow/1-entry.png)

<details>
<summary><strong>View the other 5 sections</strong></summary>

### 2. Sign Up, Log In, Log Out

![User Flow: Sign Up, Log In, Log Out](user-flow/2-sign-up-log-in.png)

### 3. Collection Actions

![User Flow: Collection Actions](user-flow/3-collection-actions.png)

### 4. Search And Add

![User Flow: Search And Add](user-flow/4-search-and-add.png)

### 5. Stats

![User Flow: Stats](user-flow/5-stats.png)

### 6. Version 2: Recommendations (Planned)

![User Flow: Version 2 Recommendations](user-flow/6-version-2-recommendations.png)

</details>

See the [full diagram](user-flow.png) on one page, or the editable source in [user-flow.excalidraw](user-flow.excalidraw).

## Low-Fidelity Wireframes

Low-fidelity wireframes set the layout, content, and main interactions of each Version 1 screen before visual design. The yellow notes beside each screen describe the states the drawing doesn't show, such as loading, empty, and error states.

### Collection (Home)

![Low-Fidelity Collection](low-fi/1-collection.png)

<details>
<summary><strong>View the other 4 screens</strong></summary>

### Stats

![Low-Fidelity Stats](low-fi/2-stats.png)

### Search

![Low-Fidelity Search](low-fi/3-search.png)

### Sign Up

![Low-Fidelity Sign Up](low-fi/4-sign-up.png)

### Log In

![Low-Fidelity Log In](low-fi/5-log-in.png)

</details>

The editable source is [low-fi/low-fi-wireframes.excalidraw](low-fi/low-fi-wireframes.excalidraw).

## High-Fidelity Mockups

The high-fidelity mockups set the visual design for Version 1: a dark theme with coral actions and teal accents, applied to every screen in the user flow. They use the Version 1 decisions throughout: 1–10 ratings, play statuses, and genre, platform, and status filters. (They show four statuses; Retired was added later.)

### My Collection

![High-Fidelity My Collection](high-fi/1-collection.png)

<details>
<summary><strong>View the other 8 screens</strong></summary>

### Gaming DNA (Stats)

![High-Fidelity Gaming DNA](high-fi/2-gaming-dna.png)

### Discover (Search)

![High-Fidelity Discover](high-fi/3-discover.png)

### Add Game

![High-Fidelity Add Game](high-fi/4-add-game.png)

### Edit Game

![High-Fidelity Edit Game](high-fi/5-edit-game.png)

### Empty Collection

![High-Fidelity Empty Collection](high-fi/6-empty-collection.png)

### Sign In

![High-Fidelity Sign In](high-fi/7-sign-in.png)

### Sign In Error

![High-Fidelity Sign In Error](high-fi/8-sign-in-error.png)

### Sign Up

![High-Fidelity Sign Up](high-fi/9-sign-up.png)

</details>

<details>
<summary><strong>View the 17 screens designed beyond the first plan</strong></summary>

These were designed after the first plan. Version 1 built the landing page and game details from them; the Backlit redesign below has since replaced both. The [roadmap](../planning/roadmap.md) says which of the others come next.

### Landing: Hero

![High-Fidelity Landing: Hero](high-fi/10-landing-hero.png)

### Landing: Trending Right Now

![High-Fidelity Landing: Trending Right Now](high-fi/11-landing-trending.png)

### Landing: Your Games, Your Journey

![High-Fidelity Landing: Your Games, Your Journey](high-fi/12-landing-your-journey.png)

### Landing: Gaming DNA

![High-Fidelity Landing: Gaming DNA](high-fi/13-landing-gaming-dna.png)

### Landing: Personalized Discovery

![High-Fidelity Landing: Personalized Discovery](high-fi/14-landing-discovery.png)

### Landing: Final Call to Action and Footer

![High-Fidelity Landing: Final Call to Action and Footer](high-fi/15-landing-footer.png)

### Forgot Password

![High-Fidelity Forgot Password](high-fi/16-forgot-password.png)

### Reset Password

![High-Fidelity Reset Password](high-fi/17-reset-password.png)

### Reset Email Sent

![High-Fidelity Reset Email Sent](high-fi/18-reset-email-sent.png)

### Game Details

![High-Fidelity Game Details](high-fi/19-game-details.png)

### My Profile

![High-Fidelity My Profile](high-fi/20-my-profile.png)

### Account Settings

![High-Fidelity Account Settings](high-fi/21-account-settings.png)

### Gaming Dashboard

![High-Fidelity Gaming Dashboard](high-fi/22-gaming-dashboard.png)

### Reviews and Ratings

![High-Fidelity Reviews and Ratings](high-fi/23-reviews.png)

### Write a Review

![High-Fidelity Write a Review](high-fi/24-write-review.png)

### Edit a Review

![High-Fidelity Edit a Review](high-fi/25-edit-review.png)

### Discover on Mobile (390 px)

![High-Fidelity Discover on Mobile (390 px)](high-fi/26-discover-mobile.png)

</details>

The editable design is in **[Figma](https://www.figma.com/design/AoJqZqCnzEYoyzE4emaHYp/My-GameFolio)**. The [project outline](../planning/project-outline.md) defines what Version 1 includes.

## Version 2 Design: Backlit

After Version 1 shipped, every main page was redesigned so the game art leads: big covers and screenshots on graphite, Archivo for type, and colour kept for the five play statuses. It's designed for desktop and phones, and is being built page by page. The [design notes](v2/README.md) explain what changed and why, and list all 18 screens.

![Backlit Landing Page](v2/landing-desktop.jpg)

<details>
<summary><strong>View more Version 2 screens</strong></summary>

### My Collection

![Backlit My Collection](v2/collection-desktop.jpg)

### Game Details

![Backlit Game Details](v2/game-details-desktop.jpg)

### Discover

![Backlit Discover](v2/discover-desktop.jpg)

### Gaming DNA

![Backlit Gaming DNA](v2/gaming-dna-desktop.jpg)

### Phone (390 px)

<p>
  <img src="v2/landing-phone.jpg" alt="Backlit landing page on a phone" width="240">
  <img src="v2/collection-phone.jpg" alt="Backlit collection on a phone" width="240">
  <img src="v2/discover-phone-filters.jpg" alt="Backlit Discover filters on a phone" width="240">
</p>

</details>
