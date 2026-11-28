import { MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { AskProvider } from './state/ask'
import { ToastProvider } from './state/toast'

/** Shared by the browser entry and the prerender entry, so both render the same tree. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    // "user": every Motion animation follows the visitor's reduced-motion setting
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AskProvider>{children}</AskProvider>
      </ToastProvider>
    </MotionConfig>
  )
}
