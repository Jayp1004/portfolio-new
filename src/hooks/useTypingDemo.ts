import { useEffect } from 'react'
import { DEMO_QUESTION } from '../content/site'
import { onSplashDone } from '../splash'
import { useAsk } from '../state/askContext'

/** After the splash has lifted (or straight away without one), so the cards have dropped in first */
const START_MS = 1500
const CHAR_MS = 42
/** Once per visit: the demo doesn't replay when someone comes back from a case study. */
let demoDone = false

/**
 * After the cards drop in, types a sample question into the ask box and answers it, so a first-time
 * visitor sees what the drawer does. Any input from the visitor finishes it at once.
 */
export function useTypingDemo() {
  const { setQuery, ask, inputRef } = useAsk()

  useEffect(() => {
    if (demoDone) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      demoDone = true
      setQuery(DEMO_QUESTION)
      ask(DEMO_QUESTION)
      return
    }

    const timers: number[] = []
    let detach = () => {}
    const finish = () => {
      if (demoDone) return
      demoDone = true
      timers.forEach((t) => window.clearTimeout(t))
      setQuery(DEMO_QUESTION)
      ask(DEMO_QUESTION)
      detach()
    }
    // The visitor reached for the ask box: stop and leave it empty for them.
    const yieldBox = () => {
      demoDone = true
      timers.forEach((t) => window.clearTimeout(t))
      setQuery('')
      detach()
    }
    const interrupt = (e: Event) => {
      if (e.target === inputRef.current) yieldBox()
      else finish()
    }
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
    // Listens only once the splash is gone: the click that skips the splash shouldn't also skip the demo.
    const start = () => {
      if (demoDone) return
      detach = () => events.forEach((n) => window.removeEventListener(n, interrupt, true))
      events.forEach((n) => window.addEventListener(n, interrupt, { capture: true, passive: true }))
      for (let i = 1; i <= DEMO_QUESTION.length; i++) {
        timers.push(window.setTimeout(() => setQuery(DEMO_QUESTION.slice(0, i)), START_MS + i * CHAR_MS))
      }
      timers.push(window.setTimeout(finish, START_MS + DEMO_QUESTION.length * CHAR_MS + 260))
    }
    const unsubscribe = onSplashDone(start)

    return () => {
      unsubscribe()
      timers.forEach((t) => window.clearTimeout(t))
      detach()
    }
  }, [setQuery, ask, inputRef])
}

/** "/" jumps to the ask box from anywhere on the page, unless the visitor is typing somewhere. */
export function useSlashShortcut() {
  const { inputRef } = useAsk()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (!inputRef.current) return
      e.preventDefault()
      inputRef.current.focus()
      inputRef.current.select()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inputRef])
}
