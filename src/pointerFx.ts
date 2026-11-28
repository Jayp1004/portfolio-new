/**
 * Two hover effects for a mouse, with one listener for the whole page:
 * - [data-magnetic]: a button leans a few pixels toward the pointer (CSS `translate`, eased in global.css).
 * - [data-tilt]: a card tilts toward the pointer (sets --rx and --ry, which its transform reads). A number
 *   in the attribute scales the tilt, for wide cards.
 * Nothing happens for touch or pen, or with reduced motion.
 */
const MAX_X = 7
const MAX_Y = 4
const TILT_Y = 6
const TILT_X = 5

const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v))

export function installPointerFx(): void {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  let magnet: HTMLElement | null = null
  let card: HTMLElement | null = null

  const release = () => {
    if (magnet) magnet.style.translate = ''
    if (card) {
      card.style.removeProperty('--rx')
      card.style.removeProperty('--ry')
    }
    magnet = card = null
  }

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || reduce.matches || !(e.target instanceof Element)) return
      const m = e.target.closest<HTMLElement>('[data-magnetic]')
      const c = e.target.closest<HTMLElement>('[data-tilt]')
      if (magnet && magnet !== m) magnet.style.translate = ''
      if (card && card !== c) {
        card.style.removeProperty('--rx')
        card.style.removeProperty('--ry')
      }
      magnet = m
      card = c
      if (m) {
        const r = m.getBoundingClientRect()
        const x = clamp((e.clientX - r.left - r.width / 2) * 0.22, MAX_X)
        const y = clamp((e.clientY - r.top - r.height / 2) * 0.3, MAX_Y)
        m.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
      }
      if (c) {
        const r = c.getBoundingClientRect()
        const k = Number(c.dataset.tilt) || 1
        c.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * TILT_Y * k).toFixed(2)}deg`)
        c.style.setProperty('--rx', `${(-((e.clientY - r.top) / r.height - 0.5) * TILT_X * k).toFixed(2)}deg`)
      }
    },
    { passive: true },
  )
  // The pointer left the window, or the page scrolled under a still pointer
  document.documentElement.addEventListener('pointerleave', release)
  window.addEventListener('scroll', release, { passive: true })
}
