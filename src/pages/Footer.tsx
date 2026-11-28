import s from '../sections/sections.module.css'

/** The drawer is on the home page only, so only the home page mentions it. */
export function Footer({ home = false }: { home?: boolean }) {
  return (
    <footer className={s.footer}>
      <span>© 2026 Jay Patel</span>
      {home && <span>Every card in the drawer is a passage from this site.</span>}
    </footer>
  )
}
