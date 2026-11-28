import { useEffect, useState } from 'react'

/**
 * Index of the section being read: the last one whose top has passed 40% of the viewport.
 * At the very bottom of the page the last section wins, so short final sections still light up.
 */
export function useActiveSection(ids: string[]): number {
  const [cur, setCur] = useState(-1)
  useEffect(() => {
    let queued = false
    const spy = () => {
      queued = false
      const line = window.innerHeight * 0.4
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      let c = -1
      ids.forEach((id, i) => {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) c = i
      })
      if (atEnd && c >= 0) c = ids.length - 1
      setCur(c)
    }
    const queue = () => {
      if (!queued) { queued = true; requestAnimationFrame(spy) }
    }
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    queue()
    return () => {
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [ids])
  return cur
}
