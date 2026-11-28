import { createContext, useContext, type RefObject } from 'react'
import { PASSAGES } from '../content/passages'
import { SiteSearch, type Answer } from '../search/bm25'

export const SEARCH = new SiteSearch(PASSAGES)

export interface AskState {
  /** Sets the text in the ask box. The text itself is in its own context (useQuery), so typing
   *  re-renders only the box, not the drawer and the answer. */
  setQuery: (q: string) => void
  /** null until the first question has been asked */
  answer: Answer | null
  /** Runs a question. `fromUser` scrolls the drawer into view if it is mostly off screen. */
  ask: (q: string, fromUser?: boolean) => void
  /** The passage a source chip is pointing at, so its card can lift */
  hotId: string | null
  setHotId: (id: string | null) => void
  /** Bumped on every ask, so the drawer replays its pull animation for a repeated question */
  askCount: number
  heroRef: RefObject<HTMLElement | null>
  inputRef: RefObject<HTMLInputElement | null>
}

export const AskContext = createContext<AskState | null>(null)
export const QueryContext = createContext('')

/** Text in the ask box */
export function useQuery(): string {
  return useContext(QueryContext)
}

export function useAsk(): AskState {
  const v = useContext(AskContext)
  if (!v) throw new Error('useAsk must be used inside AskProvider')
  return v
}
