// Renders the link-preview images (1200x630) and the home-screen icon with headless Chrome:
//   public/og/home.png, public/og/<case-slug>.png, public/apple-touch-icon.png
// Run with `npm run og` after changing a title or description. Set CHROME_PATH if Chrome is elsewhere.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createServer } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'

// Read titles and text from the site's own content files, so the images never drift from the pages.
const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { CASE_STUDIES } = await vite.ssrLoadModule('/src/content/caseStudies.ts')
const { PROFILE } = await vite.ssrLoadModule('/src/content/site.ts')
const { PASSAGES } = await vite.ssrLoadModule('/src/content/passages.ts')
await vite.close()

const fontUrl = pathToFileURL(join(root, 'node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2')).href
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const TAB = { work: '#FFE500', more: '#8EF0B4', about: '#FFB3D9', journey: '#9FD8FF', contact: '#FFC58A' }

const BASE_CSS = `
@font-face { font-family: S; src: url('${fontUrl}') format('woff2'); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; }
body { font-family: S, sans-serif; color: #111; background: radial-gradient(80% 90% at 75% 20%, #F6F5F0, #E2E1DA 80%); position: relative; }
.card { position: absolute; background: #fff; border: 1px solid #D6D5CE; border-radius: 6px 6px 3px 3px; padding: 18px 22px;
  box-shadow: 0 -2px 0 rgba(0,0,0,.03), 0 -16px 34px -14px rgba(0,0,0,.35), 0 24px 44px -22px rgba(0,0,0,.4); }
.card .t { position: absolute; top: -27px; height: 28px; padding: 0 14px; border-radius: 9px 9px 0 0; font-size: 14px; font-weight: 800; line-height: 28px; }
.card h3 { font-size: 26px; font-weight: 800; letter-spacing: -.03em; line-height: 1.1; }
.card h3 span { background: linear-gradient(100deg, transparent .6%, var(--c) 2.4%, var(--c) 96.5%, transparent 99.4%); padding: 0 .1em; border-radius: .3em .5em .4em .6em; }
.card p { margin-top: 8px; font-size: 16px; line-height: 1.45; color: #3D3D3B; }
.card:not(.front) p { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.drawer { position: absolute; left: 640px; width: 520px; top: 470px; height: 200px; border-radius: 16px 16px 0 0;
  background: linear-gradient(180deg, #F3F2EC, #DEDDD5); box-shadow: inset 0 1px 0 rgba(255,255,255,.85), 0 -20px 34px -18px rgba(0,0,0,.35); }
.drawer .label { position: absolute; left: 50%; top: 26px; width: 240px; height: 50px; margin-left: -120px; border: 2px solid #A9A79E; border-radius: 7px; background: #fff;
  display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 700; color: #3D3D3B; }
.drawer .handle { position: absolute; left: 50%; top: 94px; width: 110px; height: 16px; margin-left: -55px; border-radius: 8px; background: linear-gradient(180deg, #C4C2B9, #9D9B92); }
`

const snippet = (t, n = 96) => (t.length > n ? t.slice(0, n - 3).replace(/\s+\S*$/, '') + '…' : t)

/** Three cards pulled up out of a drawer, on the right of the image */
function drawer(cards) {
  const pos = [
    { left: 668, top: 96, w: 464 },
    { left: 654, top: 210, w: 492 },
    { left: 640, top: 326, w: 520 },
  ]
  const tabLeft = ['62%', '8%', '40%']
  return (
    cards
      .map((c, i) => `<div class="card${i === cards.length - 1 ? ' front' : ''}" style="left:${pos[i].left}px;top:${pos[i].top}px;width:${pos[i].w}px;height:200px;--c:${c.tab}">
        <span class="t" style="left:${tabLeft[i]};background:${c.tab}">${esc(c.label)}</span>
        <h3><span>${esc(c.title)}</span></h3><p>${esc(snippet(c.text))}</p></div>`)
      .join('') + `<div class="drawer"><div class="label">Jay Patel, ${PASSAGES.length} passages</div><div class="handle"></div></div>`
  )
}

const byId = (id) => PASSAGES.find((p) => p.id === id)
const LABEL = { work: 'Selected work', more: 'More projects', about: 'About', journey: 'Journey', contact: 'Contact' }
const passageCard = (id) => {
  const p = byId(id)
  if (!p) throw new Error(`No passage ${id}`)
  return { title: p.title, text: p.text, tab: TAB[p.section], label: LABEL[p.section] }
}

const pages = []

