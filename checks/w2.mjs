// Usage: node w2.mjs <baseUrl> <outDir>
// Wave 2 checks: page transitions (which titles morph), word headings, reading progress, hover effects,
// drawer parallax, reduced motion. The splash is marked as seen first.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [, , baseUrl, outDir] = process.argv;
mkdirSync(outDir, { recursive: true });
const PORT = 9400 + Math.floor(Math.random() * 300);
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cdp-'))}`,
  '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(200); } }

async function openTab(reduce = false) {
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
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) return 'EVAL ERROR: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    return r.result?.result?.value;
  };
  const shoot = async (file) => { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(outDir, file), Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  if (reduce) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    try { sessionStorage.setItem('splash', '1') } catch (e) {} /* INSTANT_SCROLL: this tool scrolls to measure, so its scrolls must land at once (the site glides in-page links) */ document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'html{scroll-behavior:auto!important}'; document.head.appendChild(st) });
    window.__vt = [];
    if (document.startViewTransition) {
      const orig = document.startViewTransition.bind(document);
      document.startViewTransition = (cb) => {
        const rec = { at: Math.round(performance.now()), from: location.pathname, before: [...document.querySelectorAll('[data-vt-title]')].filter((e) => e.style.viewTransitionName).map((e) => e.dataset.vtTitle + ':' + e.tagName + '.' + e.parentElement.className.toString().slice(0, 14)) };
        window.__vt.push(rec);
        const vt = orig(() => { const r = cb(); rec.after = [...document.querySelectorAll('[data-vt-title]')].filter((e) => e.style.viewTransitionName).map((e) => e.dataset.vtTitle + ':' + e.parentElement.tagName); rec.to = location.pathname; rec.scrollY = Math.round(scrollY); return r; });
        vt.finished.then(() => { rec.done = Math.round(performance.now()) - rec.at; rec.leftover = document.querySelectorAll('[style*="view-transition-name"]').length; }, (e) => { rec.err = String(e); });
        return vt;
      };
    }` });
  const navigate = async (url) => {
    const loaded = new Promise((r) => { const l = (m) => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(l), 1); r(); } }; listeners.push(l); });
    await send('Page.navigate', { url });
    return loaded;
  };
  const mouse = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
  const click = async (x, y) => { await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); };
  const center = async (sel) => JSON.parse(await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return 'null'; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); })()`));
  return { send, ev, shoot, navigate, mouse, click, center, errors, close: () => ws.close() };
}

const R = {};
// 1. Home -> case via the work title, mid-transition shot, then next card, Back, "All selected work"
{
  const t = await openTab();
  await t.navigate(baseUrl + '/');
  await sleep(4500);
  await t.center('#work h3 a');
  await sleep(900);
  const c2 = JSON.parse(await t.ev(`JSON.stringify((() => { const r = document.querySelector('#work h3 a').getBoundingClientRect(); return { x: r.left + 30, y: r.top + r.height / 2 }; })())`));
  await t.click(c2.x, c2.y);
  await sleep(180); await t.shoot('vt-home-to-case-180ms.png');
  await sleep(220); await t.shoot('vt-home-to-case-400ms.png');
  await sleep(900); await t.shoot('vt-case-landed.png');
  R.homeToCase = JSON.parse(await t.ev(`JSON.stringify({ named: [...document.querySelectorAll('[style*="view-transition-name"]')].length, path: location.pathname, vt: window.__vt.slice(-1)[0], h1: document.querySelector('h1').textContent, focus: document.activeElement.id })`));
  // Next card
  await t.center('a[class*="next"]');
  await sleep(600);
  const n2 = JSON.parse(await t.ev(`JSON.stringify((() => { const r = document.querySelector('a[class*="next"] .vt').getBoundingClientRect(); return { x: r.left + 20, y: r.top + r.height / 2 }; })())`));
  await t.click(n2.x, n2.y);
  await sleep(250); await t.shoot('vt-next-250ms.png');
  await sleep(1200);
  R.nextCard = JSON.parse(await t.ev(`JSON.stringify({ path: location.pathname, vt: window.__vt.slice(-1)[0], y: scrollY })`));
  // Back (popstate)
  await t.send('Runtime.evaluate', { expression: 'history.back()' });
  await sleep(1300);
  R.back = JSON.parse(await t.ev(`JSON.stringify({ path: location.pathname, vt: window.__vt.slice(-1)[0] })`));
  // "All selected work" -> /#work: case title shrinks into the home work title
  await t.ev(`scrollTo(0, 0)`); await sleep(300);
  const b = await t.center('a[href="/#work"]');
  await t.click(b.x, b.y);
  await sleep(250); await t.shoot('vt-back-to-work-250ms.png');
  await sleep(1200); await t.shoot('vt-back-to-work-landed.png');
  R.toWork = JSON.parse(await t.ev(`JSON.stringify({ named: [...document.querySelectorAll('[style*="view-transition-name"]')].length, path: location.pathname + location.hash, vt: window.__vt.slice(-1)[0], workTop: Math.round(document.getElementById('work').getBoundingClientRect().top) })`));
  R.navErrors = t.errors.slice();
  t.close();
}

