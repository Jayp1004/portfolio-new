import { useMemo, type FormEvent } from 'react'
import { Link } from '../router'
import { SECTIONS } from '../content/sections'
import { PROFILE, TRY_QUESTIONS } from '../content/site'
import { useActiveSection } from '../hooks/useActiveSection'
import { useAsk, useQuery } from '../state/askContext'
import { IndexList } from './IndexList'
import { ThemeToggle } from './ThemeToggle'
import { Side } from './Side'
import s from './SideColumn.module.css'

const NAME_LINES = ['Jay', 'Patel']
/** Letter count before each line, so the letters rise in one sequence across both lines */
const LINE_START = NAME_LINES.map((_, i) => NAME_LINES.slice(0, i).join('').length)
const TOC = SECTIONS.map((x) => ({ href: `#${x.key}`, label: x.label, meta: x.meta, tab: x.colorVar }))

export function SideColumn() {
  const { setQuery, ask, inputRef } = useAsk()
  const query = useQuery()
  const ids = useMemo(() => SECTIONS.map((x) => x.key), [])
  const current = useActiveSection(ids)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    ask(query, true)
  }

  return (
    <Side label="Introduction and contents">
      {/* The letters rise in with CSS, so the name is drawn before any script has loaded */}
      <h1 className={s.name} aria-label={PROFILE.name} data-splash-target="">
        {NAME_LINES.map((line, li) => (
          <span className={s.line} key={line} aria-hidden="true">
            {[...line].map((ch, ci) => (
              <span key={ci} className={s.ch} style={{ ['--d' as string]: LINE_START[li] + ci }}>{ch}</span>
            ))}
          </span>
        ))}
      </h1>

      <p className={`${s.intro} enter`} data-enter="" style={{ ['--n' as string]: 0 }}>{PROFILE.intro}</p>

      <form className={`${s.ask} enter`} data-enter="" style={{ ['--n' as string]: 1 }} role="search" onSubmit={onSubmit}>
        <label className={s.askTab} htmlFor="ask-input">Ask about my work</label>
        <div className={s.askCard}>
          <input
            ref={inputRef}
            id="ask-input"
            className={s.askInput}
            type="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything about my work"
            aria-describedby="ask-hint"
          />
          <button className={s.askGo} type="submit" data-magnetic="">Ask</button>
        </div>
        <p id="ask-hint" className="sr-only">Answers are quoted from this site and appear in the card drawer.</p>
      </form>

      <div className={`${s.try} enter`} data-enter="" style={{ ['--n' as string]: 2 }}>
        <span className={s.tryLabel}>Try</span>
        {TRY_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            className={s.tryQ}
            onClick={() => {
              setQuery(q)
              ask(q, true)
            }}
          >
            <span className="draw">{q}</span>
          </button>
        ))}
      </div>

      <div className="enter" data-enter="" style={{ ['--n' as string]: 3 }}>
        <IndexList items={TOC} current={current} label="On this page" />
      </div>

      <div className={`${s.links} enter`} data-enter="" style={{ ['--n' as string]: 4 }}>
        <a href={`mailto:${PROFILE.email}`}><span className="draw">{PROFILE.email}</span></a>
        <a href={PROFILE.github} target="_blank" rel="noopener"><span className="draw">GitHub</span></a>
        <a href={PROFILE.linkedin} target="_blank" rel="noopener"><span className="draw">LinkedIn</span></a>
        <Link to="/cv"><span className="draw">CV</span></Link>
        <ThemeToggle />
      </div>
    </Side>
  )
}
