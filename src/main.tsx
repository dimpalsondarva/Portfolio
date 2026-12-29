import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import type { Page } from './App.tsx'

const container = document.getElementById('root')!
const page = (container.dataset.page as Page | undefined) ?? 'home'
const app = (
  <StrictMode>
    <App page={page} />
  </StrictMode>
)

// Pre-rendered builds ship the HTML for the page; hydrate those.
// In dev the container is empty, so mount normally.
if (container.hasChildNodes()) {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}
