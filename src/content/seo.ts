/**
 * What each page tells search engines and link previews. The prerender step writes these tags into
 * each page's HTML, and useHead keeps them in step when the visitor moves between pages in the browser.
 */
import { CASE_STUDIES, type CaseSlug } from './caseStudies'
import { JOURNEY, PROFILE, TOOLS } from './site'

/** The public address. Set VITE_SITE_URL at build time if the site moves to its own domain. */
export const SITE_URL: string = (
  (import.meta.env.VITE_SITE_URL as string | undefined) || 'https://jay-portfolio-alpha.vercel.app'
).replace(/\/+$/, '')

export interface PageMeta {
  path: string
  title: string
  description: string
  /** Path of the 1200×630 link-preview image */
  image: string
  imageAlt: string
  type: 'website' | 'article'
  noindex?: boolean
  jsonLd: object[]
}

const current = JOURNEY.items.find((j) => j.current)

const PERSON = {
  '@type': 'Person',
  '@id': `${SITE_URL}/#person`,
  name: PROFILE.name,
  url: `${SITE_URL}/`,
  email: `mailto:${PROFILE.email}`,
  jobTitle: current?.role,
  worksFor: { '@type': 'Organization', name: 'SolutionOne ERP' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'ITM SLS Baroda University' },
  address: { '@type': 'PostalAddress', addressLocality: 'Vadodara', addressRegion: 'Gujarat', addressCountry: 'IN' },
  sameAs: [PROFILE.github, PROFILE.linkedin],
  knowsAbout: TOOLS.find((t) => t.id === 'tools-ai')?.items.split(', '),
}

export const PRERENDER_PATHS = ['/', '/work/ai-interview', '/work/erp-faq-chatbot', '/work/hrms-ai-reporting', '/cv', '/404'] as const

const cache = new Map<string, PageMeta>()

export function metaFor(path: string): PageMeta {
  const hit = cache.get(path)
  if (hit) return hit
  const m = build(path)
  cache.set(path, m)
  return m
}

function build(path: string): PageMeta {
  if (path === '/') {
    return {
      path,
      title: 'Jay Patel | AI developer building RAG systems',
      description: PROFILE.intro,
      image: '/og/home.png',
      imageAlt: 'Jay Patel, AI developer in Vadodara, building RAG systems',
      type: 'website',
      jsonLd: [
        { '@context': 'https://schema.org', ...PERSON },
        { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Jay Patel', url: `${SITE_URL}/`, author: { '@id': PERSON['@id'] } },
      ],
    }
  }
  if (path === '/cv') {
    return {
      path,
      title: 'CV | Jay Patel',
      description: `${PROFILE.name}, ${current?.role ?? 'AI developer'} in Vadodara: experience, selected work, projects, education and skills.`,
      image: '/og/home.png',
      imageAlt: 'Jay Patel, AI developer in Vadodara, building RAG systems',
      type: 'website',
      jsonLd: [{ '@context': 'https://schema.org', '@type': 'ProfilePage', url: `${SITE_URL}/cv`, mainEntity: PERSON }],
    }
  }
  const slug = path.match(/^\/work\/([^/]+)$/)?.[1]
  if (slug && slug in CASE_STUDIES) {
    const cs = CASE_STUDIES[slug as CaseSlug]
    const url = `${SITE_URL}${path}`
    return {
      path,
      title: `${cs.title} case study | Jay Patel`,
      description: cs.dek,
      image: `/og/${cs.slug}.png`,
      imageAlt: `${cs.title}, a case study by Jay Patel`,
      type: 'article',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: `${cs.title} case study`,
          description: cs.dek,
          url,
          image: `${SITE_URL}/og/${cs.slug}.png`,
          author: PERSON,
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Jay Patel', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: `${cs.title} case study`, item: url },
          ],
        },
      ],
    }
  }
  return {
    path,
    title: 'Page not found | Jay Patel',
    description: 'There is no page at this address.',
    image: '/og/home.png',
    imageAlt: 'Jay Patel, AI developer in Vadodara, building RAG systems',
    type: 'website',
    noindex: true,
    jsonLd: [],
  }
}

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The head tags for one page, as HTML. Used by the prerender step. */
export function headTags(m: PageMeta): string {
  const url = `${SITE_URL}${m.path === '/' ? '/' : m.path}`
  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    m.noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="${m.type}" />`,
    `<meta property="og:site_name" content="Jay Patel" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(SITE_URL + m.image)}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${esc(m.imageAlt)}" />`,
    '<meta property="og:locale" content="en_IN" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    ...m.jsonLd.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`),
  ]
  return tags.join('\n    ')
}
