import { JOURNEY } from '../content/site'
import { Reveal, RevealHeading, SectionDivider } from '../components/Reveal'
import s from './sections.module.css'

const TAB_LEFT = ['0%', '27%', '54%', '54%']

export function Journey() {
  return (
    <section id="journey" className={s.sec} aria-labelledby="journey-h">
      <SectionDivider section="journey" />
      <RevealHeading id="journey-h" className={s.h2} text="Journey" />
      <Reveal>
        <p id={JOURNEY.lead.id} className={s.lead}>{JOURNEY.lead.text}</p>
      </Reveal>
      <ol className={s.journey}>
        {JOURNEY.items.map((j, i) => (
          <Reveal as="li" key={j.id} delay={i * 0.08}>
            <article
              id={j.id}
              className={`${s.card} ${s.jCard}`}
              data-tilt=""
              data-current={j.current ? 'true' : 'false'}
              style={{ ['--tab' as string]: 'var(--tab-journey)', ['--tl' as string]: TAB_LEFT[i % TAB_LEFT.length] }}
            >
              <span className={s.cardTab} aria-hidden="true" />
              <p className={s.when}>
                {j.when}
                {j.current && <span className={s.now}>Now</span>}
              </p>
              <h3 className={s.jRole}>{j.role}</h3>
              {j.where && <p className={s.jWhere}>{j.where}</p>}
              <p className={s.jWhat}>{j.what}</p>
            </article>
          </Reveal>
        ))}
      </ol>
    </section>
  )
}
