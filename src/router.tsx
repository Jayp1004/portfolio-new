// oxlint-disable react/only-export-components
/**
 * A small router for three prerendered pages. It does what the site needs from react-router at a tenth of
 * the size: pages swap without a reload, Back and Forward work, links keep their normal browser behaviour
 * (new tab, copy link address), and the build renders each page at a fixed address.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'

export interface Location {
  pathname: string
  hash: string
  /** Changes on every navigation, even to the same address */
  key: string
  /** Data passed with navigate(), such as { flash: true } */
  state: unknown
}

interface Router {
  location: Location
  navigate: (to: string, options?: { state?: unknown }) => void
}

const RouterContext = createContext<Router | null>(null)

/** Trailing slashes are ignored, so /work/x/ and /work/x are the same page */
const clean = (pathname: string) => pathname.replace(/\/+$/, '') || '/'

function fromWindow(): Location {
  const h = window.history.state as { key?: string; usr?: unknown } | null
  return { pathname: clean(window.location.pathname), hash: window.location.hash, key: h?.key ?? 'default', state: h?.usr ?? null }
}

/** A case study's slug from its address */
const slugOf = (pathname: string) => /^\/work\/([^/]+)$/.exec(pathname)?.[1] ?? null

/** The case-study title for `slug` on the current page ([data-vt-title]), if it is on screen */
function titleOnScreen(slug: string | null): HTMLElement | undefined {
  if (!slug) return undefined
  return [...document.querySelectorAll<HTMLElement>('[data-vt-title]')].find((el) => {
    const r = el.getBoundingClientRect()
    return el.dataset.vtTitle === slug && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight
  })
}

/**
 * Swaps the page inside a view transition, where the browser has them: the case-study title on the page
 * being left grows (or shrinks) into the same title on the new page, the name at the top of each page
 * (named in global.css) moves to where the new page has it, and the rest of the page cross-fades.
 * Without view transitions, with reduced motion, or within one page, the swap is instant.
 */
function swap(update: () => void, from: string, to: string) {
  if (from === to || !('startViewTransition' in document) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update()
    return
  }
  const slug = slugOf(to) ?? slugOf(from)
  const before = titleOnScreen(slug)
  if (before) before.style.viewTransitionName = 'case-title'
  let after: HTMLElement | undefined
  const vt = document.startViewTransition(() => {
    // flushSync: the new page, and its scroll position (ScrollManager), are in place before the browser
    // captures it. Its entrance animations (the card, the name's letters) are skipped: the transition is the entrance.
    flushSync(update)
    let id = ''
    try {
      id = decodeURIComponent(window.location.hash.slice(1))
    } catch {
      // A malformed hash names no element
    }
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' })
    document.querySelectorAll('[data-enter], [data-splash-target] *').forEach((n) => n.getAnimations().forEach((a) => a.finish()))
    after = before ? titleOnScreen(slug) : undefined
    if (after) after.style.viewTransitionName = 'case-title'
  })
  vt.finished.finally(() => {
    if (before) before.style.viewTransitionName = ''
    if (after) after.style.viewTransitionName = ''
  })
}

export function BrowserRouter({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState(fromWindow)
  // The page being shown, for swap() to know what it is leaving
  const pathRef = useRef(location.pathname)
  useEffect(() => {
    pathRef.current = location.pathname
  }, [location.pathname])

  useEffect(() => {
    const onPop = () => {
      const next = fromWindow()
      swap(() => setLocation(next), pathRef.current, next.pathname)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = useCallback((to: string, { state = null }: { state?: unknown } = {}) => {
    const url = new URL(to, window.location.href)
    const key = Math.random().toString(36).slice(2, 10)
    const next = { pathname: clean(url.pathname), hash: url.hash, key, state }
    window.history.pushState({ key, usr: state }, '', url.pathname + url.search + url.hash)
    swap(() => setLocation(next), pathRef.current, next.pathname)
  }, [])

  const value = useMemo(() => ({ location, navigate }), [location, navigate])
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
}

/** For the build: renders the app as if the browser were at `location`. */
export function StaticRouter({ location, children }: { location: string; children: ReactNode }) {
  const value = useMemo<Router>(() => {
    const url = new URL(location, 'http://build.local')
    return { location: { pathname: clean(url.pathname), hash: url.hash, key: 'default', state: null }, navigate: () => {} }
  }, [location])
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
}

function useRouter(): Router {
  const r = useContext(RouterContext)
  if (!r) throw new Error('Router hooks must be used inside BrowserRouter or StaticRouter')
  return r
}

export const useLocation = () => useRouter().location
export const useNavigate = () => useRouter().navigate

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string }

/** An ordinary link that swaps the page in place on a plain left click. */
export function Link({ to, onClick, target, ...rest }: LinkProps) {
  const { navigate } = useRouter()
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (target && target !== '_self') return
    e.preventDefault()
    navigate(to)
  }
  return <a href={to} target={target} onClick={handle} {...rest} />
}
