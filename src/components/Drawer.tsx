import { AnimatePresence, motion, useSpring, useTransform, type MotionValue } from 'motion/react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { PASSAGES, type Passage } from '../content/passages'
import { SECTIONS, SECTION_BY_KEY } from '../content/sections'
import { usePassageNav } from '../hooks/usePassageNav'
import { useSplashDone } from '../hooks/useSplashDone'
import { SEARCH, useAsk } from '../state/askContext'
import { AnswerPanel } from './AnswerPanel'
import s from './Drawer.module.css'

/* Drawer geometry, in stage pixels. Slot 0 is at the back, the last slot at the front. */
const SLOTS = 14
const STAGE_W = 560
const FRONT_W = 440
const FRONT_H = 230
const FRONT_TOP = 350
const STEP = 26
const SHRINK = 0.965
const RAISE = 120
/** The slots the answer's cards are pulled up from */
const RAISED = [4, 8, 11]
/** How far the front card shifts with the pointer, in stage pixels. Cards further back shift less, which gives the drawer depth. */
const PARALLAX = 26
/** Tabs stay on the right part of each card, so they never cover the title of the card behind */
const TAB_POS = ['50%', '70%', '58%', '76%', '64%']

/** The cards filed in the drawer before any question, chosen so the tab colours mix. */
const BASE_IDS = [
  'tools-ai', 'project-splitrider', 'erp-faq-chatbot-answered-body-0', 'journey-btech',
  'ai-interview-injection-body-0', 'project-currency-detection', 'about-2', 'erp-faq-chatbot-screens-body-0',
  'ai-interview-cv-body-0', 'journey-junior', 'project-resume-analyzer', 'ai-interview-ignores-body-0',
  'hrms-ai-reporting-no-data-body-0', 'contact-lead',
]
const NONE: Passage[] = []
const BY_ID = new Map(PASSAGES.map((p) => [p.id, p]))
const BASE = BASE_IDS.map((id) => BY_ID.get(id)).filter((p): p is Passage => !!p)
const RESERVE = PASSAGES.filter((p) => !BASE_IDS.includes(p.id))

interface SlotView {
  p: Passage
  raised: boolean
}

function layoutSlots(pulled: Passage[]): SlotView[] {
  const pulledIds = new Set(pulled.map((p) => p.id))
  const used = new Set<string>()
  const reserve = RESERVE.filter((p) => !pulledIds.has(p.id))
  const views: SlotView[] = BASE.map((p, i) => {
    const k = RAISED.indexOf(i)
    if (k >= 0 && pulled[k]) return { p: pulled[k], raised: true }
    if (pulledIds.has(p.id)) {
      const swap = reserve.find((r) => !used.has(r.id)) ?? p
      used.add(swap.id)
      return { p: swap, raised: false }
    }
    return { p, raised: false }
  })
  return views
}

function geometry(i: number) {
  const d = SLOTS - 1 - i
  const sc = Math.pow(SHRINK, d)
  const w = Math.round(FRONT_W * sc)
  return { d, w, h: Math.round(FRONT_H * sc), top: FRONT_TOP - d * STEP, left: Math.round((STAGE_W - w) / 2) }
}

const snippet = (t: string) => (t.length > 120 ? t.slice(0, 117).replace(/\s+\S*$/, '') + '…' : t)