// 2. Word headings, hover effects, drawer parallax on home
{
  const t = await openTab();
  await t.navigate(baseUrl + '/');
  await sleep(4500);
  // Drawer parallax: pointer at the left, then the right of the drawer
  const d = JSON.parse(await t.ev(`JSON.stringify((() => { const r = document.querySelector('[class*="stageWrap"]').getBoundingClientRect(); return { l: r.left + r.width * 0.1, r: r.left + r.width * 0.9, y: r.top + r.height * 0.5 }; })())`));
  const cardX = `JSON.stringify([...document.querySelectorAll('[class*="stage"] [class*="card"]')].filter((c) => c.closest('[class*="slot"]')).map((c) => Math.round(new DOMMatrix(getComputedStyle(c).transform).m41 * 10) / 10))`;
  await t.mouse('mouseMoved', d.l, d.y); await sleep(900);
  const left = JSON.parse(await t.ev(cardX));
  await t.mouse('mouseMoved', d.r, d.y); await sleep(900);
  const right = JSON.parse(await t.ev(cardX));
  await t.shoot('drawer-pointer-right.png');
  R.parallax = { left, right, depthVars: JSON.parse(await t.ev(`JSON.stringify([...document.querySelectorAll('[class*="slot"]')].map((s) => s.style.getPropertyValue('--depth')))`)) };
  await t.mouse('mouseMoved', 5, 5);
  // Word headings: before and after scrolling to them
  R.wordsBefore = JSON.parse(await t.ev(`JSON.stringify([...document.querySelectorAll('.words')].map((h) => h.textContent + (h.hasAttribute('data-shown') ? ' [shown]' : '')))`));
  await t.ev(`document.getElementById('work').scrollIntoView()`); await sleep(120);
  await t.shoot('words-work-120ms.png');
  await sleep(1300);
  R.wordsWork = JSON.parse(await t.ev(`JSON.stringify((() => { const h = document.getElementById('work-h'); return { shown: h.hasAttribute('data-shown'), text: h.textContent, name: h.innerText, transforms: [...h.querySelectorAll('.w > span')].map((s) => getComputedStyle(s).transform) }; })())`));
  // Magnetic button
  await t.center('#work a[data-magnetic]'); await sleep(500);
  const bb = JSON.parse(await t.ev(`JSON.stringify((() => { const r = document.querySelector('#work a[data-magnetic]').getBoundingClientRect(); return { x: r.right - 6, y: r.bottom - 4 }; })())`));
  await t.mouse('mouseMoved', bb.x, bb.y); await sleep(600);
  R.magnet = await t.ev(`document.querySelector('#work a[data-magnetic]').style.translate`);
  await t.shoot('magnet.png');
  // Card tilt + tab pop
  await t.center('#more article[data-tilt]'); await sleep(900);
  const cr = JSON.parse(await t.ev(`JSON.stringify((() => { const r = document.querySelector('#more article[data-tilt]').getBoundingClientRect(); return { x: r.left + r.width * 0.85, y: r.top + r.height * 0.2 }; })())`));
  await t.mouse('mouseMoved', cr.x, cr.y); await sleep(700);
  R.tilt = JSON.parse(await t.ev(`JSON.stringify((() => { const a = document.querySelector('#more article[data-tilt]'); return { rx: a.style.getPropertyValue('--rx'), ry: a.style.getPropertyValue('--ry'), transform: getComputedStyle(a).transform.slice(0, 60), tab: getComputedStyle(a.querySelector('span')).transform }; })())`));
  await t.shoot('tilt.png');
  // Drawn underline on a side-column link
  const ln = await t.center('aside a[href*="github"] .draw'); await sleep(300);
  await t.mouse('mouseMoved', ln.x, ln.y); await sleep(600);
  R.draw = JSON.parse(await t.ev(`JSON.stringify((() => { const s = document.querySelector('aside a[href*="github"] .draw'); return { bg: getComputedStyle(s).backgroundSize, deco: getComputedStyle(s.parentElement).textDecorationColor }; })())`));
  R.homeErrors = t.errors.slice();
  t.close();
}

