import type { SectionKey } from './sections'
import { ABOUT, CONTACT, JOURNEY, PROJECTS, TOOLS, WORK } from './site'
import { CASE_STUDIES, caseId, type CaseSlug } from './caseStudies'

/** One searchable passage. Every card in the drawer is one of these. */
export interface Passage {
  /** Element id on its page */
  id: string
  /** Short title, shown on the source chip */
  label: string
  /** Title on the drawer card: the role, project or group when the label is shared */
  title: string
  /** Where it lives, e.g. "More projects" or "AI Interview case study" */
  where: string
  /** Decides the tab colour */
  section: SectionKey
  text: string
  /** Page path the passage lives on */
  path: string
}

const home = (id: string, label: string, where: string, section: SectionKey, text: string, title = label): Passage => ({
  id, label, title, where, section, text, path: '/',
})

function buildPassages(): Passage[] {
  const out: Passage[] = []

  for (const w of WORK) {
    out.push(home(w.lead.id, w.title, 'Selected work', 'work', w.lead.text))
    out.push(home(w.proof.id, w.title, 'Selected work', 'work', w.proof.text))
  }
  for (const p of PROJECTS) {
    out.push(home(p.id, p.title, 'More projects', 'more', `${p.title}. ${p.kind}. ${p.text} Built with ${p.tags}.`))
  }
  for (const a of ABOUT.paras) out.push(home(a.id, 'About', 'About', 'about', a.text))
  out.push(home(JOURNEY.lead.id, 'Journey', 'Journey', 'journey', JOURNEY.lead.text))
  // The live page listed the newest role first; keep that order so ties rank the same way.
  for (const j of [...JOURNEY.items].reverse()) {
    out.push(home(j.id, 'Journey', 'Journey', 'journey', `${j.when}. ${j.role}. ${j.where ? j.where + '. ' : ''}${j.what}`, j.role))
  }
  for (const t of TOOLS) out.push(home(t.id, 'What I work with', 'Tools', 'about', `${t.group}. ${t.items}.`, t.group))
  out.push(home(CONTACT.id, 'Contact', 'Contact', 'contact', CONTACT.text))

  for (const slug of Object.keys(CASE_STUDIES) as CaseSlug[]) {
    const cs = CASE_STUDIES[slug]
    const path = `/work/${slug}`
    const add = (id: string, label: string, text: string) => out.push({ id, label, title: label, where: cs.name, section: 'work', text, path })
    add(caseId(slug, 'overview', 'dek'), 'Overview', cs.dek)
    for (const s of cs.sections) {
      if (s.placeholder) continue
      s.body.forEach((t, i) => add(caseId(slug, s.key, `body-${i}`), s.heading, t))
      s.after?.forEach((t, i) => add(caseId(slug, s.key, `after-${i}`), s.heading, t))
      if (s.aside && !s.asidePlaceholder) add(caseId(slug, s.key, 'aside'), s.heading, s.aside)
      s.steps?.forEach((t, i) => add(caseId(slug, s.key, `step-${i}`), s.heading, `${i + 1}. ${t}`))
    }
  }
  return out
}

export const PASSAGES: Passage[] = buildPassages()
