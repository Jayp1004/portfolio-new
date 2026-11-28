import { useSyncExternalStore } from 'react'

/**
 * Light or dark. The site follows the system setting until the visitor picks one with the theme button;
 * the pick is kept in this browser (localStorage "theme") and applied before the first paint by the
 * script in index.html, as data-theme on <html>.
 */
export type Theme = 'light' | 'dark'

const DARK_QUERY = '(prefers-color-scheme: dark)'
const THEME_COLOR: Record<Theme, string> = { light: '#EDECE6', dark: '#191815' }

function current(): Theme {
  const chosen = document.documentElement.getAttribute('data-theme')
  if (chosen === 'light' || chosen === 'dark') return chosen
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

function subscribe(onChange: () => void): () => void {
  const mq = window.matchMedia(DARK_QUERY)
  const mo = new MutationObserver(onChange)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  mq.addEventListener('change', onChange)
  return () => {
    mo.disconnect()
    mq.removeEventListener('change', onChange)
  }
}

export function setTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme)
  // The browser bar follows the pick too, not only the system setting
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', THEME_COLOR[theme]))
  try {
    localStorage.setItem('theme', theme)
  } catch {
    // Storage blocked: the pick lasts for this page only
  }
}

/** The theme on screen. The prerendered page assumes light, and the real value follows straight after. */
export const useTheme = (): Theme => useSyncExternalStore(subscribe, current, () => 'light')
