// Runs every browser check against the built site and prints one pass/fail table; exits 1 if anything fails.
//   npm run check        builds first, then checks
//   npm run check:only   checks the build already in dist
// Needs Google Chrome (set CHROME_PATH if it is not in the default place). ONLY=nav,a11y runs a subset.
// Each check is its own script in this folder; its raw output goes to checks/.out/.
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const out = join(here, '.out')
const PORT = 4181
const base = `http://localhost:${PORT}`

/** Runs one check script; resolves with its output, whatever its exit code */
function run(script, args, env = {}) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [join(here, script), ...args], { cwd: root, env: { ...process.env, ...env } })
    let text = ''
    p.stdout.on('data', (d) => (text += d))
    p.stderr.on('data', (d) => (text += d))
    const timer = setTimeout(() => p.kill(), 15 * 60 * 1000)
    p.on('close', () => {
      clearTimeout(timer)
      resolve(text)
    })
  })
}

const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'))
/** Lines a script printed as PASS/FAIL, as results */
const passFail = (text) =>
  text.split('\n').filter((l) => /^(PASS|FAIL)\s/.test(l)).map((l) => ({ ok: l.startsWith('PASS'), name: l.slice(6).trim() }))
const consoleClean = (text) => ({ ok: /No console errors/.test(text), name: 'no console errors' })

const LANDED = ['desktopFirst', 'phoneFirst', 'casePage', 'casePhone']
const SPLASH_EL = { desktopFirst: false, desktopSecond: true, phoneFirst: false, skip: false, reduced: true, hash: true, casePage: false, casePhone: false, notFound: false }

