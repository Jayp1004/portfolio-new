import { setTheme, useTheme } from '../hooks/useTheme'
import s from './ThemeToggle.module.css'

/** Switches between the daytime catalogue and "After hours". A toggle button: pressed means dark. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const theme = useTheme()
  const dark = theme === 'dark'
  return (
    <button type="button" className={`${s.toggle} ${className}`} aria-pressed={dark} onClick={() => setTheme(dark ? 'light' : 'dark')} data-needs-js="" data-theme-toggle="">
      <span className={s.icon} aria-hidden="true">
        {dark ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
        )}
      </span>
      Dark theme
    </button>
  )
}
