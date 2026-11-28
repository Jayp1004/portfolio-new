import { useEffect } from 'react'
import { SITE_URL, type PageMeta } from '../content/seo'

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = value
}

/**
 * Keeps the title and the main head tags in step when the visitor moves between pages in the browser.
 * The full set, including structured data, is written into each page's HTML at build time.
 */
export function useHead(m: PageMeta) {
  useEffect(() => {
    const url = `${SITE_URL}${m.path === '/' ? '/' : m.path}`
    document.title = m.title
    setMeta('name', 'description', m.description)
    setMeta('property', 'og:title', m.title)
    setMeta('property', 'og:description', m.description)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', SITE_URL + m.image)
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (canonical && !m.noindex) canonical.href = url
  }, [m])
}
