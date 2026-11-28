import { useLayoutEffect, useRef } from 'react'
import s from './IndexList.module.css'

export interface IndexItem {
  href: string
  label: string
  meta?: string
  /** CSS colour for the item's tab */
  tab: string
}

interface Props {
  items: IndexItem[]
  /** Index of the item being read, or -1 */
  current: number
  label: string
  /** Smaller type, for long labels such as case-study headings */
  small?: boolean
  /** Hide the list below 1000px, where the column sits on top of the page */
  wideOnly?: boolean
}

/** A contents list drawn as filed cards: each item has a coloured tab, and a white card slides to the current one. */
export function IndexList({ items, current, label, small, wideOnly }: Props) {
  const nav = useRef<HTMLElement>(null)
  const card = useRef<HTMLSpanElement>(null)
  const shown = useRef(false)

  // The white card is one element moved by a CSS transition. It is measured only when the current item
  // changes or the list resizes, so the frequent re-renders of the column around it cost no layout work.
  useLayoutEffect(() => {
    const list = nav.current
    const c = card.current
    if (!list || !c) return
    const place = () => {
      const a = current >= 0 ? list.querySelectorAll<HTMLElement>(':scope > a')[current] : undefined
      if (!a) {
        c.style.opacity = '0'
        shown.current = false
        return
      }
      // The first time it appears it should not slide in from the top of the list
      if (!shown.current) c.style.transition = 'none'
      c.style.setProperty('--y', `${a.offsetTop}px`)
      c.style.setProperty('--h', `${a.offsetHeight}px`)
      c.style.opacity = '1'
      if (!shown.current) {
        void c.offsetWidth
        c.style.transition = ''
        shown.current = true
      }
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(list)
    return () => ro.disconnect()
  }, [current])

  return (
    <nav ref={nav} className={`${s.toc} ${small ? s.small : ''} ${wideOnly ? s.wideOnly : ''}`} aria-label={label}>
      <span ref={card} className={s.card} aria-hidden="true" />
      {items.map((it, k) => (
        <a
          key={it.href}
          href={it.href}
          className={s.link}
          aria-current={k === current ? 'true' : undefined}
          style={{ ['--tab' as string]: it.tab }}
        >
          <span className={s.tab} aria-hidden="true" />
          <span className={s.label}>{it.label}</span>
          {it.meta && <span className={s.meta}>{it.meta}</span>}
        </a>
      ))}
    </nav>
  )
}
