// Usage: node nav.mjs <baseUrl> - navigation checks for the in-house router
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [, , base] = process.argv;
const PORT = 9700 + Math.floor(Math.random() * 200);
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cdp-'))}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let ws;
for (let i = 0; i < 80 && !ws; i++) { try { const p = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch {} await sleep(250); }
if (ws.readyState !== WebSocket.OPEN) await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map(); const errors = []; let docLoads = 0; let newTargets = 0;
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200));
  if (m.method === 'Page.frameNavigated' && !m.params.frame.parentId) docLoads++;
  if (m.method === 'Target.targetCreated' && m.params.targetInfo.type === 'page') newTargets++;
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EVAL ERROR ' + JSON.stringify(r.result.exceptionDetails).slice(0, 200); return r.result.result.value; };
await send('Page.enable'); await send('Runtime.enable'); await send('Target.setDiscoverTargets', { discover: true });
// NO_SPLASH: the splash has its own test (splash.mjs); mark it as seen so these checks see the page itself
await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { sessionStorage.setItem('splash', '1') } catch (e) {}` });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
const state = () => ev(`JSON.stringify({ path: location.pathname + location.hash, title: document.title, h1: document.querySelector('h1')?.textContent, y: Math.round(scrollY), focus: document.activeElement?.id || document.activeElement?.tagName, flash: !!document.querySelector('.flash') })`).then(JSON.parse);
const load = async (path) => { await send('Page.navigate', { url: base + path }); await sleep(2200); };
const click = async (sel, mods = 0) => {
  const r = JSON.parse(await ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.scrollIntoView({ block: 'center', behavior: 'instant' }); const b = el.getBoundingClientRect(); return JSON.stringify({ x: b.left + b.width / 2, y: b.top + b.height / 2 }); })()`));
  await sleep(300);
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1, modifiers: mods });
  await sleep(1300);
};
const results = [];
const check = (name, ok, detail) => { results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); };

// 1. Home -> case study by a link: no document load, new title, top of page, focus on main
await load('/'); docLoads = 0;
await click('a[href="/work/ai-interview"]');
let s = await state();
check('link to case study swaps page in place', s.path === '/work/ai-interview' && docLoads === 0 && s.title.startsWith('AI Interview'), `${s.path}, ${docLoads} reloads, "${s.title}"`);
check('new page starts at the top, focus on main', s.y === 0 && s.focus === 'main', `y=${s.y}, focus=${s.focus}`);

// 2. Next case study card
await click('a[href="/work/erp-faq-chatbot"]');
s = await state();
check('next-case card', s.path === '/work/erp-faq-chatbot' && s.h1.startsWith('ERP FAQ') && s.y === 0, `${s.path} h1="${s.h1}" y=${s.y}`);

// 3. Back and Forward
await send('Runtime.evaluate', { expression: 'history.back()' }); await sleep(1200);
s = await state();
check('Back returns to the previous case study', s.path === '/work/ai-interview' && s.h1 === 'AI Interview', `${s.path} h1="${s.h1}"`);
await send('Runtime.evaluate', { expression: 'history.back()' }); await sleep(1200);
s = await state();
check('Back again returns home', s.path === '/' && s.h1 === 'JayPatel', `${s.path} h1="${s.h1}"`);
await send('Runtime.evaluate', { expression: 'history.forward()' }); await sleep(1200);
s = await state();
check('Forward', s.path === '/work/ai-interview', s.path);

// 4. "All selected work" goes to /#work and scrolls there
await click('a[href="/#work"]');
s = await state();
const workTop = await ev(`Math.round(document.getElementById('work').getBoundingClientRect().top)`);
check('"All selected work" lands on the work section', s.path === '/#work' && workTop >= -5 && workTop < 120, `${s.path}, section top at ${workTop}px`);

// 5. Ctrl-click opens a new tab and leaves this page alone
await load('/'); docLoads = 0; newTargets = 0;
await click('a[href="/work/ai-interview"]', 2 /* Ctrl */);
s = await state();
check('Ctrl-click keeps this page', s.path === '/' && docLoads === 0, `${s.path}, new tabs: ${newTargets}`);

// 6. Source chip on the home answer: goes to the passage on its page and flashes it
await load('/'); await sleep(4200);
await click('button[aria-label^="Open source"]');
s = await state();
check('source chip opens the passage and flashes it', s.path.startsWith('/work/') && s.path.includes('#') && s.flash, `${s.path}, flash=${s.flash}`);

// 7. Odd addresses
for (const [p, want] of [['/work/constructor', 'Page not found'], ['/work/toString', 'Page not found'], ['/work/%E0%A4', 'Page not found'], ['/work/ai-interview/', 'AI Interview'], ['/nope/deeper', 'Page not found']]) {
  errors.length = 0; await load(p);
  s = await state();
  check(`address ${p}`, s.h1 === want && errors.length === 0, `h1="${s.h1}"${errors.length ? ', errors: ' + errors.join(' | ') : ''}`);
}

// 8. Hash links inside a page (contents list) still work and keep the page
await load('/work/ai-interview'); docLoads = 0;
await click('nav[aria-label="On this page"] a[href$="-links"]');
s = await state();
const secTop = await ev(`Math.round(document.getElementById('ai-interview-links').getBoundingClientRect().top)`);
check('contents link scrolls to its section', s.path === '/work/ai-interview#ai-interview-links' && Math.abs(secTop) < 80 && docLoads === 0, `section top ${secTop}px, reloads ${docLoads}`);

console.log(results.join('\n'));
console.log(errors.length ? 'Console errors:\n' + errors.join('\n') : 'No console errors in the last page.');
ws.close(); chrome.kill(); process.exit(0);
