/**
 * BM25 over this site's own passages, ported from the live page. It runs in the browser and
 * no AI model writes the answer: the answer is the best-matching sentences, quoted.
 */
import type { Passage } from '../content/passages'

const STOP = new Set(
  ('a an the is are was were be been being how what where when who whom why which do does did i im me my you your it its of to in on for with and or at by from as that this these those can could would should will about into than then so if not no has have had there their they them we our us any all jay patel he his him s t ve').split(' '),
)
const SUFFIXES = ['ations', 'ation', 'ings', 'ing', 'ers', 'er', 'es', 'ed', 'ly', 's', 'e']

export function stem(w: string): string {
  if (w.length <= 3) return w
  if (/(ies|ied)$/.test(w)) return w.slice(0, -3) + 'y'
  for (const s of SUFFIXES) if (w.endsWith(s) && w.length - s.length >= 3) return w.slice(0, -s.length)
  return w
}
const words = (t: string): string[] => t.toLowerCase().match(/[a-z0-9]+/g) ?? []
const tokenize = (t: string): string[] => words(t).filter((w) => !STOP.has(w)).map(stem)

/** A few question words pull in the words the site actually uses, at half weight. */
const EXPAND_RAW: Record<string, string> = {
  study: 'university college degree tech coursework semester', studied: 'university college degree tech coursework semester',
  injection: 'instruction aimed ignore flagged', inject: 'instruction aimed ignore flagged',
  search: 'retrieval faiss bm25 passages index', bot: 'assistant chatbot', faq: 'manuals chatbot', grade: 'cgpa sgpa',
  job: 'developer intern role', work: 'developer intern', tool: 'python fastapi react node', stack: 'python fastapi react node',
  skill: 'python fastapi react node', contact: 'email linkedin github', voice: 'whisper speech spoken', speech: 'whisper spoken',
  security: 'hash injection flagged', safe: 'hash injection flagged',
  screenshot: 'screens vision describes', image: 'screenshots screens', picture: 'screenshots screens',
  resume: 'cv analyzer job description', hire: 'open full-time freelance collaborations', available: 'open full-time freelance collaborations',
  hackathon: 'adobe workshops', interest: 'interested', experience: 'developer intern solutionone',
}
const EXPAND = new Map<string, string[]>(Object.entries(EXPAND_RAW).map(([k, v]) => [stem(k), tokenize(v)]))

type Terms = Map<string, number>

interface Doc {
  p: Passage
  len: number
  tf: Map<string, number>
}

export interface Hit {
  p: Passage
  score: number
}

/** A run of answer text; `mark` runs matched the question. */
export interface Segment {
  text: string
  mark: boolean
}

export interface AnswerPart {
  p: Passage
  segments: Segment[]
}

export type Answer =
  | { kind: 'empty'; message: string }
  | { kind: 'answer'; question: string; parts: AnswerPart[]; sources: Passage[]; pulled: Passage[] }

export class SiteSearch {
  private docs: Doc[]
  private df = new Map<string, number>()
  private avgdl: number
  readonly size: number

