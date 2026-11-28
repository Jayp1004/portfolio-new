import { useInView } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useIsNarrow, usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import s from './mocks.module.css'

// Ask AI in HRMS AI Reporting: chat on the left, the answer's views on the right. Every name, number and
// table here is made up. The real app calls its views Table, Chart, SQL and Source.
const ROWS: [string, number][] = [['June', 3], ['July', 5], ['August', 9], ['September', 6]]
const MAX = Math.max(...ROWS.map((r) => r[1]))
const VIEWS = ['Table', 'Chart', 'SQL', 'Source'] as const
type View = (typeof VIEWS)[number]

const SQL = `SELECT DATENAME(month, join_date) AS month,
  COUNT(*) AS joined
FROM employees
WHERE company_id = @company
  AND YEAR(join_date) = 2026
GROUP BY MONTH(join_date),
  DATENAME(month, join_date)
ORDER BY MONTH(join_date)`

function ViewBody({ view }: { view: View }) {
  if (view === 'Table') {
    return (
      <table className={s.hrTable}>
        <thead><tr><th scope="col">Month</th><th scope="col">Joined</th></tr></thead>
        <tbody>
          {ROWS.map(([m, n]) => <tr key={m}><td>{m}</td><td>{n}</td></tr>)}
        </tbody>
      </table>
    )
  }
  if (view === 'Chart') {
    return (
      <div className={s.hrChart} role="img" aria-label={`Joined by month: ${ROWS.map(([m, n]) => `${m} ${n}`).join(', ')}`}>
        {ROWS.map(([m, n], i) => (
          <div key={m} className={s.hrBarCol}>
            <span className={s.hrVal}>{n}</span>
            <span className={s.hrBar} style={{ height: `${(n / MAX) * 100}%`, ['--i' as string]: i }} />
            <span className={s.hrLbl}>{m.slice(0, 3)}</span>
          </div>
        ))}
      </div>
    )
  }
  if (view === 'SQL') return <pre className={s.hrSql}><code>{SQL}</code></pre>
  return (
    <dl className={s.hrSource}>
      <div><dt>Read from</dt><dd>employees</dd></div>
      <div><dt>Filters</dt><dd>your company; joined in 2026</dd></div>
      <div><dt>month</dt><dd>from employees.join_date</dd></div>
      <div><dt>joined</dt><dd>a count of the rows</dd></div>
    </dl>
  )
}

export function HrmsMock() {
  const reduce = usePrefersReducedMotion()
  const narrow = useIsNarrow()
  const host = useRef<HTMLDivElement>(null)
  const inView = useInView(host, { amount: 0.45 })
  const [view, setView] = useState<View>('Table')
  // null until someone chooses. Until then it shows each view in turn, except with reduced motion and on phones.
  const [tour, setTour] = useState<boolean | null>(null)
  const touring = tour ?? (!reduce && !narrow)

  // The button below pauses it (WCAG 2.2.2), and choosing a view by hand stops it too.
  useEffect(() => {
    if (!touring || !inView) return
    const t = window.setInterval(() => setView((v) => VIEWS[(VIEWS.indexOf(v) + 1) % VIEWS.length]), 2600)
    return () => window.clearInterval(t)
  }, [inView, touring])

  return (
    <div>
      <div ref={host} className={s.mock}>
        <div className={s.bar}>
          <span className={s.logo} style={{ background: 'var(--erp)' }}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></svg>
          </span>
          <b>HRMS AI</b>
          <span className={s.faqTabs} aria-hidden="true"><span className={s.hideSm}>Today</span><span className={s.cur}>Ask AI</span><span>Dashboard</span></span>
        </div>
        <div className={s.body}>
          <div className={s.faqChat}>
            <div className={s.thread}>
              <div className={`${s.bubble} ${s.user}`}>How many employees do we have now?</div>
              <div className={`${s.bubble} ${s.bot}`}>112 current employees.</div>
              <div className={`${s.bubble} ${s.user}`} lang="hi-Latn">Is saal har mahine kitne log join hue?</div>
              <div className={`${s.bubble} ${s.bot}`}>
                <div>23 people joined in 4 months this year. Most joined in August: 9.</div>
                <div className={s.hrNote}>
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                  Written on the server. Rows sent to the AI: 0
                </div>
              </div>
            </div>
            <div className={s.faqAsk}>
              <div className={s.faqField} aria-hidden="true">
                Ask in English, Hindi or Gujarati…
                <span className={s.faqSend}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg></span>
              </div>
            </div>
          </div>
          <div className={s.hrSide}>
            <div className={s.hrViews} role="group" aria-label="Answer views">
              {VIEWS.map((v) => (
                <button key={v} type="button" className={s.hrView} aria-pressed={view === v} onClick={() => { setTour(false); setView(v) }}>
                  {v}
                </button>
              ))}
            </div>
            <div key={view} className={s.hrPane}>
              <ViewBody view={view} />
            </div>
          </div>
        </div>
      </div>
      <div className={s.controls} data-needs-js="">
        <button className={s.play} type="button" onClick={() => setTour(!touring)}>
          {touring ? (
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="1.5" fill="currentColor" /><rect x="14" y="4" width="5" height="16" rx="1.5" fill="currentColor" /></svg>
          ) : (
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor" /></svg>
          )}
          <span>{touring ? 'Pause' : 'Show each view'}</span>
          {touring && <span className="sr-only"> the tour of views</span>}
        </button>
      </div>
    </div>
  )
}
