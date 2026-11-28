import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ToastContext } from './toastContext'


/** One short status message at a time, announced politely to screen readers. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const show = useCallback((m: string) => {
    setMsg(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMsg(''), 2600)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast" role="status" aria-live="polite" data-on={msg ? 'true' : 'false'}>
        {msg}
      </div>
    </ToastContext.Provider>
  )
}