const CHECKS = {
  splash: async () => {
    const dir = join(out, 'splash')
    const text = await run('splash.mjs', [base, dir])
    let r
    try {
      r = readJson(join(dir, 'results.json'))
    } catch {
      return [{ ok: false, name: 'splash ran', detail: text.slice(-400) }]
    }
    const res = []
    for (const [k, want] of Object.entries(SPLASH_EL)) {
      const v = r[k] ?? {}
      const s = v.state ?? {}
      const el = s.splashEl ?? v.splashEl
      const errors = (v.errors ?? []).filter((e) => !/nothing-here/.test(e))
      let ok = el === want && s.hydrated !== false && errors.length === 0
      let detail = `splash element ${el ? 'kept' : 'removed'}, ${errors.length} errors`
      if (LANDED.includes(k)) {
        const off = [s.land?.firstJ, s.land?.lastL].flatMap((p) => (p ? [Math.abs(p.dx), Math.abs(p.dy)] : [99]))
        ok &&= Math.max(...off) <= 1.5
        detail += `, lands within ${Math.max(...off)}px`
      }
      if (k === 'skip') {
        ok &&= v.goneMsAfterClick < 400
        detail += `, gone ${v.goneMsAfterClick}ms after a click`
      }
      res.push({ ok, name: `splash: ${k}`, detail })
    }
    const nm = r.noModule?.at4200 ?? {}
    res.push({ ok: nm.vis === 'hidden' && nm.introOp === '1' && nm.h1Vis === 'visible', name: 'splash: ends by itself without scripts', detail: JSON.stringify(nm) })
    return res
  },

  motion: async () => {
    const dir = join(out, 'motion')
    const text = await run('w2.mjs', [base, dir])
    let r
    try {
      r = readJson(join(dir, 'results.json'))
    } catch {
      return [{ ok: false, name: 'motion ran', detail: text.slice(-400) }]
    }
    const errs = [r.navErrors, r.homeErrors, r.caseErrors, r.reduced?.errors].flat().filter(Boolean)
    return [
      { ok: r.homeToCase.named === 0 && r.homeToCase.vt.after.includes('ai-interview:H1'), name: 'transition: home title grows into the case title', detail: JSON.stringify(r.homeToCase.vt) },
      { ok: r.nextCard.vt.after.includes('erp-faq-chatbot:H1'), name: 'transition: next-case card into its title', detail: JSON.stringify(r.nextCard.vt) },
      { ok: r.toWork.named === 0 && r.toWork.path === '/#work', name: 'transition: back to the work list', detail: r.toWork.path },
      { ok: r.parallax.right.at(-1) > 5 && r.parallax.right[0] === 0, name: 'drawer depth: front cards move, back cards stay', detail: `${r.parallax.right.at(-1)} / ${r.parallax.right[0]}` },
      { ok: r.wordsWork.transforms.every((t) => t === 'none'), name: 'headings reveal word by word' },
      { ok: r.magnet === '7px 4px', name: 'magnetic buttons', detail: r.magnet },
      { ok: parseFloat(r.tilt.ry) > 0, name: 'cards tilt under the pointer', detail: r.tilt.ry },
      { ok: r.draw.bg === '100% 2px', name: 'links draw their underline', detail: r.draw.bg },
      { ok: Math.abs(r.progress.half.w - r.progress.half.vw / 2) < 30, name: 'reading progress line', detail: `${r.progress.half.w} of ${r.progress.half.vw}` },
      { ok: r.reduced.tilt === '' && r.reduced.vt.vts === 0, name: 'reduced motion turns the effects off' },
      { ok: errs.length === 0, name: 'motion: no console errors', detail: errs.join(' | ').slice(0, 300) },
    ]
  },

  nav: async () => {
    const text = await run('nav.mjs', [base])
    const res = passFail(text)
    return res.length >= 15 ? res : [...res, { ok: false, name: 'navigation ran all its tests', detail: text.slice(-400) }]
  },

  keys: async () => {
    const text = await run('keys.mjs', [base, join(out, 'keys')])
    return [
      { ok: /after "\/": input#ask-input/.test(text), name: 'keyboard: "/" focuses the ask box' },
      { ok: /Enter on Try: true/.test(text), name: 'keyboard: Enter asks a suggested question' },
      { ok: /Enter on chip: \/ flash= true/.test(text), name: 'keyboard: Enter on a source opens it' },
      { ...consoleClean(text), name: 'keyboard: no console errors' },
    ]
  },

  parts: async () => {
    const text = await run('newparts.mjs', [base])
    const res = passFail(text)
    return [...(res.length ? res : [{ ok: false, name: 'new parts ran', detail: text.slice(-400) }]), { ...consoleClean(text), name: 'new parts: no console errors' }]
  },

  a11y: async () => {
    const res = []
    for (const scheme of ['light', 'dark']) {
      const file = join(out, `a11y-${scheme}.json`)
      const text = await run('a11y.mjs', [base, file], { SCHEME: scheme })
      try {
        for (const v of Object.values(readJson(file))) res.push({ ok: v.v.length === 0, name: `axe, ${scheme}: ${v.label}`, detail: v.v.map((x) => x.id).join(', ') })
      } catch {
        res.push({ ok: false, name: `axe, ${scheme} ran`, detail: text.slice(-400) })
      }
    }
    return res
  },

  contrast: async () => {
    const res = []
    for (const scheme of ['light', 'dark']) {
      const text = await run('contrast.mjs', [base], { SCHEME: scheme })
      writeFileSync(join(out, `contrast-${scheme}.txt`), text)
      const m = /Checked (\d+) text runs, (\d+) below WCAG AA/.exec(text)
      res.push({ ok: !!m && m[2] === '0', name: `contrast, ${scheme}: every text run meets WCAG AA`, detail: m ? `${m[2]} of ${m[1]} below` : text.slice(-300) })
    }
    return res
  },

  reflow: async () => {
    const text = await run('manual.mjs', [base])
    writeFileSync(join(out, 'reflow.txt'), text)
    const bad = text.split('\n').filter((l) => /HORIZONTAL/.test(l))
    return [{ ok: bad.length === 0 && /scrollWidth/.test(text), name: 'no sideways scrolling at 320px, with or without text spacing', detail: bad.join(' | ').slice(0, 300) }]
  },
}

const only = process.env.ONLY?.split(',').map((s) => s.trim())
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const server = await preview({ root, logLevel: 'error', preview: { port: PORT, strictPort: true } })
let failed = 0
try {
  for (const [key, fn] of Object.entries(CHECKS)) {
    if (only && !only.includes(key)) continue
    const t0 = Date.now()
    process.stdout.write(`\n${key}\n`)
    for (const r of await fn()) {
      if (!r.ok) failed++
      console.log(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail && !r.ok ? `\n        ${r.detail}` : ''}`)
    }
    console.log(`  (${((Date.now() - t0) / 1000).toFixed(0)} s)`)
  }
} finally {
  await server.close()
}
console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.')
process.exit(failed ? 1 : 0)
