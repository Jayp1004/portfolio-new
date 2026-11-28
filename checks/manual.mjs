// Usage: node manual.mjs <baseUrl>
// WCAG checks tools like axe leave to people: heading outline and landmarks, reflow at 320px (1.4.10),
// text-spacing override (1.4.12), and a keyboard walk through a case page with focus visibility (2.4.7, 2.4.11).
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [, , baseUrl] = process.argv;
const PORT = 9338;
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
// NO_SPLASH: the splash has its own test (splash.mjs); mark it as seen so these checks see the page itself
await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { sessionStorage.setItem('splash', '1') } catch (e) {} /* INSTANT_SCROLL: this tool scrolls to measure, so its scrolls must land at once (the site glides in-page links) */ document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'html{scroll-behavior:auto!important}'; document.head.appendChild(st) });` });
const open = async (path, w, h, mobile = false) => {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url: 'about:blank' }); await sleep(100);
  const loaded = waitLoad(); await send('Page.navigate', { url: baseUrl + path }); await loaded;
  await evalJs('document.fonts.ready.then(() => true)'); await sleep(1500);
};
const PAGES = ['/', '/work/ai-interview', '/work/erp-faq-chatbot', '/work/hrms-ai-reporting', '/cv', '/404'];

console.log('== Headings and landmarks');
for (const p of PAGES) {
  await open(p, 1440, 900);
  const r = await evalJs(`JSON.stringify({
    lang: document.documentElement.lang,
    h: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(e => !e.closest('[aria-hidden=true]')).map(e => e.tagName[1] + ' ' + e.textContent.trim().slice(0, 40)),
    lm: [...document.querySelectorAll('header,nav,main,aside,footer,section[aria-label],section[aria-labelledby],[role=region],[role=search]')].map(e => e.tagName.toLowerCase() + (e.getAttribute('aria-label') ? '(' + e.getAttribute('aria-label') + ')' : '')),
  })`);
  const { lang, h, lm } = JSON.parse(r);
  let prev = 0; const jumps = [];
  for (const x of h) { const lv = +x[0]; if (lv > prev + 1) jumps.push(x); prev = lv; }
  console.log(`\n${p}  lang=${lang}  h1 count=${h.filter((x) => x[0] === '1').length}  level jumps: ${jumps.length ? jumps.join(' | ') : 'none'}`);
  console.log('  ' + h.map((x) => '  '.repeat(+x[0] - 1) + 'h' + x).join('\n  '));
  console.log('  landmarks: ' + lm.join(', '));
}

console.log('\n== Reflow at 320px and text spacing (1.4.10, 1.4.12)');
const SPACING = `*{line-height:1.5!important;letter-spacing:0.12em!important;word-spacing:0.16em!important}p{margin-bottom:2em!important}`;
const CLIPPED = `JSON.stringify((() => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('[aria-hidden=true]')) continue;
    const cs = getComputedStyle(el);
    if (!/hidden|clip/.test(cs.overflowX + cs.overflowY) && cs.textOverflow !== 'ellipsis') continue;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !el.querySelector('a,span,b,strong')) continue;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) out.push(el.tagName.toLowerCase() + '.' + (el.className.baseVal ?? el.className).toString().replace(/_[a-z0-9]{5}_\\d+/g, '').slice(0, 30) + ' "' + el.textContent.trim().slice(0, 40) + '"');
  }
  return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, clipped: [...new Set(out)].slice(0, 12) };
})())`;
for (const p of PAGES) {
  for (const [w, h, spacing] of [[320, 640, false], [320, 640, true], [1440, 900, true]]) {
    await open(p, w, h, w < 500);
    if (spacing) await evalJs(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(SPACING)}; document.head.append(s); return new Promise(r => setTimeout(() => r(true), 600)); })()`);
    const r = JSON.parse(await evalJs(CLIPPED));
    console.log(`${p.padEnd(24)} ${w}px${spacing ? ' +spacing' : '         '}  scrollWidth=${r.sw} (viewport ${r.cw})${r.sw > r.cw ? '  <-- HORIZONTAL SCROLL' : ''}  clipped text: ${r.clipped.length ? '\n      ' + r.clipped.join('\n      ') : 'none'}`);
  }
}

console.log('\n== Keyboard walk, case page at 1440 and 390 (focus visible and not hidden)');
for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) {
  await open('/work/ai-interview', w, h, mobile);
  console.log(`-- ${w}px`);
  const seen = [];
  for (let k = 0; k < 40; k++) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await sleep(260);
    const f = JSON.parse(await evalJs(`JSON.stringify((() => {
      const a = document.activeElement; if (!a || a === document.body) return null;
      const r = a.getBoundingClientRect(), cs = getComputedStyle(a);
      const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
      const top = document.elementFromPoint(cx, cy);
      return { tag: a.tagName.toLowerCase(), text: (a.getAttribute('aria-label') || a.textContent).trim().replace(/\\s+/g, ' ').slice(0, 44),
        ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 ? cs.outlineWidth + ' ' + cs.outlineColor : (cs.boxShadow !== 'none' ? 'shadow' : 'NONE'),
        inView: r.bottom > 0 && r.top < innerHeight, covered: !!top && !(a === top || a.contains(top) || top.contains(a)) ? (top.className?.toString?.() || top.tagName).slice(0, 30) : '',
        size: Math.round(r.width) + 'x' + Math.round(r.height) };
    })())`));
    if (!f) { seen.push('(body)'); continue; }
    const key = f.tag + f.text;
    if (seen.includes(key)) break;
    seen.push(key);
    console.log(`  ${String(k + 1).padStart(2)} ${f.tag} "${f.text}" ring=${f.ring} ${f.size}${f.inView ? '' : '  <-- NOT IN VIEW'}${f.covered ? '  <-- COVERED BY ' + f.covered : ''}`);
  }
}
ws.close(); chrome.kill(); process.exit(0);
