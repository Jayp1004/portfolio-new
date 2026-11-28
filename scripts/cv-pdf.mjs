// Prints the built CV page (/cv) to public/Jay-Patel-CV.pdf with headless Chrome, so the PDF is the page itself.
// Run `npm run build`, then `npm run cv-pdf`, then build again so dist carries the new PDF. Set CHROME_PATH if
// Chrome is elsewhere. It also records the CV's text in scripts/cv-pdf.sum; the build warns when the page's text
// no longer matches, which means the PDF is out of date.
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'
import { cvTextSum } from './cv-sum.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 4179

const html = readFileSync(join(root, 'dist', 'cv.html'), 'utf8')
const sum = cvTextSum(html)

const server = await preview({ root, logLevel: 'error', preview: { port: PORT, strictPort: true } })
const debugPort = 9300 + Math.floor(Math.random() * 90)
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cv-pdf-'))}`, 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

try {
  let ws
  for (let i = 0; i < 50 && !ws; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()
      const page = list.find((t) => t.type === 'page')
      if (page) ws = new WebSocket(page.webSocketDebuggerUrl)
    } catch {
      // Chrome is still starting
    }
    if (!ws) await sleep(200)
  }
  if (!ws) throw new Error('Chrome did not start')
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  let id = 0
  const pending = new Map()
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m)
      pending.delete(m.id)
    }
  })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })

  await send('Page.enable')
  await send('Page.navigate', { url: `http://localhost:${PORT}/cv` })
  await sleep(1500)
  await send('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true })
  const pdf = await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, generateDocumentOutline: true })
  if (!pdf.result) throw new Error('printToPDF failed: ' + JSON.stringify(pdf.error))
  const bytes = Buffer.from(pdf.result.data, 'base64')
  writeFileSync(join(root, 'public', 'Jay-Patel-CV.pdf'), bytes)
  writeFileSync(join(root, 'dist', 'Jay-Patel-CV.pdf'), bytes)
  writeFileSync(join(root, 'scripts', 'cv-pdf.sum'), sum + '\n')
  console.log(`public/Jay-Patel-CV.pdf: ${(bytes.length / 1024).toFixed(0)} KB`)
} finally {
  chrome.kill()
  await server.close()
}
