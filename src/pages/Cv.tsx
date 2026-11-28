import type { ReactNode } from 'react'
import { Link } from '../router'
import { ABOUT, JOURNEY, PROFILE, PROJECTS, TOOLS, WORK } from '../content/site'
import { SITE_URL, metaFor } from '../content/seo'
import { useHead } from '../hooks/useHead'
import { ThemeToggle } from '../components/ThemeToggle'
import s from './Cv.module.css'

/** The PDF of this page, made by `npm run cv-pdf` from the built page itself */
export const CV_PDF = '/Jay-Patel-CV.pdf'

const host = SITE_URL.replace(/^https?:\/\//, '')
const study = JOURNEY.items.find((j) => j.id === 'journey-btech')
/** Jobs, newest first */
const jobs = JOURNEY.items.filter((j) => j.where && j !== study).reverse()
const extras = JOURNEY.items.find((j) => j.id === 'journey-workshops')

/**
 * The CV, built only from the site's own content (site.ts), so the two can never disagree. Its links are
 * full addresses, because the same page is printed to the PDF.
 */
export function Cv() {
  useHead(metaFor('/cv'))
  return (
    <main id="main" tabIndex={-1} className={s.wrap}>
      <nav className={s.tools} aria-label="CV">
        <Link to="/" className={s.back} data-magnetic="">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
          Back to the site
        </Link>
        <div className={s.toolsEnd}>
        <ThemeToggle />
        <a className={s.btn} href={CV_PDF} download="Jay-Patel-CV.pdf" data-magnetic="">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12" /><polyline points="7 10 12 15 17 10" /><path d="M5 21h14" /></svg>
          Download PDF
        </a>
        </div>
      </nav>

      <article className={s.sheet} aria-labelledby="cv-name">
        <span className={s.tab} aria-hidden="true">Curriculum vitae</span>
        <header className={s.head}>
          <h1 id="cv-name" className={s.name}>{PROFILE.name}</h1>
          <p className={s.role}>{JOURNEY.items.find((j) => j.current)?.role}, {PROFILE.location}</p>
          <p className={s.contact}>
            <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
            <a href={PROFILE.github}>{PROFILE.github.replace('https://', '')}</a>
            <a href={PROFILE.linkedin}>{PROFILE.linkedin.replace('https://www.', '').replace(/\/$/, '')}</a>
            <a href={`${SITE_URL}/`}>{host}</a>
          </p>
        </header>

        <Block title="Profile">
          <p>{PROFILE.intro}</p>
          <p>{ABOUT.paras[0].text}</p>
        </Block>

        <Block title="Experience">
          {jobs.map((j) => (
            <Entry key={j.id} title={j.role} where={j.where} when={j.when}>
              <p>{j.what}</p>
            </Entry>
          ))}
        </Block>

        <Block title="Selected work">
          {WORK.map((w) => (
            <Entry key={w.slug} title={w.title} where={w.meta} link={`${SITE_URL}/work/${w.slug}`}>
              <p>{w.lead.text} {w.proof.text}</p>
              <p className={s.tags}>{w.tags}</p>
            </Entry>
          ))}
        </Block>

        <Block title="Projects">
          {PROJECTS.map((p) => (
            <Entry key={p.id} title={p.title} where={p.kind}>
              <p>{p.text}</p>
              <p className={s.tags}>{p.tags}</p>
            </Entry>
          ))}
        </Block>

        {study && (
          <Block title="Education">
            <Entry title={study.role} where={study.where} when={study.when}>
              <p>{study.what}</p>
            </Entry>
          </Block>
        )}

        <Block title="Skills">
          <dl className={s.skills}>
            {TOOLS.map((t) => (
              <div key={t.id}>
                <dt>{t.group}</dt>
                <dd>{t.items}</dd>
              </div>
            ))}
          </dl>
        </Block>

        {extras && (
          <Block title="Also">
            <p>{extras.what}</p>
          </Block>
        )}
      </article>
    </main>
  )
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={s.block}>
      <h2 className={s.h2}>{title}</h2>
      <div className={s.blockBody}>{children}</div>
    </section>
  )
}

function Entry({ title, where, when, link, children }: { title: string; where?: string; when?: string; link?: string; children: ReactNode }) {
  return (
    <div className={s.entry}>
      <h3 className={s.h3}>
        {link ? <a href={link}>{title}</a> : title}
        {where && <span className={s.where}>{where}</span>}
        {when && <span className={s.when}>{when}</span>}
      </h3>
      {children}
    </div>
  )
}
