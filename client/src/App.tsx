import { Outlet, Route, Routes } from 'react-router'
import { SiteHeader } from './components/SiteHeader'
import { useCollection } from './hooks/useCollection'
import { CollectionPage } from './pages/CollectionPage'
import { DiscoverPage } from './pages/DiscoverPage'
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
        <Route
          path="/collection"
          element={
            <CollectionPage
              collection={collection.entries}
              isSample={collection.isSample}
              onRatingChange={collection.changeRating}
              onStatusChange={collection.changeStatus}
              onRemove={collection.removeGame}
            />
          }
        />
        <Route
          path="/discover"
          element={<DiscoverPage collection={collection.entries} isSample={collection.isSample} onAddGame={collection.addGame} />}
        />
        <Route
          path="/gaming-dna"
          element={<GamingDnaPage collection={collection.entries} isSample={collection.isSample} />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="/login" element={<LogInPage />} />
      <Route path="/signup" element={<SignUpPage />} />
    </Routes>
  )
}

interface MainLayoutProps {
  collection: ReturnType<typeof useCollection>
}

// The header, then either the page (Outlet), or a loading or error message while
// the collection isn't ready. Pages never have to handle that themselves.
function MainLayout({ collection }: MainLayoutProps) {
  return (
    <>
      <SiteHeader />
      {collection.saveError && (
        <div className="save-error" role="alert">
          <p>{collection.saveError}</p>
          <button type="button" onClick={collection.dismissSaveError}>
            Dismiss
          </button>
        </div>
      )}
      {collection.loading ? (
        <main className="page">
          <p className="loading-message" role="status">
            Loading your collection…
          </p>
        </main>
      ) : collection.loadError ? (
        <main className="page">
          <div className="empty-state" role="alert">
            <p>{collection.loadError}</p>
            <button type="button" onClick={collection.retry}>
              Try again
            </button>
          </div>
        </main>
      ) : (
        <Outlet />
      )}
    </>
  )
}

export default App
