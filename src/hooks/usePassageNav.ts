import { useCallback } from 'react'
import { useLocation, useNavigate } from '../router'
import type { Passage } from '../content/passages'

/** Scrolls a passage into view and flashes it so the eye lands on it. */
export function flashElement(el: HTMLElement) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
  el.classList.remove('flash')
  void el.offsetWidth
  el.classList.add('flash')
  window.setTimeout(() => el.classList.remove('flash'), 2500)
}

/** Opens a passage: scrolls to it on this page, or goes to its page with the passage in the hash. */
export function usePassageNav() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return useCallback(
    (p: Passage) => {
      if (p.path === pathname) {
        const el = document.getElementById(p.id)
        if (el) flashElement(el)
        return
      }
      navigate(`${p.path}#${p.id}`, { state: { flash: true } })
    },
    [navigate, pathname],
  )
}