// 3. Reading progress on a case page
{
  const t = await openTab();
  await t.navigate(baseUrl + '/work/ai-interview');
  await sleep(1500);
  const p = `JSON.stringify((() => { const e = document.querySelector('[class*="progress"]'); return { w: Math.round(e.getBoundingClientRect().width), vw: innerWidth, y: Math.round(scrollY) }; })())`;
  const top = JSON.parse(await t.ev(p));
  await t.ev(`scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2)`); await sleep(400);
  const half = JSON.parse(await t.ev(p));
  await t.shoot('progress-half.png');
  await t.ev(`scrollTo(0, document.documentElement.scrollHeight)`); await sleep(400);
  const end = JSON.parse(await t.ev(p));
  R.progress = { top, half, end, cssDriven: await t.ev(`CSS.supports('animation-timeline: scroll()')`) };
  R.caseErrors = t.errors.slice();
  t.close();
}

// 4. Reduced motion: no transition, no tilt, no magnet, headings shown at once, progress still tracks
{
  const t = await openTab(true);
  await t.navigate(baseUrl + '/');
  await sleep(1500);
  await t.ev(`document.getElementById('more').scrollIntoView()`); await sleep(400);
  const cr = JSON.parse(await t.ev(`JSON.stringify((() => { const r = document.querySelector('#more article[data-tilt]').getBoundingClientRect(); return { x: r.left + r.width * 0.85, y: r.top + r.height * 0.3 }; })())`));
  await t.mouse('mouseMoved', cr.x, cr.y); await sleep(400);
  const tilt = await t.ev(`document.querySelector('#more article[data-tilt]').style.getPropertyValue('--ry')`);
  const words = await t.ev(`JSON.stringify([...document.querySelectorAll('#more-h .w > span')].map((s) => getComputedStyle(s).transform))`);
  await t.ev(`document.getElementById('work').scrollIntoView()`); await sleep(400);
  const a = await t.center('#work h3 a'); await sleep(200);
  await t.click(a.x - 40, a.y);
  await sleep(800);
  const vt = await t.ev(`JSON.stringify({ path: location.pathname, vts: window.__vt.length })`);
  await t.ev(`scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2)`); await sleep(300);
  const prog = await t.ev(`Math.round(document.querySelector('[class*="progress"]').getBoundingClientRect().width)`);
  R.reduced = { tilt, words: JSON.parse(words), vt: JSON.parse(vt), progressAtHalf: prog, errors: t.errors.slice() };
  t.close();
}

writeFileSync(join(outDir, 'results.json'), JSON.stringify(R, null, 2));
console.log(JSON.stringify(R, null, 1));
chrome.kill();
process.exit(0);
