import { useEffect, useRef } from 'react'

/** One IntersectionObserver per threshold, shared by every revealed element on the page. */
const observers = new Map<number, IntersectionObserver>()

/**
 * Sets data-shown on the element the first time `amount` of it is on screen; its CSS does the animation.
 * Cheaper than an animation component per element: nothing to hydrate, and the browser runs the transition.
 */
export function useReveal<T extends Element>(amount = 0.15) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let io = observers.get(amount)
    if (!io) {
      io = new IntersectionObserver(
        (entries, obs) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue
            e.target.setAttribute('data-shown', '')
            obs.unobserve(e.target)
          }
        },
        { threshold: amount },
      )
      observers.set(amount, io)
    }
    io.observe(el)
    return () => io.unobserve(el)
  }, [amount])
  return ref
}
