import { PROJECTS, WORK } from './site'

/** The five drawer sections. Each has its own tab colour, used on cards, chips, dividers and the contents list. */
export type SectionKey = 'work' | 'more' | 'about' | 'journey' | 'contact'

export interface SectionInfo {
  key: SectionKey
  label: string
  /** Short description shown next to the label in the contents list */
  meta: string
  /** CSS custom property holding the tab colour */
  colorVar: string
}

export const SECTIONS: SectionInfo[] = [
  { key: 'work', label: 'Selected work', meta: `${WORK.length} case studies`, colorVar: 'var(--tab-work)' },
  { key: 'more', label: 'More projects', meta: `${PROJECTS.length} projects`, colorVar: 'var(--tab-more)' },
  { key: 'about', label: 'About', meta: 'RAG, search, APIs', colorVar: 'var(--tab-about)' },
  { key: 'journey', label: 'Journey', meta: '2022 to now', colorVar: 'var(--tab-journey)' },
  { key: 'contact', label: 'Contact', meta: 'Email and links', colorVar: 'var(--tab-contact)' },
]

export const SECTION_BY_KEY = Object.fromEntries(SECTIONS.map((s) => [s.key, s])) as Record<SectionKey, SectionInfo>
