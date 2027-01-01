import { Outlet, Route, Routes, useLocation } from 'react-router'
import { LoadingMessage } from './components/LoadingMessage'
import { SampleBanner } from './components/SampleBanner'
import { SiteFooter } from './components/SiteFooter'
import { SiteHeader } from './components/SiteHeader'
import { useCollection } from './hooks/useCollection'
import { CollectionPage } from './pages/CollectionPage'
import { DiscoverPage } from './pages/DiscoverPage'
import { GameDetailsPage } from './pages/GameDetailsPage'
import { GamingDnaPage } from './pages/GamingDnaPage'
import { LandingPage } from './pages/LandingPage'
import { LogInPage } from './pages/LogInPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { SignUpPage } from './pages/SignUpPage'
import './App.css'

function App() {
  // The collection lives above the routes, so every page shares it and changes
  // survive moving between them. The hook decides whose collection it is.
  const collection = useCollection()

  return (
    <Routes>
      {/* A layout route: no path of its own, it wraps the pages inside it.
          Those pages get the site header; the account pages below don't. */}
      <Route element={<MainLayout collection={collection} />}>
        <Route path="/" element={<LandingPage />} />
        {/* A second layout route: only the pages that show the collection wait
            for it. The landing and 404 pages above and below don't need it. */}
        <Route element={<CollectionGate collection={collection} />}>
          <Route
            path="/collection"
            element={
              <CollectionPage
                collection={collection.entries}
                onEdit={collection.editEntry}
                onRemove={collection.removeGame}
              />
            }
          />
          <Route
            path="/discover"
            element={<DiscoverPage collection={collection.entries} onAddGame={collection.addGame} />}
          />
          <Route
            path="/gaming-dna"
            element={<GamingDnaPage collection={collection.entries} isSample={collection.isSample} />}
          />
          <Route
            path="/games/:igdbId"
            element={
              <GameDetailsPage
                collection={collection.entries}
                onAddGame={collection.addGame}
                onEditEntry={collection.editEntry}
              />
            }
          />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="/login" element={<LogInPage />} />
      <Route path="/signup" element={<SignUpPage />} />
    </Routes>
  )
}

interface CollectionProps {
  collection: ReturnType<typeof useCollection>
}

// The header, any save error, the page (Outlet), then the footer.
function MainLayout({ collection }: CollectionProps) {
  // On the landing page the header floats over the hero's art. Not while a
  // save error shows: the error strip comes right after the header, and a
  // floating header would sit on top of it.
  const { pathname } = useLocation()
  const overlay = pathname === '/' && !collection.saveError

  return (
    <>
      <SiteHeader overlay={overlay} />
      {collection.saveError && (
        <div className="save-error" role="alert">
          <p>{collection.saveError}</p>
          <button type="button" onClick={collection.dismissSaveError}>
            Dismiss
          </button>
        </div>
      )}
      <Outlet />
      <SiteFooter />
    </>
  )
}

// The page (Outlet), with the sample banner above it when nobody's signed in,
// or a loading or error message while the collection isn't
// ready. Pages never have to handle that themselves.
function CollectionGate({ collection }: CollectionProps) {
  if (collection.loading) {
    return (
      <main className="page">
        <LoadingMessage />
      </main>
    )
  }
  if (collection.loadError) {
    return (
      <main className="page">
        <div className="empty-state" role="alert">
          <p>{collection.loadError}</p>
          <button type="button" onClick={collection.retry}>
            Try again
          </button>
        </div>
      </main>
    )
  }
  return (
    <>
      {collection.isSample && <SampleBanner />}
      <Outlet />
    </>
  )
}

export default App
