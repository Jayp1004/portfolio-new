import { useReveal } from '../hooks/useReveal'
import { useEffect, useMemo, useRef } from 'react'
import { Link } from '../router'
import { CASE_STUDIES, caseId, type CaseSlug, type CaseStudy as Case } from '../content/caseStudies'
import { metaFor } from '../content/seo'
import { MOCKS } from '../components/mocks'
import { IndexList } from '../components/IndexList'
import { Reveal, RevealHeading } from '../components/Reveal'
import { Side } from '../components/Side'
import { ThemeToggle } from '../components/ThemeToggle'
import { useActiveSection } from '../hooks/useActiveSection'
import { useHead } from '../hooks/useHead'
import { Footer } from './Footer'
import home from './Home.module.css'
import s from './CaseStudy.module.css'

/** One case study. The address was checked by pageFor (routes.ts). */
export function CaseStudy({ slug }: { slug: CaseSlug }) {
  const cs = CASE_STUDIES[slug]
  // Keyed by slug, so moving to the next case study starts the page fresh.
  return <CasePage key={cs.slug} cs={cs} />
}

function CasePage({ cs }: { cs: Case }) {
  useHead(metaFor(`/work/${cs.slug}`))
  const next = CASE_STUDIES[cs.next]
  const id = (key: string, part: string) => caseId(cs.slug, key, part)
  const sectionId = (key: string) => `${cs.slug}-${key}`

  const toc = useMemo(
    () => [
      { href: `#${sectionId('overview')}`, label: 'Overview', tab: 'var(--tab-work)' },
      ...cs.sections.map((sec) => ({ href: `#${sectionId(sec.key)}`, label: sec.heading, tab: 'var(--tab-work)' })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cs],
  )
  const ids = useMemo(() => toc.map((t) => t.href.slice(1)), [toc])
  const current = useActiveSection(ids)
  const phoneToc = useRef<HTMLDetailsElement>(null)

  return (
    <div className={home.page}>
      <ReadingProgress />
      <Side label="Case study contents">
        {/* The name is drawn in letter boxes, like the home page's, so the splash lands exactly on it. The link
            name starts with the visible words (WCAG 2.5.3). */}
        <Link to="/" className={s.home} data-splash-target="">
          {['Jay', 'Patel'].map((w) => (
            <span key={w} aria-hidden="true">
              {[...w].map((ch, i) => <span key={i} className={s.letter}>{ch}</span>)}
            </span>
          ))}
          <span className="sr-only">Jay Patel, home page</span>
        </Link>
        <Link to="/#work" className={s.back} data-magnetic="">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
          All selected work
        </Link>
        <ThemeToggle className={s.theme} />
        <div className={s.tocBlock}>
          <p className={s.tocLabel}>{cs.title}</p>
          <IndexList items={toc} current={current} label="On this page" small wideOnly />
        </div>
      </Side>

      <main id="main" tabIndex={-1} className={`${home.main} ${s.main}`}>
        {/* Phones and narrow windows: the contents list, in a button that stays at the top while reading */}
        <details ref={phoneToc} className={s.phoneToc} data-phone-toc="" onClick={(e) => { if ((e.target as Element).closest('a')) phoneToc.current?.removeAttribute('open') }}>
          <summary className={s.phoneTocBtn}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg>
            <span>Contents</span>
            <span className={s.phoneTocNow}>{toc[current]?.label ?? 'Overview'}</span>
          </summary>
          <div className={s.phoneTocList}>
            <IndexList items={toc} current={current} label="On this page" small />
          </div>
        </details>
        {/* The title card is a library catalogue card: tab, typed fields on ruled lines, and the rod hole */}
        <header id={sectionId('overview')} className={s.head}>
          <div className={s.catalogue} data-enter="">
            <span className={s.catTab}>Case study</span>
            <h1 className={s.h1}><span className="vt" data-vt-title={cs.slug}>{cs.title}</span></h1>
            <p id={id('overview', 'dek')} className={s.dek}>{cs.dek}</p>
            <dl className={s.facts}>
              {cs.facts.map((f) => (
                <div key={f.label} className={s.fact}>
                  <dt>{f.label}</dt>
                  <dd className={f.value.startsWith('[') ? s.placeholderText : undefined}>{f.value}</dd>
                </div>
              ))}
            </dl>
            <span className={s.hole} aria-hidden="true" />
          </div>
        </header>

        <Reveal className={s.figure}>
          <figure>
            <span className={s.figTab} aria-hidden="true">{MOCKS[cs.mock].tab}</span>
            <div className={s.sheet}><CaseMock kind={cs.mock} /></div>
            <figcaption className={s.caption}>{cs.figCaption}</figcaption>
          </figure>
        </Reveal>

        {cs.sections.map((sec) => (
          <section key={sec.key} id={sectionId(sec.key)} className={s.sec} aria-labelledby={id(sec.key, 'h')}>
            <RevealHeading id={id(sec.key, 'h')} className={s.h2} text={sec.heading} />
            <div className={s.cols}>
              <Reveal className={s.text}>
                {sec.body.map((t, i) =>
                  sec.placeholder ? (
                    <p key={i} id={id(sec.key, `body-${i}`)} className={s.placeholder}>
                      <span className={s.placeholderLabel}>Still to write</span>
                      {t}
                    </p>
                  ) : (
                    <p key={i} id={id(sec.key, `body-${i}`)}>{t}</p>
                  ),
                )}
                {sec.quote && (
                  <Quote text={sec.quote} />
                )}
                {sec.after?.map((t, i) => <p key={i} id={id(sec.key, `after-${i}`)}>{t}</p>)}
              </Reveal>
              {sec.aside && (
                <Reveal className={s.asideWrap} delay={0.08}>
                  <aside id={id(sec.key, 'aside')} className={sec.asidePlaceholder ? `${s.aside} ${s.placeholder}` : s.aside}>
                    {sec.asidePlaceholder && <span className={s.placeholderLabel}>Still to write</span>}
                    {sec.aside}
                  </aside>
                </Reveal>
              )}
            </div>
            {sec.steps && (
              <ol className={s.steps}>
                {sec.steps.map((t, i) => (
                  <Reveal as="li" key={i} delay={i * 0.07}>
                    <div id={id(sec.key, `step-${i}`)} className={s.step} data-tilt="">
                      <span className={s.stepTab} aria-hidden="true">{i + 1}</span>
                      <p>{t}</p>
                    </div>
                  </Reveal>
                ))}
              </ol>
            )}
          </section>
        ))}

        <Reveal>
          <Link className={s.next} to={`/work/${next.slug}`} data-tilt="0.35">
            <span className={s.nextTab} aria-hidden="true">Next</span>
            <span className={s.nextLabel}>Next case study</span>
            <span className={s.nextTitle}><span className="vt" data-vt-title={next.slug}>{next.title}</span></span>
            <span className={s.nextDek}>{next.dek}</span>
          </Link>
        </Reveal>
        <Footer />
      </main>
    </div>
  )
}

/**
 * A line across the top of the window that fills as the page is read. Scroll-driven CSS where the browser
 * has it (no script runs while scrolling); elsewhere a scroll listener sets --p.
 */
function ReadingProgress() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || CSS.supports('animation-timeline: scroll()')) return
    let raf = 0
    const update = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      el.style.setProperty('--p', String(max > 0 ? Math.min(1, window.scrollY / max) : 0))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])
  return <div ref={ref} className={s.progress} aria-hidden="true" />
}

/** A quoted line from a test run, with a highlighter swipe the first time it is on screen. */
function Quote({ text }: { text: string }) {
  const ref = useReveal<HTMLSpanElement>(0.8)
  return (
    <blockquote className={s.quote}>
      {/* data-reveal: the <noscript> style in index.html shows the full highlight when scripts are off */}
      <span ref={ref} className={s.quoteMark} data-reveal="">
        {text}
      </span>
    </blockquote>
  )
}

/** The case study's product mock */
function CaseMock({ kind }: { kind: Case['mock'] }) {
  const { Mock } = MOCKS[kind]
  return <Mock />
}
