import { ABOUT, TOOLS } from '../content/site'
import { Reveal, RevealHeading, SectionDivider } from '../components/Reveal'
import s from './sections.module.css'

const TAB_LEFT = ['0%', '31%', '62%', '18%', '46%']

export function About() {
  return (
    <section id="about" className={s.sec} aria-labelledby="about-h">
      <SectionDivider section="about" />
      <RevealHeading id="about-h" className={s.h2} text={ABOUT.heading} />
      <Reveal>
        <div className={s.aboutText}>
          {ABOUT.paras.map((p, i) => (
            <p key={p.id} id={p.id} className={i === ABOUT.paras.length - 1 ? s.interests : undefined}>{p.text}</p>
          ))}
        </div>
      </Reveal>

      <RevealHeading as="h3" className={s.sub} text="What I work with" />
      <ul className={s.tools}>
        {TOOLS.map((t, i) => (
          <Reveal as="li" key={t.id} delay={(i % 4) * 0.05}>
            <div id={t.id} className={s.tool} style={{ ['--tab' as string]: 'var(--tab-about)', ['--tl' as string]: TAB_LEFT[i % TAB_LEFT.length] }}>
              <span className={s.cardTab} aria-hidden="true" />
              <div className={s.toolGroup}>{t.group}</div>
              <div className={s.toolItems}>{t.items}</div>
            </div>
          </Reveal>
        ))}
      </ul>
    </section>
  )
}
