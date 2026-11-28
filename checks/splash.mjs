// Usage: node splash.mjs <baseUrl> <outDir>
// Checks the splash in a fresh headless Chrome: filmstrip, landing precision, skip, once per session,
// reduced motion, hash links, case page, 404, console/CSP errors, hydration and LCP.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [, , baseUrl, outDir] = process.argv;
mkdirSync(outDir, { recursive: true });
const PORT = 9400 + Math.floor(Math.random() * 300);
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cdp-'))}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (let i = 0; i < 60; i++) {
  try { await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch {}
  await sleep(200);
}

// One CDP connection per tab
async function openTab() {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pending = new Map(); const listeners = []; const errors = [];
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) errors.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && (m.params.entry.level === 'error' || m.params.entry.level === 'warning')) errors.push('log: ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
    listeners.forEach((l) => l(m));
  });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; if (process.env.DBG) console.error("->", method); pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) return 'EVAL ERROR: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    return r.result?.result?.value;
  };
  const shoot = async (file) => {
    const s = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(outDir, file), Buffer.from(s.result.data, 'base64'));
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__lcp = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lcp.push({ t: Math.round(e.startTime), el: e.element ? (e.element.tagName + '.' + (e.element.className || '').toString().slice(0, 30) + ' ' + (e.element.textContent || '').slice(0, 30)) : '?', size: e.size }))).observe({ type: 'largest-contentful-paint', buffered: true });
    document.addEventListener('readystatechange', () => { if (document.readyState === 'interactive') { const h = document.querySelector('#root h1, #root a[data-splash-target]'); if (h) h.__ssr = 1; } });
    // Landing precision: when the flight ends, compare the flying first letter with the page's first letter
    const orig = Element.prototype.animate;
    Element.prototype.animate = function (...a) {
      const anim = orig.apply(this, a);
      if (this.classList && this.classList.contains('sp-name')) {
        window.__flightStart = Math.round(performance.now());
        anim.finished.then(() => {
          const t = document.querySelector('[data-splash-target]');
          const r = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
          // Glyph boxes: the first and last letter of each name. Page letters are spans on home, plain text on case pages.
          const fl = this.querySelectorAll('i');
          const letters = [...t.querySelectorAll('[style*="--d"]')];
          const flr = (el) => { const rg = document.createRange(); rg.selectNodeContents(el.firstChild); const b = rg.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
          const glyph = (n, first) => { if (letters.length) return flr(first ? letters[0] : letters[letters.length - 1]); const tw = document.createTreeWalker(t, NodeFilter.SHOW_TEXT); const nodes = []; while (tw.nextNode()) if (tw.currentNode.textContent.trim() && !tw.currentNode.parentElement.closest('.sr-only')) nodes.push(tw.currentNode); const node = first ? nodes[0] : nodes[nodes.length - 1]; const rg = document.createRange(); const i = first ? 0 : node.textContent.length - 1; rg.setStart(node, i); rg.setEnd(node, i + 1); const b = rg.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
          const d = (p, q) => ({ dx: +(p.x - q.x).toFixed(2), dy: +(p.y - q.y).toFixed(2), dw: +(p.w - q.w).toFixed(2), dh: +(p.h - q.h).toFixed(2) });
          window.__land = { at: Math.round(performance.now()), firstJ: d(flr(fl[0]), glyph(t, true)), lastL: d(flr(fl[7]), glyph(t, false)) };
        });
      }
      return anim;
    };` });
  const navigate = async (url) => {
    const loaded = new Promise((r) => { const l = (m) => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(l), 1); r(); } }; listeners.push(l); });
    await send('Page.navigate', { url });
    return loaded;
  };
  return { send, ev, shoot, navigate, errors, close: () => ws.close() };
}

const STATE = `JSON.stringify({
  splashAttr: document.documentElement.getAttribute('data-splash'),
  splashEl: !!document.getElementById('splash'),
  landed: !!document.querySelector('[data-landed]'),
  hydrated: !!(document.querySelector('#root h1, #root a[data-splash-target]') || {}).__ssr,
  targetVis: (() => { const t = document.querySelector('[data-splash-target]'); return t ? getComputedStyle(t).visibility : 'none'; })(),
  q: document.querySelector('#ask-input')?.value ?? null,
  lcp: window.__lcp.slice(-1)[0],
  land: window.__land, flightStart: window.__flightStart,
  ss: sessionStorage.getItem('splash'),
})`;
const results = {};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const want = (k) => !ONLY || ONLY.includes(k);

// 1. First visit, desktop: filmstrip
if (want('desktopFirst')) {
  const t = await openTab();
  await t.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const t0 = Date.now();
  t.navigate(baseUrl + '/');
  const marks = [150, 400, 650, 900, 1150, 1350, 1550, 1800, 2200, 3200];
  for (const m of marks) { await sleep(Math.max(0, m - (Date.now() - t0))); await t.shoot(`d-${String(m).padStart(4, '0')}.png`); }
  await sleep(4500);
  await t.shoot('d-after-demo.png');
  results.desktopFirst = { state: JSON.parse(await t.ev(STATE)), errors: t.errors.slice() };
  // 2. Same session, reload: no splash
  t.errors.length = 0;
  await t.navigate(baseUrl + '/');
  await sleep(120);
  results.desktopSecond = { splashAttrEarly: await t.ev(`document.documentElement.getAttribute('data-splash')`), splashEl: await t.ev(`!!document.getElementById('splash')`) };
  await t.shoot('d-second-visit-120ms.png');
  t.close();
}

// Each further case gets a fresh session (sessionStorage is per tab)
async function fresh(width, height, mobile, url, opts = {}) {
  const t = await openTab();
  await t.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
  if (opts.blockJs) { await t.send('Network.enable'); await t.send('Network.setBlockedURLs', { urls: ['*/assets/index-*.js'] }); }
  if (opts.reduce) await t.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const t0 = Date.now();
  t.navigate(url);
  if (opts.film) for (const m of opts.film) { await sleep(Math.max(0, m - (Date.now() - t0))); await t.shoot(`${opts.film.tag}-${String(m).padStart(4, '0')}.png`); }
  if (opts.clickAt) {
    await sleep(Math.max(0, opts.clickAt - (Date.now() - t0)));
    await t.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 1200, y: 600, button: 'left', clickCount: 1 });
    await t.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 1200, y: 600, button: 'left', clickCount: 1 });
    const c = Date.now();
    let goneAt = null;
    for (let i = 0; i < 40; i++) { if (!(await t.ev(`!!document.getElementById('splash')`))) { goneAt = Date.now() - c; break; } await sleep(25); }
    await t.shoot(`${opts.tag}-after-skip.png`);
    await sleep(2500);
    const q = await t.ev(`document.querySelector('#ask-input')?.value`);
    const res = { goneMsAfterClick: goneAt, demoAfterSkip: q, state: JSON.parse(await t.ev(STATE)), errors: t.errors.slice() };
    t.close();
    return res;
  }
  await sleep(opts.wait ?? 3500);
  if (opts.tag) await t.shoot(`${opts.tag}.png`);
  const res = { state: JSON.parse(await t.ev(STATE)), errors: t.errors.slice() };
  t.close();
  return res;
}

const phoneFilm = [150, 500, 900, 1200, 1450, 1700, 2400]; phoneFilm.tag = 'p';
if (want('phoneFirst')) results.phoneFirst = await fresh(390, 844, true, baseUrl + '/', { film: phoneFilm, wait: 2500, tag: 'p-final' });
if (want('skip')) results.skip = await fresh(1440, 900, false, baseUrl + '/', { clickAt: 450, tag: 'skip' });
if (want('reduced')) results.reduced = await fresh(1440, 900, false, baseUrl + '/', { reduce: true, wait: 400, tag: 'reduced-400ms' });
if (want('hash')) results.hash = await fresh(1440, 900, false, baseUrl + '/#work', { wait: 1500, tag: 'hash' });
const caseFilm = [300, 900, 1250, 1500, 2400]; caseFilm.tag = 'c';
if (want('casePage')) results.casePage = await fresh(1440, 900, false, baseUrl + '/work/ai-interview', { film: caseFilm, wait: 1500, tag: 'c-final' });
if (want('casePhone')) results.casePhone = await fresh(390, 844, true, baseUrl + '/work/erp-faq-chatbot', { wait: 3000, tag: 'c-phone-final' });
if (want('notFound')) results.notFound = await fresh(1440, 900, false, baseUrl + '/work/nothing-here', { wait: 300, tag: 'nf-300ms' });

// The app script never arrives: the splash must leave on its CSS timer and the page must show
if (want('noModule')) {
  const t = await openTab();
  await t.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await t.send('Network.enable'); await t.send('Network.setBlockedURLs', { urls: ['*/assets/index-*.js'] });
  const t0 = Date.now();
  t.navigate(baseUrl + '/');
  await sleep(1500 - (Date.now() - t0)); await t.shoot('nomod-1500.png');
  const at1500 = await t.ev('JSON.stringify({ attr: document.documentElement.getAttribute("data-splash"), op: getComputedStyle(document.getElementById("splash")).opacity })');
  await sleep(4200 - (Date.now() - t0)); await t.shoot('nomod-4200.png');
  const at4200 = await t.ev('JSON.stringify({ attr: document.documentElement.getAttribute("data-splash"), vis: getComputedStyle(document.getElementById("splash")).visibility, introOp: getComputedStyle(document.querySelector("#root p")).opacity, h1Vis: getComputedStyle(document.querySelector("#root h1")).visibility })');
  results.noModule = { at1500: JSON.parse(at1500), at4200: JSON.parse(at4200), errors: t.errors.filter((e) => !/ERR_BLOCKED_BY_CLIENT|blocked/i.test(e)) };
  t.close();
}
writeFileSync(join(outDir, 'results.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 1));
chrome.kill();
process.exit(0);