pages.push({
  file: 'public/og/home.png',
  w: 1200,
  h: 630,
  html: `<style>${BASE_CSS}
    .name { position: absolute; left: 64px; top: 70px; font-weight: 900; font-size: 178px; line-height: .84; letter-spacing: -.055em; }
    .intro { position: absolute; left: 68px; top: 410px; width: 520px; font-size: 27px; line-height: 1.4; color: #3D3D3B; }
    .key { position: absolute; left: 68px; bottom: 44px; display: flex; gap: 10px; }
    .key i { width: 40px; height: 14px; border-radius: 5px 5px 0 0; }
  </style>
  <div class="name">Jay<br>Patel</div>
  <p class="intro">${esc(PROFILE.intro.split('. ')[0])}.</p>
  <div class="key">${Object.values(TAB).map((c) => `<i style="background:${c}"></i>`).join('')}</div>
  ${drawer([passageCard('work-faq-lead'), passageCard('about-1'), passageCard('work-ai-interview-lead')])}`,
})

for (const cs of Object.values(CASE_STUDIES)) {
  const picks = cs.sections.filter((s) => !s.placeholder && s.key !== 'problem').slice(0, 3)
  const cards = picks.map((s) => ({ title: s.heading, text: s.body[0], tab: TAB.work, label: 'Selected work' }))
  pages.push({
    file: `public/og/${cs.slug}.png`,
    w: 1200,
    h: 630,
    html: `<style>${BASE_CSS}
      .left { position: absolute; left: 64px; top: 64px; bottom: 48px; width: 560px; display: flex; flex-direction: column; align-items: flex-start; }
      .tab { height: 34px; padding: 0 18px; border-radius: 10px 10px 0 0; background: #FFE500; font-size: 17px; font-weight: 800; line-height: 34px; }
      .title { margin-top: 14px; font-weight: 900; font-size: ${cs.title.length > 16 ? 72 : 96}px; line-height: .9; letter-spacing: -.055em; }
      .dek { margin-top: 26px; font-size: 25px; line-height: 1.42; color: #3D3D3B; }
      .by { margin-top: auto; font-size: 22px; font-weight: 800; letter-spacing: -.02em; }
      .by span { font-weight: 500; color: #67665F; }
    </style>
    <div class="left"><span class="tab">Case study</span>
    <div class="title">${esc(cs.title)}</div>
    <p class="dek">${esc(cs.dek)}</p>
    <p class="by">Jay Patel <span>&nbsp;AI developer, Vadodara</span></p></div>
    ${drawer(cards)}`,
  })
}

pages.push({
  file: 'public/apple-touch-icon.png',
  w: 180,
  h: 180,
  html: `<style>${BASE_CSS} html, body { width: 180px; height: 180px; background: #EDECE6; }
    .c { position: absolute; left: 26px; top: 58px; width: 128px; height: 92px; background: #fff; border: 5px solid #111; border-radius: 10px; }
    .t { position: absolute; left: 34px; top: 34px; width: 58px; height: 30px; background: #FFE500; border: 5px solid #111; border-bottom: 0; border-radius: 9px 9px 0 0; }
    .l { position: absolute; left: 46px; height: 7px; border-radius: 4px; background: #111; }
  </style><div class="t"></div><div class="c"></div><div class="l" style="top:88px;width:88px"></div><div class="l" style="top:108px;width:60px"></div>`,
})

// Headless Chrome over the DevTools protocol
const PORT = 9341
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'og-'))}`,
  '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws
for (let i = 0; i < 60 && !ws; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
    const page = list.find((t) => t.type === 'page')
    if (page) ws = new WebSocket(page.webSocketDebuggerUrl)
  } catch { /* Chrome still starting */ }
  await sleep(200)
}
if (!ws) throw new Error(`Could not start Chrome at ${CHROME}`)
// The socket may already be open by now, so check before waiting for the event.
if (ws.readyState !== WebSocket.OPEN) await new Promise((r) => ws.addEventListener('open', r, { once: true }))
let id = 0
const pending = new Map()
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
})
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
await send('Page.enable')

const tmp = mkdtempSync(join(tmpdir(), 'og-html-'))
for (const p of pages) {
  const htmlFile = join(tmp, 'page.html')
  writeFileSync(htmlFile, `<!doctype html><meta charset="utf-8">${p.html}`)
  await send('Emulation.setDeviceMetricsOverride', { width: p.w, height: p.h, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: pathToFileURL(htmlFile).href })
  await sleep(700)
  await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true })
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: p.w, height: p.h, scale: 1 } })
  const out = join(root, p.file)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, Buffer.from(shot.result.data, 'base64'))
  console.log('wrote', p.file)
}
ws.close()
chrome.kill()
process.exit(0)