export function Drawer() {
  const { answer, hotId, askCount, heroRef } = useAsk()
  const reduce = usePrefersReducedMotion()
  const openPassage = usePassageNav()
  const wrapRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [mounted, setMounted] = useState(false)
  // The cards wait in the air until the splash has lifted, then drop in.
  const ready = useSplashDone()

  const pulled = answer?.kind === 'answer' ? answer.pulled : NONE
  const views = useMemo(() => layoutSlots(pulled), [pulled])

  useEffect(() => {
    if (!ready) return
    const t = window.setTimeout(() => setMounted(true), 50)
    return () => window.clearTimeout(t)
  }, [ready])

  // Fit the fixed-size stage to the space it has.
  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e.contentRect
      // Wide scene: the stage fills a fixed-height box, so it must fit both ways.
      // Stacked: the box takes its height from the scale, so only width counts, capped so it doesn't tower.
      const wide = getComputedStyle(el).position === 'absolute'
      const sc = wide ? Math.min(w / 575, h / 705, 1.12) : Math.min(w / 575, 0.9)
      setScale(Math.max(0.5, sc))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // The drawer leans a little toward the pointer.
  const rotX = useSpring(0, { stiffness: 120, damping: 18 })
  const rotY = useSpring(0, { stiffness: 120, damping: 18 })
  /** Pointer position across the drawer, -0.5 to 0.5 */
  const px = useSpring(0, { stiffness: 120, damping: 18 })
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    rotY.set(x * 7)
    rotX.set(-((e.clientY - r.top) / r.height - 0.5) * 5)
    px.set(x)
  }
  const onLeave = () => { rotX.set(0); rotY.set(0); px.set(0) }

  return (
    <section ref={heroRef} id="drawer" className={s.hero} aria-label="Passages from this site, filed as cards in a drawer">
      <div className={s.scene}>
      <ul className={s.key} aria-label="Colour key">
        {SECTIONS.map((sec) => (
          <li key={sec.key}>
            <span className={s.keyTab} style={{ background: sec.colorVar }} aria-hidden="true" />
            {sec.label}
          </li>
        ))}
      </ul>

      <div
        ref={wrapRef}
        className={s.stageWrap}
        style={{ ['--s' as string]: scale }}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        aria-hidden="true"
      >
        <motion.div className={s.stage} style={{ rotateX: rotX, rotateY: rotY, transformPerspective: 1400 }}>
          <div className={s.well} />
          {views.map((v, i) => {
            const g = geometry(i)
            const raisedNow = v.raised
            const key = raisedNow ? `${v.p.id}:${askCount}` : v.p.id
            return (
              <div key={i} className={s.slot} style={{ left: g.left, top: g.top, width: g.w, height: g.h, zIndex: i + 1, ['--depth' as string]: (g.d / (SLOTS - 1)).toFixed(3) }}>
                <AnimatePresence>
                  <Card
                    key={key}
                    p={v.p}
                    raised={raisedNow}
                    hot={hotId === v.p.id}
                    showText={raisedNow || g.d <= 1}
                    tabLeft={TAB_POS[i % TAB_POS.length]}
                    entry={!mounted ? 'drop' : raisedNow ? 'rise' : 'swap'}
                    dropDelay={0.15 + i * 0.06}
                    riseDelay={0.08 + RAISED.indexOf(i) * 0.09}
                    reduce={reduce}
                    hold={!ready}
                    depth={g.d}
                    px={px}
                    onOpen={() => openPassage(v.p)}
                  />
                </AnimatePresence>
              </div>
            )
          })}
          <div className={s.front}>
            <div className={s.label}>{`Jay Patel, ${SEARCH.size} passages`}</div>
            <div className={s.handle} />
          </div>
        </motion.div>
      </div>

      <AnswerPanel />
      </div>
    </section>
  )
}

interface CardProps {
  p: Passage
  raised: boolean
  hot: boolean
  showText: boolean
  tabLeft: string
  entry: 'drop' | 'rise' | 'swap'
  dropDelay: number
  riseDelay: number
  reduce: boolean
  /** Keep the card where it starts (the splash is still up) */
  hold: boolean
  /** Slots from the front: 0 is the front card */
  depth: number
  px: MotionValue<number>
  onOpen: () => void
}

function Card({ p, raised, hot, showText, tabLeft, entry, dropDelay, riseDelay, reduce, hold, depth, px, onOpen }: CardProps) {
  const x = useTransform(px, (v) => v * PARALLAX * (1 - depth / (SLOTS - 1)))
  const sec = SECTION_BY_KEY[p.section]
  const y = raised ? -RAISE - (hot ? 16 : 0) : 0
  const initial = reduce
    ? false
    : entry === 'drop'
      ? { y: -420, opacity: 0, rotate: -2 }
      : entry === 'rise'
        ? { y: 70, opacity: 0 }
        : { y: 40, opacity: 0 }
  const delay = entry === 'drop' ? dropDelay : entry === 'rise' ? riseDelay : 0
  return (
    <motion.div
      className={s.card}
      data-reveal=""
      data-raised={raised ? 'true' : 'false'}
      data-hot={hot ? 'true' : 'false'}
      style={{ ['--tab' as string]: sec.colorVar, x }}
      initial={initial}
      animate={hold ? undefined : { y, opacity: 1, rotate: 0 }}
      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { y: 90, opacity: 0, transition: { duration: 0.28, ease: 'easeIn' } }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: entry === 'drop' ? 170 : 210, damping: entry === 'drop' ? 19 : 22, delay }}
      whileHover={reduce ? undefined : { y: y - 8, transition: { type: 'spring', stiffness: 400, damping: 26 } }}
      onClick={raised ? onOpen : undefined}
    >
      <span className={s.tab} style={{ left: tabLeft }}>{sec.label}</span>
      <div className={s.title}>
        {raised ? <span className={s.titleMark}>{p.title}</span> : p.title}
      </div>
      {showText && <div className={s.text}>{snippet(p.text)}</div>}
      {raised && <div className={s.where}>{p.where}</div>}
    </motion.div>
  )
}
