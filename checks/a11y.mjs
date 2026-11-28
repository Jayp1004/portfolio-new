// Usage: node a11y.mjs <baseUrl> [outJson]
// Runs axe-core (WCAG 2.0/2.1/2.2 A+AA and best practices) on every page at desktop and phone width,
// after scrolling through so in-view reveals have finished, plus the home page with an answer showing.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const [, , baseUrl, outJson] = process.argv;
const PORT = 9336;
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cdp-'))}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 60 && !ws; i++) {
  try {
    const page = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page');
    if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch {}
  await sleep(200);
}
if (ws.readyState !== WebSocket.OPEN) await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map(); const listeners = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  listeners.forEach((l) => l(m));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
const waitLoad = () => new Promise((r) => { const l = (m) => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(l), 1); r(); } }; listeners.push(l); });
await send('Page.enable'); await send('Runtime.enable');
if (process.env.SCHEME) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: process.env.SCHEME }] });
// NO_SPLASH: the splash has its own test (splash.mjs); mark it as seen so these checks see the page itself
await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { sessionStorage.setItem('splash', '1') } catch (e) {} /* INSTANT_SCROLL: this tool scrolls to measure, so its scrolls must land at once (the site glides in-page links) */ document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'html{scroll-behavior:auto!important}'; document.head.appendChild(st) });` });

const runs = [];
for (const path of ['/', '/work/ai-interview', '/work/erp-faq-chatbot', '/work/hrms-ai-reporting', '/cv', '/404']) {
  for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) runs.push({ path, w, h, mobile });
}
runs.push({ path: '/', w: 1440, h: 900, ask: 'What does the FAQ bot search?', name: 'home+answer' });
runs.push({ path: '/', w: 390, h: 844, mobile: true, ask: 'Where did Jay study?', name: 'home+answer 390' });

const all = [];
for (const r of runs) {
  await send('Emulation.setDeviceMetricsOverride', { width: r.w, height: r.h, deviceScaleFactor: 1, mobile: !!r.mobile });
  await send('Page.navigate', { url: 'about:blank' }); await sleep(100);
  const loaded = waitLoad();
  await send('Page.navigate', { url: baseUrl + r.path });
  await loaded;
  await evalJs('document.fonts.ready.then(() => true)');
  await sleep(5500); // typing demo finishes
  if (r.ask) {
    await evalJs(`(async () => {
      const i = document.querySelector('#ask-input');
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(i, ${JSON.stringify(r.ask)}); i.dispatchEvent(new Event('input', { bubbles: true }));
      i.form.requestSubmit(); await new Promise(r => setTimeout(r, 1600)); return true; })()`);
  } else {
    const H = await evalJs('document.documentElement.scrollHeight');
    for (let y = 0; y < H; y += r.h - 100) { await evalJs(`window.scrollTo(0, ${y})`); await sleep(350); }
    await sleep(900);
    await evalJs('window.scrollTo(0, 0)'); await sleep(500);
  }
  await evalJs(AXE + ';true');
  const res = await evalJs(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'] }, resultTypes: ['violations','incomplete'] })
    .then(x => JSON.stringify({ v: x.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map(n => ({ t: n.target.join(' '), s: n.failureSummary.split('\\n').slice(0, 3).join(' / '), html: n.html.slice(0, 160) })) })),
      i: x.incomplete.map(v => ({ id: v.id, help: v.help, nodes: v.nodes.map(n => ({ t: n.target.join(' '), s: (n.any[0]?.message || '').slice(0, 160) })) })) }))`);
  const parsed = JSON.parse(res);
  const label = r.name || `${r.path} @${r.w}`;
  all.push({ label, ...parsed });
  console.log(`\n== ${label}: ${parsed.v.length} violation types, ${parsed.i.length} needs-review types`);
  for (const v of parsed.v) {
    console.log(`  [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length})`);
    for (const n of v.nodes.slice(0, 6)) console.log(`      ${n.t}  ::  ${n.s}`);
  }
  for (const v of parsed.i) console.log(`  (review) ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.t} :: ${v.nodes[0]?.s}`);
}
if (outJson) writeFileSync(outJson, JSON.stringify(all, null, 2));
ws.close(); chrome.kill(); process.exit(0);
