import { CASE_STUDIES, type CaseSlug } from './content/caseStudies'

export type PageKind = { kind: 'home' } | { kind: 'cv' } | { kind: 'case'; slug: CaseSlug } | { kind: 'notFound' }

/** A malformed address such as /work/%E0 must give the not-found page, not an error */
export function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

/**
 * Which page an address shows: home, a case study, or not found for everything else.
 * App renders from it, and main.tsx uses it to hydrate the prerendered 404 page at whatever unknown
 * address served it.
 */
export function pageFor(pathname: string): PageKind {
  if (pathname === '/') return { kind: 'home' }
  if (pathname === '/cv') return { kind: 'cv' }
  const m = /^\/work\/([^/]+)$/.exec(pathname)
  const slug = m ? safeDecode(m[1]) : ''
  // Own keys only: "constructor" or "toString" in the address must give the not-found page, not a crash
  if (m && Object.hasOwn(CASE_STUDIES, slug)) return { kind: 'case', slug: slug as CaseSlug }
  return { kind: 'notFound' }
}
