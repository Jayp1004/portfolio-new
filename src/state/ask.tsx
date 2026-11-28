import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Answer } from '../search/bm25'
import { AskContext, QueryContext, SEARCH } from './askContext'

export function AskProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState('')
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [hotId, setHotId] = useState<string | null>(null)
  const [askCount, setAskCount] = useState(0)
  const heroRef = useRef<HTMLElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const ask = useCallback((q: string, fromUser = false) => {
    setAnswer(SEARCH.answer(q))
    setAskCount((n) => n + 1)
    setHotId(null)
    if (fromUser && heroRef.current) revealHero(heroRef.current)
  }, [])

  const value = useMemo(
    () => ({ setQuery, answer, ask, hotId, setHotId, askCount, heroRef, inputRef }),
    [answer, ask, hotId, askCount],
  )
  return (
    <AskContext.Provider value={value}>
      <QueryContext.Provider value={query}>{children}</QueryContext.Provider>
    </AskContext.Provider>
  )
}

/** Brings the drawer into view when less than 70% of it is visible. */
function revealHero(hero: HTMLElement) {
  const r = hero.getBoundingClientRect()
  const vh = window.innerHeight
  const seen = Math.min(r.bottom, vh) - Math.max(r.top, 0)
  if (seen > Math.min(r.height, vh) * 0.7) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const wide = window.matchMedia('(min-width: 1000px)').matches
  hero.scrollIntoView({ block: wide ? 'start' : 'nearest', behavior: reduce ? 'auto' : 'smooth' })
}
