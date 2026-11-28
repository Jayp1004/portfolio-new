/**
 * The splash on a visitor's first page load in a session. index.html draws it, and an inline script
 * there decides whether it shows: once per session, never with reduced motion or on a link to a section.
 *
 * This module hands it over to the page. The typed name glides onto the page's own name
 * ([data-splash-target]) while the card and the desk fade, then the page's entrance ([data-enter]) plays.
 * Any click, key, wheel or touch skips straight to the page.
 */

/** When the hand-off starts, in ms after navigation start. The name has been typed by then. */
const HANDOFF_AT = 1000
/** Scripts this late: the CSS fallback is about to end the splash anyway, so just show the page. */
const LATE = 2300
const FLIGHT_MS = 650
const SKIP_MS = 220

type Listener = () => void

const root = typeof document === 'undefined' ? null : document.documentElement
let done = !root || !root.hasAttribute('data-splash')
const shown = !done
const listeners = new Set<Listener>()

/** Whether this page load showed the splash */
export const splashShown = (): boolean => shown
export const isSplashDone = (): boolean => done
export function subscribeSplash(cb: Listener): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
/** Calls back once the splash has gone, straight away if there is none. Returns an unsubscribe. */
export function onSplashDone(cb: Listener): () => void {
  if (done) {
    cb()
    return () => {}
  }
  return subscribeSplash(cb)
}

export function runSplash(): void {
  if (done || !root) return
  const el = document.getElementById('splash')
  if (!el || performance.now() > LATE) {
    finish(el, false)
    return
  }
  // From here the script drives the exit, not the CSS timer.
  root.setAttribute('data-splash', 'handoff')

  const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
  let timer = 0
  let started = false
  const start = (skipped: boolean) => {
    if (started) return
    started = true
    window.clearTimeout(timer)
    events.forEach((n) => window.removeEventListener(n, skip, true))
    if (skipped) leaveQuickly(el)
    else void handOff(el)
  }
  const skip = () => start(true)
  events.forEach((n) => window.addEventListener(n, skip, { capture: true, passive: true }))
  timer = window.setTimeout(() => start(false), Math.max(0, HANDOFF_AT - performance.now()))
}

function leaveQuickly(el: HTMLElement) {
  el.classList.add('sp-skip')
  window.setTimeout(() => finish(el, false), SKIP_MS)
}

async function handOff(el: HTMLElement) {
  // Measure with the real font, but never wait long for it
  await Promise.race([document.fonts?.ready, new Promise((r) => window.setTimeout(r, 250))])
  const name = el.querySelector<HTMLElement>('.sp-name')
  const target = document.querySelector<HTMLElement>('[data-splash-target]')
  const a = name?.getBoundingClientRect()
  const b = target?.getBoundingClientRect()
  // No name on this page (the 404), or it is scrolled out of view: just fade
  if (!name || !target || !a || !b || !a.height || !b.height || b.bottom < 0 || b.top > window.innerHeight) {
    leaveQuickly(el)
    return
  }
  // Both names are built the same way (line height, tracking, weight), so the font sizes give the scale.
  const scale = parseFloat(getComputedStyle(target).fontSize) / parseFloat(getComputedStyle(name).fontSize)
  root?.setAttribute('data-splash', 'flight')
  el.classList.add('sp-leaving')
  const flight = name.animate(
    [{ transform: 'none' }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${scale})` }],
    { duration: FLIGHT_MS, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' },
  )
  flight.finished.then(
    () => finish(el, true),
    () => finish(el, true),
  )
}

function finish(el: HTMLElement | null, landed: boolean) {
  if (done || !root) return
  done = true
  // The entrance animations were held (or delayed); rewind them so they play from the start.
  document.querySelectorAll('[data-enter]').forEach((n) => n.getAnimations().forEach((a) => { a.currentTime = 0 }))
  // The page's name has been in place under the splash all along (and the splash name may have just
  // landed on it), so it doesn't rise in again, however the splash ended.
  document.querySelector('[data-splash-target]')?.setAttribute('data-landed', landed ? 'flight' : 'cut')
  root.removeAttribute('data-splash')
  el?.remove()
  listeners.forEach((l) => l())
  listeners.clear()
}
