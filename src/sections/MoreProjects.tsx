import { PROJECTS } from '../content/site'
import { Reveal, RevealHeading, SectionDivider } from '../components/Reveal'
import s from './sections.module.css'

const TAB_LEFT = ['0%', '27%', '54%', '14%']

export function MoreProjects() {
  return (
    <section id="more" className={s.sec} aria-labelledby="more-h">
      <SectionDivider section="more" />
      <RevealHeading id="more-h" className={s.h2} text="More projects" />
      <ul className={s.cards}>
        {PROJECTS.map((p, i) => (
          <Reveal as="li" key={p.id} delay={i * 0.06}>
            <article id={p.id} className={s.card} data-tilt="" style={{ ['--tab' as string]: 'var(--tab-more)', ['--tl' as string]: TAB_LEFT[i % TAB_LEFT.length] }}>
              <span className={s.cardTab} aria-hidden="true" />
              <h3 className={s.cardTitle}>
                <a href={p.href} target="_blank" rel="noopener">
                  {p.title}
                  <span className="sr-only"> (code on GitHub, opens in a new tab)</span>
                </a>
              </h3>
              <p className={s.kind}>{p.kind}</p>
              <p className={s.cardText}>{p.text}</p>
              <p className={s.cardTags}>{p.tags}</p>
            </article>
          </Reveal>
        ))}
      </ul>
    </section>
  )
}
