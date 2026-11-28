import { useEffect, useRef, useState } from 'react'
import { Link } from '../router'
import { WORK } from '../content/site'
import { MOCKS } from '../components/mocks'
import { Reveal, RevealHeading, SectionDivider } from '../components/Reveal'
import type { MockKind } from '../content/site'
import s from './sections.module.css'

export function Work() {
  return (
    <section id="work" className={s.sec} aria-labelledby="work-h">
      <SectionDivider section="work" />
      <RevealHeading id="work-h" className={s.h2} text="Selected work" />

      {WORK.map((w) => (
        <article key={w.slug} className={s.workItem} aria-labelledby={`${w.slug}-h`}>
          <Reveal className={s.wiHead}>
            <div className={s.wiTitleCol}>
              <h3 id={`${w.slug}-h`} className={s.h3}>
                {/* data-vt-title: this title grows into the case study's title when the page changes (router.tsx) */}
                <Link to={`/work/${w.slug}`}><span className="vt" data-vt-title={w.slug}>{w.title}</span></Link>
              </h3>
              <p className={s.meta}>{w.meta}</p>
            </div>
            <div className={s.wiTextCol}>
              <p id={w.lead.id} className={s.wiLead}>{w.lead.text}</p>
              <p id={w.proof.id} className={s.wiProof}>{w.proof.text}</p>
              <div className={s.actions}>
                <Link className={s.btn} to={`/work/${w.slug}`} data-magnetic="">
                  Open case study
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
                </Link>
                <span className={s.tags}>{w.tags}</span>
              </div>
            </div>
          </Reveal>
          <Reveal className={s.figure}>
            <figure>
              <span className={s.figTab} aria-hidden="true">{MOCKS[w.mock].tab}</span>
              <div className={s.sheet}>
                <WorkMock kind={w.mock} />
              </div>
              <figcaption className={s.caption}>{w.caption}</figcaption>
            </figure>
          </Reveal>
        </article>
      ))}
    </section>
  )
}

/**
 * The home page's demos start only as they come near the screen, so loading the page runs none of them.
 * Until then a plain frame of the same height holds the place (prerendered, so nothing shifts).
 */
function WorkMock({ kind }: { kind: MockKind }) {
  const slot = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = slot.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: '700px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const { Mock } = MOCKS[kind]
  return (
    <div ref={slot} className={s.demoSlot} data-kind={kind} data-pending={near ? undefined : ''}>
      {near ? (
        <Mock />
      ) : (
        <div className={s.demoFrame}>
          <noscript>This demo needs JavaScript.</noscript>
        </div>
      )}
    </div>
  )
}
