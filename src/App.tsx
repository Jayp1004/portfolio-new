import { useEffect, useRef } from 'react'
import { flashElement } from './hooks/usePassageNav'
import { CaseStudy } from './pages/CaseStudy'
import { Cv } from './pages/Cv'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { pageFor, safeDecode } from './routes'
import { useLocation } from './router'

/**
 * On every route change: go to the passage named in the hash (flashing it when a source chip sent us),
 * or to the top of the new page.
 */
function ScrollManager() {
  const { pathname, hash, key, state } = useLocation()
  const first = useRef(true)
  useEffect(() => {
    const isFirst = first.current
    first.current = false
    const id = safeDecode(hash.slice(1))
    if (!id) {
      // On the first load the browser has already placed the page (top, or where a reload left it).
      if (isFirst) return
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      // A page swapped in place is silent to screen readers. Moving focus to the new page's main content
      // makes them read it, and the next Tab starts there rather than at a link on the old page.
      const main = document.getElementById('main')
      main?.focus({ preventScroll: true })
      return
    }
    // Wait a frame so the new page has rendered its ids.
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(id)
      if (!el) return
      if ((state as { flash?: boolean } | null)?.flash) flashElement(el)
      else el.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, key])
  return null
}

export default function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <ScrollManager />
      <Page />
    </>
  )
}

function Page() {
  const page = pageFor(useLocation().pathname)
  if (page.kind === 'home') return <Home />
  if (page.kind === 'case') return <CaseStudy slug={page.slug} />
  if (page.kind === 'cv') return <Cv />
  return <NotFound />
}
