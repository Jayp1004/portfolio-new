import { AnimatePresence, motion, useInView } from 'motion/react'
import { useIsNarrow, usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { useEffect, useRef, useState } from 'react'
import s from './mocks.module.css'

// The real assistant names the manuals an answer used (no page numbers). Opening the passage behind a
// manual is this demo's way of showing where the answer came from.
const SOURCES = [
  {
    chip: 'Purchase manual',
    title: 'Purchase manual',
    before: 'To raise a purchase order against an indent, open Purchase, then Purchase Order, and choose New. ',
    mark: 'Choose From indent, then pick an approved indent from the list.',
    after: ' Item, quantity and required date are copied from the indent. Check rates and taxes before saving.',
  },
  {
    chip: 'Indent FAQ',
    title: 'Indent FAQ',
    before: '',
    mark: 'Only approved indents appear in the From indent list.',
    after: ' If an indent is missing, open Indent, then Approval, and check that every approval step is complete.',
  },
]

const DocIcon = () => (
  <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
)

export function FaqMock() {
  const reduce = usePrefersReducedMotion()
  const narrow = useIsNarrow()
  const host = useRef<HTMLDivElement>(null)
  const inView = useInView(host, { amount: 0.45 })
  const [open, setOpen] = useState(-1)
  // null until someone chooses. Until then it plays by itself, except with reduced motion, and on phones:
  // there the source panel stacks under the chat, so each step would push the page below up and down.
  const [tour, setTour] = useState<boolean | null>(null)
  const touring = tour ?? (!reduce && !narrow)
  const chip0 = useRef<HTMLButtonElement>(null)

  // While on screen, it shows each cited passage in turn. The button below pauses it (WCAG 2.2.2),
  // and opening a source by hand stops it too.
  useEffect(() => {
    if (!touring || !inView) return
    let k = open + 1
    const t = window.setInterval(() => {
      k = (k + 1) % 3
      setOpen(k === 0 ? -1 : k - 1)
    }, 2600)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, touring])

  const src = open >= 0 ? SOURCES[open] : null
  return (
    <div>
      <div ref={host} className={s.mock}>
        <div className={s.bar}>
          <span className={s.logo} style={{ background: 'var(--erp)' }}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
          </span>
          <b>ERP Help</b>
          <span className={s.faqTabs} aria-hidden="true"><span className={s.cur}>Ask</span><span>Community</span><span>Admin</span></span>
        </div>
        <div className={s.body}>
          <div className={s.faqChat}>
            <div className={s.thread}>
              <div className={`${s.bubble} ${s.user}`}>How do I make a purchase order from an approved indent?</div>
              <div className={`${s.bubble} ${s.bot}`}>
                <div>Three steps:</div>
                <ol>
                  <li>Open Purchase, then Purchase Order, and choose New.</li>
                  <li>Choose From indent and pick the approved indent.</li>
                  <li>Check rates and taxes, then save.</li>
                </ol>
                <div className={s.srcs}>
                  {SOURCES.map((x, i) => (
                    <button
                      key={x.chip}
                      ref={i === 0 ? chip0 : undefined}
                      type="button"
                      className={s.src}
                      aria-pressed={open === i}
                      onClick={() => { setTour(false); setOpen(open === i ? -1 : i) }}
                    >
                      <DocIcon />{x.chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className={s.faqAsk}>
              <div className={s.faqField} aria-hidden="true">
                Ask about any ERP screen…
                <span className={s.faqSend}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg></span>
              </div>
            </div>
          </div>
          <div className={s.faqSide} data-view={src ? 'source' : 'stats'}>
            <AnimatePresence mode="wait" initial={false}>
              {src ? (
                <motion.div key={src.title} className={s.source} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
                  <div className={s.sideLabel}>Passage used</div>
                  <h5>{src.title}</h5>
                  <p>{src.before}<mark>{src.mark}</mark>{src.after}</p>
                  <button className={s.mockBtn} type="button" onClick={() => { setTour(false); setOpen(-1); chip0.current?.focus() }}>Back to knowledge base</button>
                </motion.div>
              ) : (
                <motion.div key="stats" className={s.stats} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                  <div className={s.sideLabel}>Knowledge base</div>
                  <div className={s.kv}><span>Manuals</span><span>21</span></div>
                  <div className={s.kv}><span>Passages</span><span>2,207</span></div>
                  <div className={s.kv}><span>Meaning search</span><span>70%</span></div>
                  <div className={s.kv}><span>Keyword search</span><span>30%</span></div>
                  <div className={s.kv}><span>Last rebuild</span><span>Today 10:42</span></div>
                  <span className={s.mockBtn} aria-hidden="true">Upload manual</span>
                  <span className={`${s.mockBtn} ${s.fill}`} aria-hidden="true">Rebuild index</span>
                </motion.div>
              )}
            </AnimatePresence>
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
          <span>{touring ? 'Pause' : 'Show each source'}</span>
          {touring && <span className="sr-only"> the tour of sources</span>}
        </button>
      </div>
    </div>
  )
}