  constructor(passages: Passage[]) {
    this.docs = passages.map((p) => {
      const toks = tokenize(p.label + ' ' + p.text)
      const tf = new Map<string, number>()
      for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1)
      return { p, len: toks.length, tf }
    })
    let total = 0
    for (const d of this.docs) {
      total += d.len
      for (const t of d.tf.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1)
    }
    this.size = this.docs.length
    this.avgdl = total / Math.max(this.size, 1)
  }

  private queryTerms(q: string): Terms {
    const w: Terms = new Map()
    for (const t of tokenize(q)) {
      w.set(t, 1)
      for (const x of EXPAND.get(t) ?? []) if (!w.has(x)) w.set(x, 0.5)
    }
    return w
  }

  search(q: string, limit: number): { terms: Terms; hits: Hit[] } {
    const terms = this.queryTerms(q)
    if (!terms.size) return { terms, hits: [] }
    const N = this.size
    const hits = this.docs
      .map((d) => {
        let s = 0
        for (const [t, weight] of terms) {
          const f = d.tf.get(t)
          if (!f) continue
          const df = this.df.get(t) ?? 0
          const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5))
          s += (weight * idf * (f * 2.2)) / (f + 1.2 * (0.25 + (0.75 * d.len) / this.avgdl))
        }
        return { p: d.p, score: s }
      })
      .filter((h) => h.score > 0)
      .sort((a, b) => b.score - a.score)
    return { terms, hits: hits.slice(0, limit) }
  }

  /** Builds the quoted answer for a question, or a short message when nothing matches. */
  answer(question: string): Answer {
    const q = question.trim()
    if (!q) return { kind: 'empty', message: 'Type a question about my projects, my studies or the tools I use.' }
    const { terms, hits } = this.search(q, 6)
    if (!hits.length) {
      return { kind: 'empty', message: 'Nothing on this site answers that. Try asking about the interviewer, the FAQ bot or where Jay studied.' }
    }
    const top = hits[0].score
    const parts: AnswerPart[] = []
    hits.slice(0, 2).forEach((h, idx) => {
      if (idx > 0 && h.score < top * 0.4) return
      const ss = sentences(h.p.text)
      let bi = 0
      let bs = -1
      ss.forEach((s, i) => {
        const sc = scoreSentence(s, terms) * (s.length < 60 ? 0.6 : 1)
        if (sc > bs) { bs = sc; bi = i }
      })
      let chosen = ss[bi]
      if (idx === 0 && chosen.length < 170 && ss[bi + 1]) chosen += ' ' + ss[bi + 1]
      parts.push({ p: h.p, segments: highlight(clip(chosen, 300), terms) })
    })

    // Up to three sources, one per title and place, each at least 35% as strong as the best match.
    const sources: Passage[] = []
    const seen = new Set<string>()
    for (const h of hits) {
      const key = h.p.label + h.p.where
      if (seen.has(key) || sources.length >= 3 || h.score < top * 0.35) continue
      seen.add(key)
      sources.push(h.p)
    }
    // The cards pulled from the drawer: the sources first, then any quoted passage not yet shown.
    const pulled: Passage[] = [...sources]
    for (const part of parts) if (pulled.length < 3 && !pulled.some((x) => x.label === part.p.label)) pulled.push(part.p)

    return { kind: 'answer', question: q, parts, sources, pulled }
  }
}

function sentences(t: string): string[] {
  return t.split(/(?<=[.!?])\s+(?=["“(A-Z0-9])/)
}
function scoreSentence(s: string, terms: Terms): number {
  let sc = 0
  for (const w of words(s)) if (!STOP.has(w)) sc += terms.get(stem(w)) ?? 0
  return sc
}
function clip(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 3).replace(/\s+\S*$/, '') + '…' : s
}
function highlight(s: string, terms: Terms): Segment[] {
  const out: Segment[] = []
  let last = 0
  for (const m of s.matchAll(/[A-Za-z0-9]+/g)) {
    const w = m[0].toLowerCase()
    if (STOP.has(w) || !terms.has(stem(w))) continue
    const at = m.index ?? 0
    if (at > last) out.push({ text: s.slice(last, at), mark: false })
    out.push({ text: m[0], mark: true })
    last = at + m[0].length
  }
  if (last < s.length) out.push({ text: s.slice(last), mark: false })
  return mergeMarks(out)
}
/** Joins neighbouring marks separated only by a space, so "prompt injection" is one swipe. */
function mergeMarks(segs: Segment[]): Segment[] {
  const out: Segment[] = []
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i]
    const prev = out[out.length - 1]
    if (s.mark && prev && !prev.mark && prev.text === ' ' && out.length >= 2 && out[out.length - 2].mark) {
      out.pop()
      out[out.length - 1] = { text: out[out.length - 1].text + ' ' + s.text, mark: true }
      continue
    }
    out.push(s)
  }
  return out
}
