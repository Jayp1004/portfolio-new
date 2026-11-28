import { useEffect, useRef, type ReactNode } from 'react'
import s from './Side.module.css'

/**
 * The left column on wide screens. It stays put while the page scrolls. When it is taller than the
 * window, its sticky top goes negative, so it scrolls until its last item is in view and then holds,
 * and nothing in it needs its own scrollbar. Below 1000px it sits on top of the page.
 */
export function Side({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const over = el.offsetHeight - window.innerHeight
      el.style.setProperty('--stick', over > 0 ? `${-over}px` : '0px')
    }
    const ro = new ResizeObserver(update)
    ro.observe(el)
    window.addEventListener('resize', update)
    update()
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <aside ref={ref} className={s.side} aria-label={label}>
      {children}
    </aside>
  )
}
