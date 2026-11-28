import { AnimatePresence, motion } from 'motion/react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { SECTION_BY_KEY } from '../content/sections'
import { usePassageNav } from '../hooks/usePassageNav'
import { SEARCH, useAsk } from '../state/askContext'
import s from './AnswerPanel.module.css'

export function AnswerPanel() {
  const { answer, askCount, setHotId } = useAsk()
  const reduce = usePrefersReducedMotion()
  const openPassage = usePassageNav()

  // Each highlight sweeps in after the one before it, across all parts of the answer.
  const markOrder: number[][] = []
  if (answer?.kind === 'answer') {
    let n = 0
    for (const part of answer.parts) markOrder.push(part.segments.map((seg) => (seg.mark ? n++ : -1)))
  }

  return (
    <div className={s.panel}>
      <span className={s.tab} aria-hidden="true">Answer</span>
      <div aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={answer ? askCount : 'hint'}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -4, transition: { duration: 0.12 } }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {!answer && (
              <p className={s.hint}>
                Every card in this drawer is a passage from this site. Ask a question and the ones that answer it rise out of the drawer.
              </p>
            )}
            {answer?.kind === 'empty' && <p className={s.hint}>{answer.message}</p>}
            {answer?.kind === 'answer' && (
              <>
                <p className={s.text}>
                  {answer.parts.map((part, i) => (
                    <span key={i}>
                      {part.segments.map((seg, j) =>
                        seg.mark ? (
                          <mark key={j} className={s.mark} style={{ ['--i' as string]: markOrder[i][j] }}>{seg.text}</mark>
                        ) : (
                          <span key={j}>{seg.text}</span>
                        ),
                      )}
                      {i < answer.parts.length - 1 ? ' ' : ''}
                    </span>
                  ))}
                </p>
                <div className={s.srcLabel} id="sources-label">Pulled from the drawer</div>
                <ul className={s.chips} aria-labelledby="sources-label">
                  {answer.sources.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        className={s.chip}
                        style={{ ['--tab' as string]: SECTION_BY_KEY[p.section].colorVar }}
                        onClick={() => openPassage(p)}
                        onMouseEnter={() => setHotId(p.id)}
                        onMouseLeave={() => setHotId(null)}
                        onFocus={() => setHotId(p.id)}
                        onBlur={() => setHotId(null)}
                        aria-label={`Open source: ${p.label}, ${p.where}`}
                      >
                        <span className={s.chipTab} aria-hidden="true" />
                        <span className={s.chipText}>
                          {p.label} <span className={s.chipWhere}>{p.where}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className={s.note}>
                  The tab colour shows the section each card is filed under. Ranked in your browser with BM25 over the {SEARCH.size} passages on this site. No AI model writes this answer.
                </p>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
