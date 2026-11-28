# Jay Patel, portfolio

React 19 + Vite + TypeScript. The "card catalogue" design: a drawer of index cards holding every passage on the site, which rise when you ask a question.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload. Renders in the browser only (no prerendered HTML). |
| `npm run build` | Type-check, build, then prerender every page into `dist/` (see below). |
| `npm run preview` | Serves `dist/` the way Vercel will: same headers, clean URLs, `404.html` for unknown addresses. |
| `npm run lint` | oxlint. |
| `npm run og` | Redraws the link-preview images in `public/og/` and `public/apple-touch-icon.png`. Run it after changing a page title or description. |

## How a build works

1. `vite build` builds the browser app.
2. `vite build --ssr src/entry-server.tsx` builds the same app for Node.
3. `scripts/prerender.mjs` renders `/`, both case studies and the 404 page to HTML. It writes `dist/index.html`, `dist/work/<slug>.html` and `dist/404.html`, plus `sitemap.xml` and `robots.txt`, inlines the stylesheet, and preloads the font.

In the browser, `src/main.tsx` hydrates the prerendered HTML: it attaches to it instead of drawing the page again.

The site address used in canonical links, the sitemap and preview images is set in `src/content/seo.ts`. It defaults to `https://jay-portfolio-alpha.vercel.app`; set `VITE_SITE_URL` to change it.

## Where things are

- `src/content/`: all site text (passages, case studies, sections, SEO).
- `src/router.tsx` and `src/routes.ts`: a small in-house router. There are three kinds of page: home, a case study, and not found.
- `src/hooks/useReveal.ts`: scroll reveals, using CSS and one shared IntersectionObserver.
- `vercel.json`: clean URLs, caching, and the security headers including the content security policy. If you add a script, font or image from another site, allow it there or it will be blocked.

## Deploying

Vercel reads `vercel.json`, which sets the build command (`npm run build`) and the output folder (`dist`).
# portfolio-new
