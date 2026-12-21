import { useState } from 'react'
import { Outlet, Route, Routes } from 'react-router'
import { SiteHeader } from './components/SiteHeader'
import { CollectionPage } from './pages/CollectionPage'
import { DiscoverPage } from './pages/DiscoverPage'
import { GamingDnaPage } from './pages/GamingDnaPage'
import { LogInPage } from './pages/LogInPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { SignUpPage } from './pages/SignUpPage'
import { sampleCollection } from './data/sampleCollection'
import { addGame, updateRating, updateStatus } from './lib/updateCollection'
import type { CollectionEntry, Game, PlayStatus } from './types/collection'
import './App.css'

function App() {
  // The collection lives above the routes, so both pages share it and changes
  // survive moving between them. A page's own state resets when you leave it.
  const [collection, setCollection] = useState<CollectionEntry[]>(sampleCollection)

  // Functional updates (prev => ...) always start from the latest state,
  // even if several updates happen before React re-renders.
  function handleRatingChange(id: string, rating: number | null) {
    setCollection((prev) => updateRating(prev, id, rating))
  }

  function handleStatusChange(id: string, status: PlayStatus) {
    setCollection((prev) => updateStatus(prev, id, status))
  }

  function handleAddGame(game: Game) {
    // Created out here because React may run the update function more than once.
    const details = { id: crypto.randomUUID(), addedAt: new Date().toISOString() }
    setCollection((prev) => addGame(prev, game, details))
  }

  return (
    <Routes>
      {/* A layout route: no path of its own, it wraps the pages inside it.
          Those pages get the site header; the account pages below don't. */}
      <Route element={<MainLayout />}>
        <Route
          path="/"
          element={
            <CollectionPage
              collection={collection}
              onRatingChange={handleRatingChange}
              onStatusChange={handleStatusChange}
            />
          }
        />
        <Route path="/discover" element={<DiscoverPage collection={collection} onAddGame={handleAddGame} />} />
        <Route path="/gaming-dna" element={<GamingDnaPage collection={collection} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="/login" element={<LogInPage />} />
      <Route path="/signup" element={<SignUpPage />} />
    </Routes>
  )
}

// Outlet is where the matching page inside the layout route appears.
function MainLayout() {
  return (
    <>
      <SiteHeader />
      <Outlet />
    </>
  )
}

export default App
