import react from '@vitejs/plugin-react'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

interface VercelConfig {
  headers?: { source: string; headers: { key: string; value: string }[] }[]
}

/**
 * `vite preview` answers the way vercel.json makes Vercel answer, so the local check is the real one:
 * the same response headers (security policy included), /page/ and /page.html redirect to /page,
 * and an address with no page gets 404.html with status 404.
 */
function previewLikeVercel(): Plugin {
  return {
    name: 'preview-like-vercel',
    configurePreviewServer(server) {
      const dist = join(server.config.root, server.config.build.outDir)
      const vercel = JSON.parse(readFileSync(join(server.config.root, 'vercel.json'), 'utf8')) as VercelConfig
      // vercel.json sources here are plain paths with (.*) groups, which read the same as a regular expression
      const rules = (vercel.headers ?? []).map((r) => ({ re: new RegExp(`^${r.source}$`), headers: r.headers }))
      server.middlewares.use((req, res, next) => {
        const [path, query = ''] = (req.url ?? '/').split('?')
        const q = query ? `?${query}` : ''
        for (const r of rules) if (r.re.test(path)) for (const h of r.headers) res.setHeader(h.key, h.value)
        // trailingSlash: false
        if (path.length > 1 && path.endsWith('/')) {
          res.writeHead(308, { Location: path.replace(/\/+$/, '') + q })
          res.end()
          return
        }
        // cleanUrls: true
        if (path.endsWith('.html')) {
          res.writeHead(308, { Location: (path.replace(/(\/index)?\.html$/, '') || '/') + q })
          res.end()
          return
        }
        next()
      })
      // Runs after Vite has mapped /work/x to /work/x.html but before it serves that file: when there is
      // no such file, the address has no page.
      return () => {
        server.middlewares.use((req, res, next) => {
          let file = ''
          try {
            file = join(dist, decodeURIComponent((req.url ?? '/').split('?')[0]))
          } catch {
            // a malformed address such as /work/%E0 has no page
          }
          if (file && existsSync(file) && statSync(file).isFile()) return next()
          res.statusCode = 404
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(req.method === 'HEAD' ? undefined : readFileSync(join(dist, '404.html')))
        })
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ isPreview }) => ({
  plugins: [react(), previewLikeVercel()],
  // The dev server answers every address with index.html. `vite preview` serves the prerendered pages
  // the way the host will: each route's own .html file, and 404.html for anything else.
  appType: isPreview ? 'mpa' : 'spa',
}))
