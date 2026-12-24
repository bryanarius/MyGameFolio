import { Link } from 'react-router'
import { usePageTitle } from '../hooks/usePageTitle'

export function NotFoundPage() {
  usePageTitle('Page not found')

  return (
    <main className="page">
      <h1>Page not found</h1>
      <p className="page-description">
        That page doesn’t exist. <Link to="/collection">Go to My Collection</Link>
      </p>
    </main>
  )
}
