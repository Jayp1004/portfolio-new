import '@fontsource-variable/schibsted-grotesk'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from './router'
import App from './App'
import { pageFor } from './routes'
import { Providers } from './Providers'
import { runSplash } from './splash'
import { installPointerFx } from './pointerFx'
import './styles/global.css'

const container = document.getElementById('root')!
const app = (
  <StrictMode>
    <BrowserRouter>
      <Providers>
        <App />
      </Providers>
    </BrowserRouter>
  </StrictMode>
)

// Prerendered pages name their route on the root. Hydrate when it matches this address, or when the host
// served the 404 page for an address that is not a page. Otherwise (the dev server) render from scratch.
const here = window.location.pathname.replace(/\/+$/, '') || '/'
const route = container.dataset.route
const prerendered = route === here || (route === '/404' && pageFor(here).kind === 'notFound')
if (prerendered && container.firstElementChild) {
  hydrateRoot(container, app)
} else {
  container.textContent = ''
  createRoot(container).render(app)
}
runSplash()
installPointerFx()
