// Writes a finished HTML page for every route, so search engines and link previews see the real
// content and each page's own title, description and structured data. Runs after both Vite builds:
//   vite build                                               -> dist/ (the browser app)
//   vite build --ssr src/entry-server.tsx --outDir dist-ssr  -> dist-ssr/entry-server.js
// Then: node scripts/prerender.mjs
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { cvTextSum } from './cv-sum.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const ssrDir = join(root, 'dist-ssr')

const ssr = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href)
const template = readFileSync(join(dist, 'index.html'), 'utf8')

const HEAD_MARK = '<!--app-head-->'
const ROOT_MARK = '<div id="root"></div>'
for (const mark of [HEAD_MARK, ROOT_MARK]) {
  if (!template.includes(mark)) throw new Error(`index.html is missing ${mark}`)
}

// The splash's inline decision script must be allowed by its hash in the CSP (vercel.json), or the
// browser blocks it. Fail the build if the script changed and the hash was not updated.
const INLINE_SCRIPT = /<script>([\s\S]*?)<\/script>/g
const csp = JSON.stringify(JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')).headers)
for (const [, code] of template.matchAll(INLINE_SCRIPT)) {
  const hash = `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`
  if (!csp.includes(hash)) throw new Error(`vercel.json CSP script-src is missing ${hash} for an inline script in index.html`)
}
// The 404 page doesn't greet with the splash
const SPLASH = /\s*<!-- Decides before the first paint[^>]*-->\s*<script>[\s\S]*?<\/script>|\s*<!-- The splash card[^>]*-->\s*<div id="splash"[\s\S]*?<\/div>\s*<\/div>/g

// Preload the main font file, so the first paint already uses it.
const font = readdirSync(join(dist, 'assets')).find((f) => /^schibsted-grotesk-latin-wght-normal-.*\.woff2$/.test(f))
const preload = font ? `\n    <link rel="preload" href="/assets/${font}" as="font" type="font/woff2" crossorigin />` : ''

// Inline the stylesheet (under 10 KB compressed): the first paint no longer waits for a second request.
const CSS_LINK = /<link rel="stylesheet"[^>]*href="\/assets\/([^"]+\.css)"[^>]*>/
const cssMatch = template.match(CSS_LINK)
if (!cssMatch) throw new Error('index.html has no stylesheet link to inline')
const css = readFileSync(join(dist, 'assets', cssMatch[1]), 'utf8')
if (css.includes('</style')) throw new Error('stylesheet contains </style, cannot inline it')

// /work/ai-interview -> work/ai-interview.html. Served without the .html by vite preview, and by Vercel with cleanUrls.
const fileFor = (path) => (path === '/' ? 'index.html' : `${path.slice(1)}.html`)

const report = []
for (const path of ssr.PRERENDER_PATHS) {
  const meta = ssr.metaFor(path)
  const appHtml = ssr.render(path)
  // No splash on the 404 page or the CV: both should open straight away
  const page = (path === '/404' || path === '/cv' ? template.replace(SPLASH, '') : template)
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace(HEAD_MARK, ssr.headTags(meta) + preload)
    .replace(CSS_LINK, () => `<style>${css}</style>`)
    .replace(ROOT_MARK, `<div id="root" data-route="${path}">${appHtml}</div>`)
  const out = join(dist, fileFor(path))
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, page)
  report.push(`${fileFor(path).padEnd(34)} ${(page.length / 1024).toFixed(1).padStart(6)} KB  ${meta.title}`)
}

// The CV PDF is printed from /cv by `npm run cv-pdf`. Warn when the page now says something the PDF does not.
{
  const sumFile = join(root, 'scripts', 'cv-pdf.sum')
  const pageSum = cvTextSum(ssr.render('/cv'))
  const pdfSum = existsSync(sumFile) ? readFileSync(sumFile, 'utf8').trim() : ''
  if (!existsSync(join(root, 'public', 'Jay-Patel-CV.pdf')) || pdfSum !== pageSum) {
    console.warn('WARNING: public/Jay-Patel-CV.pdf is missing or out of date. Run npm run cv-pdf, then build again.')
  }
}

// Sitemap and robots: every indexable page, at the address set by VITE_SITE_URL.
const today = new Date().toISOString().slice(0, 10)
const urls = ssr.PRERENDER_PATHS.filter((p) => !ssr.metaFor(p).noindex).map((p) => `${ssr.SITE_URL}${p === '/' ? '/' : p}`)
writeFileSync(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`,
)
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${ssr.SITE_URL}/sitemap.xml\n`)

rmSync(ssrDir, { recursive: true, force: true })
console.log(`Prerendered for ${ssr.SITE_URL}\n` + report.join('\n') + `\nsitemap.xml: ${urls.length} pages, robots.txt`)
