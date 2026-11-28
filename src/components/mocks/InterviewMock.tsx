import { AnimatePresence, motion, useInView } from 'motion/react'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { useCallback, useEffect, useRef, useState } from 'react'
import s from './mocks.module.css'

const STEPS = [
  { name: 'Record', state: 'Listening', sub: 'Answer out loud. The microphone is on.' },
  { name: 'Transcribe', state: 'Transcribing with Whisper', sub: 'The answer becomes its own transcript row.' },
  { name: 'Next question', state: 'Writing the next question', sub: 'Reads the job, the CV and the conversation so far.' },
  { name: 'Speak', state: 'Speaking', sub: 'The question plays, then the microphone switches back on.' },
]
const ANSWERS = [
  'We kept the old totals code at first, so tax was added twice until we moved it to one place.',
  'I compared order totals before and after the change and traced the gap to the tax step.',
  'I would write a test for the totals first, since that is where it broke last time.',
]
const QUESTIONS = [
  'Your CV says you rebuilt the checkout page in React. What got simpler, and what broke at first?',
  'You said tax was added twice. How did you find where it happened?',
  'If you rebuilt that page again, what would you test first?',
  'Thanks. Which part of that project are you proudest of?',
]
const WAVE = [10, 18, 28, 14, 22, 34, 20, 12, 26, 16, 30, 18, 8, 14, 24, 12, 20, 10]
const STEP_MS = 1700

interface Turn { id: number; kind: 'ai' | 'cand'; text: string }

const FIRST_TURNS: Turn[] = [
  { id: 1, kind: 'ai', text: 'Walk me through the search filters you built in your last role.' },
  { id: 2, kind: 'cand', text: 'We kept the filters in the address, so a shared link opened the same results.' },
  { id: 3, kind: 'ai', text: QUESTIONS[0] },
]

export function InterviewMock() {
  const reduce = usePrefersReducedMotion()
  const host = useRef<HTMLDivElement>(null)
  const inView = useInView(host, { amount: 0.45 })
  const [step, setStepState] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [question, setQuestion] = useState(QUESTIONS[0])
  const [turns, setTurns] = useState<Turn[]>(FIRST_TURNS)
  const [qn, setQn] = useState(4)
  const [live, setLive] = useState('')

  const turn = useRef(0)
  const nextId = useRef(4)
  const timers = useRef<number[]>([])
  const auto = useRef(false)
  const touched = useRef(false)
  const visible = useRef(false)
  /** The next autoplay round calls play through this ref, since play cannot name itself */
  const playRef = useRef<(isAuto: boolean) => void>(() => {})

  const addTurn = useCallback((kind: Turn['kind'], text: string) => {
    setTurns((t) => [...t, { id: nextId.current++, kind, text }].slice(-4))
  }, [])

  const setStep = useCallback((n: number, isLive: boolean) => {
    if (isLive && n === 1) addTurn('cand', ANSWERS[turn.current % ANSWERS.length])
    if (isLive && n === 3) {
      turn.current += 1
      const next = QUESTIONS[turn.current % QUESTIONS.length]
      setQuestion(next)
      addTurn('ai', next)
      setQn(4 + (turn.current % 5))
    }
    setStepState(n)
    if (!auto.current) setLive(`Step ${n + 1} of 4: ${STEPS[n].state}`)
  }, [addTurn])

  const stop = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
    setPlaying(false)
  }, [])

  const play = useCallback((isAuto: boolean) => {
    stop()
    auto.current = isAuto
    setPlaying(true)
    setStep(0, true)
    ;[1, 2, 3].forEach((n, i) => timers.current.push(window.setTimeout(() => setStep(n, true), STEP_MS * (i + 1))))
    timers.current.push(
      window.setTimeout(() => {
        setStep(0, false)
        stop()
        if (auto.current && visible.current && !touched.current) {
          timers.current.push(window.setTimeout(() => {
            if (visible.current && !touched.current) playRef.current(true)
          }, 1400))
        }
      }, STEP_MS * 4 + 400),
    )
  }, [setStep, stop])
  useEffect(() => { playRef.current = play }, [play])

  // Plays by itself while on screen, until someone takes over.
  useEffect(() => {
    visible.current = inView
    if (reduce) return
    if (inView && !touched.current && !playing) play(true)
    if (!inView && auto.current) stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce])

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const onPlay = () => {
    touched.current = true
    auto.current = false
    if (playing) { stop(); setStep(0, false) } else play(false)
  }
  const onStep = (n: number) => {
    touched.current = true
    auto.current = false
    stop()
    setStep(n, false)
  }

  return (
    <div ref={host}>
      <div className={`${s.mock} ${s.iv}`} data-step={step} data-playing={playing ? 'true' : 'false'}>
        <div className={s.bar}>
          <span className={s.logo} style={{ background: 'var(--cobalt)' }}>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="22" /></svg>
          </span>
          <b>AI Interview</b>
          <span className={`${s.dim} ${s.hideSm}`}>Frontend Developer</span>
          <span className={s.spacer} />
          <span className={`${s.dim} ${s.hideSm}`}>Question {qn} of 8</span>
          <span className={`${s.progress} ${s.hideSm}`} aria-hidden="true"><i style={{ width: `${(qn / 8) * 100}%` }} /></span>
        </div>
        <div className={s.body}>
          <div className={s.ivMain}>
            <div>
              <div className={`${s.dim} ${s.small}`}>The interviewer asks</div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={question}
                  className={s.question}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.25 }}
                >
                  {question}
                </motion.p>
              </AnimatePresence>
            </div>
            <div className={s.status}>
              <span className={s.orb} aria-hidden="true">
                <svg className={s.oRec} width="16" height="16" viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" /></svg>
                <span className={s.oDots}><i /><i /><i /></span>
                <svg className={s.oSpk} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M19 5a10 10 0 0 1 0 14" /></svg>
              </span>
              <div style={{ minWidth: 0 }}>
                <div className={s.state}>{STEPS[step].state}</div>
                <div className={`${s.dim} ${s.small}`}>{STEPS[step].sub}</div>
              </div>
              <div className={`${s.wave} ${s.hideSm}`} aria-hidden="true">
                {WAVE.map((h, i) => <i key={i} style={{ ['--h' as string]: `${h}px`, ['--d' as string]: `${i * 45}ms` }} />)}
              </div>
            </div>
          </div>
          <div className={`${s.ivSide} ${s.hideSm}`}>
            <div className={s.sideLabel}>Transcript</div>
            <div className={s.transcript}>
              <AnimatePresence initial={false}>
                {turns.map((t) => (
                  <motion.div
                    key={t.id}
                    layout={!reduce}
                    className={`${s.turn} ${t.kind === 'ai' ? s.ai : s.cand}`}
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  >
                    <b>{t.kind === 'ai' ? 'Interviewer' : 'Candidate'}</b>
                    <span>{t.text}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
      <div className={s.controls} data-needs-js="">
        <button className={s.play} type="button" onClick={onPlay}>
          {playing ? (
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" /></svg>
          ) : (
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4" fill="currentColor" /></svg>
          )}
          <span>{playing ? 'Stop' : 'Play a turn'}</span>
        </button>
        <ol className={s.steps} aria-label="Steps in one turn">
          {STEPS.map((st, n) => (
            <li key={st.name}>
              <button type="button" className={s.step} aria-current={n === step ? 'step' : undefined} onClick={() => onStep(n)}>
                <b>{n + 1}</b>{st.name}
              </button>
            </li>
          ))}
        </ol>
        <span className="sr-only" aria-live="polite">{live}</span>
      </div>
    </div>
  )
}
