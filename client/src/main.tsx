import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
// Before App, so each component's own styles come after the shared ones.
import './styles/shared.css'
import App from './App.tsx'
import { AuthProvider } from './auth/AuthProvider.tsx'

// The free server sleeps when nobody uses it. Asking for anything wakes it up, so it's
// more likely to be ready by the time someone searches. The answer doesn't matter.
fetch('/api/health').catch(() => {})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
