// This file only runs at build time (see scripts/prerender.mjs); browser hot-reload rules do not apply.
// oxlint-disable react/only-export-components
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from './router'
import App from './App'
import { Providers } from './Providers'

export { PRERENDER_PATHS, SITE_URL, headTags, metaFor } from './content/seo'

/** Renders one route to HTML at build time. See scripts/prerender.mjs. */
export function render(url: string): string {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <Providers>
          <App />
        </Providers>
      </StaticRouter>
    </StrictMode>,
  )
}
