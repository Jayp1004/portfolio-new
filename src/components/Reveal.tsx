import { Fragment, type ReactNode } from 'react'
import type { SectionKey } from '../content/sections'
import { SECTIONS } from '../content/sections'
import { useReveal } from '../hooks/useReveal'
import s from './Reveal.module.css'

// data-reveal marks these for the <noscript> style in index.html, which shows them when scripts are off.

/** Fades and lifts its content in the first time it scrolls into view. */
export function Reveal({ children, delay = 0, className, as = 'div' }: { children: ReactNode; delay?: number; className?: string; as?: 'div' | 'li' }) {
  const Tag = as
  const ref = useReveal<HTMLDivElement & HTMLLIElement>(0.15)
  return (
    <Tag ref={ref} className={`${s.rise} ${className ?? ''}`} data-reveal="" style={delay ? { ['--delay' as string]: `${delay}s` } : undefined}>
      {children}
    </Tag>
  )
}

/**
 * A heading whose words rise into place one after another, the first time it scrolls into view. The text
 * stays ordinary text with its spaces, so screen readers, find-in-page and copying see it as written.
 */
export function RevealHeading({ text, id, className, as = 'h2' }: { text: string; id?: string; className?: string; as?: 'h2' | 'h3' }) {
  const Tag = as
  const ref = useReveal<HTMLHeadingElement>(0.5)
  return (
    <Tag ref={ref} id={id} className={`words ${className ?? ''}`}>
      {text.split(' ').map((w, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="w">
            <span data-reveal="" style={{ ['--i' as string]: i }}>{w}</span>
          </span>
        </Fragment>
      ))}
    </Tag>
  )
}

/** The divider card at the top of each section: an ink rule with the section's tab sliding in. */
export function SectionDivider({ section }: { section: SectionKey }) {
  const index = SECTIONS.findIndex((x) => x.key === section)
  const sec = SECTIONS[index]
  const ref = useReveal<HTMLDivElement>(1)
  return (
    <div ref={ref} className={s.divider} aria-hidden="true" style={{ ['--tab' as string]: sec.colorVar, ['--at' as string]: index }}>
      <span className={s.rule} data-reveal="" />
      <span className={s.tab} data-reveal="">
        {sec.label}
      </span>
    </div>
  )
}
