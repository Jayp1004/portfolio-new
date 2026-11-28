// Checks for the new parts: HRMS case + demo tour + CV links/PDF + next-case chain. node newparts.mjs <base>
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const base = process.argv[2];
const PORT = 9400 + Math.floor(Math.random() * 300);
const c = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cdp-'))}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 50; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find((t) => t.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map(); const errs = []; let loads = 0;
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description?.slice(0, 160));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push(m.params.args.map((a) => a.value || a.description).join(' ').slice(0, 160));
  if (m.method === 'Page.loadEventFired') loads++;
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result.result.value;
await send('Page.enable'); await send('Runtime.enable');
// The theme tests expect the system to be light, so pin it (this machine may be set to dark)
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { sessionStorage.setItem('splash', '1') } catch (e) {} document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'html{scroll-behavior:auto!important}'; document.head.appendChild(st) });` });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
const res = [];
const check = (n, ok, d) => res.push(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? '  (' + d + ')' : ''}`);
const pressed = `[...document.querySelectorAll('[role=group] button')].find(b => b.getAttribute('aria-pressed') === 'true')?.textContent`;

await send('Page.navigate', { url: base + '/work/hrms-ai-reporting' }); await sleep(2500);
await ev(`document.querySelector('figure').scrollIntoView({ block: 'center', behavior: 'instant' })`);
await sleep(300);
const v0 = await ev(pressed);
await sleep(2900);
const v1 = await ev(pressed);
check('demo tours the views while on screen', v0 === 'Table' && v1 === 'Chart', `${v0} -> ${v1}`);
await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Source').click()`);
await sleep(3000);
const on = await ev(pressed);
const resume = await ev(`[...document.querySelectorAll('button')].some(b => b.textContent.includes('Show each view'))`);
check('choosing a view stops the tour', on === 'Source' && resume, `${on}, resume button ${resume}`);
const nextHref = await ev(`document.querySelector('a[class*=next]')?.getAttribute('href')`);
check('HRMS next card goes to AI Interview', nextHref === '/work/ai-interview', nextHref);
await send('Page.navigate', { url: base + '/work/erp-faq-chatbot' }); await sleep(2200);
const faqNext = await ev(`document.querySelector('a[class*=next]')?.getAttribute('href')`);
check('FAQ next card goes to HRMS', faqNext === '/work/hrms-ai-reporting', faqNext);

await send('Page.navigate', { url: base + '/' }); await sleep(2500);
const pendingAtLoad = await ev(`document.querySelectorAll('#work [data-pending]').length`);
check('home demos wait until they come near the screen', pendingAtLoad >= 2, `${pendingAtLoad} of 3 still waiting after load`);
await ev(`document.querySelectorAll('#work figure')[2].scrollIntoView({ block: 'center', behavior: 'instant' })`); await sleep(900);
const h = JSON.parse(await ev(`JSON.stringify({ items: document.querySelectorAll('#work article').length, meta: document.body.innerText.match(/\\d+ case studies/)?.[0], cvLinks: document.querySelectorAll('a[href="/cv"]').length, demoTabs: document.querySelectorAll('#work [role=group] button').length, bubbles: document.querySelectorAll('#work [class*=bubble]').length })`));
check('home lists 3 case studies with the HRMS demo', h.items === 3 && h.meta === '3 case studies' && h.demoTabs === 4 && h.bubbles >= 4, JSON.stringify(h));
await ev(`scrollTo({ top: 0, behavior: 'instant' })`); await sleep(300);
check('home links to the CV twice (side, contact)', h.cvLinks === 2, String(h.cvLinks));
const answer = await ev(`(async () => {
  const i = document.getElementById('ask-input');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'does the AI see the database rows');
  i.dispatchEvent(new Event('input', { bubbles: true }));
  i.form.requestSubmit();
  await new Promise((r) => setTimeout(r, 1800));
  return document.querySelector('[aria-live]') ? [...document.querySelectorAll('button, a')].map((x) => x.textContent).filter((t) => /HRMS|never sees/i.test(t)).slice(0, 4).join(' | ') : '';
})()`);
check('drawer search finds the HRMS passages', /HRMS|never sees/i.test(answer), answer);
loads = 0;
await ev(`document.querySelector('a[href="/cv"]').click()`); await sleep(1800);
const cj = JSON.parse(await ev(`JSON.stringify({ path: location.pathname, h1: document.querySelector('h1')?.textContent, title: document.title, pdf: document.querySelector('a[download]')?.getAttribute('href'), entries: document.querySelectorAll('article h3').length, focus: document.activeElement?.id })`));
check('CV link swaps the page in place', cj.path === '/cv' && cj.h1 === 'Jay Patel' && cj.title === 'CV | Jay Patel' && loads === 0, JSON.stringify(cj) + ` loads=${loads}`);
const pdf = await ev(`fetch('/Jay-Patel-CV.pdf').then(async (r) => r.status + ' ' + r.headers.get('content-type') + ' ' + (await r.arrayBuffer()).byteLength)`);
check('PDF is served', /^200 application\/pdf \d{5,}/.test(pdf), pdf);
await send('Page.navigate', { url: base + '/cv' }); await sleep(2500);
const d = JSON.parse(await ev(`JSON.stringify({ splashEl: !!document.getElementById('splash'), attr: document.documentElement.getAttribute('data-splash'), canonical: document.querySelector('link[rel=canonical]')?.href })`));
check('CV opened directly has no splash', !d.splashEl && !d.attr, JSON.stringify(d));
// Theme switch: dark is kept for the next visit and applied before the page draws
await send('Page.navigate', { url: base + '/' }); await sleep(2200);
const before = await ev(`document.documentElement.getAttribute('data-theme')`);
await ev(`document.querySelector('[data-theme-toggle]').click()`); await sleep(200);
const t1 = JSON.parse(await ev(`JSON.stringify({ attr: document.documentElement.getAttribute('data-theme'), saved: localStorage.getItem('theme'), pressed: document.querySelector('[data-theme-toggle]').getAttribute('aria-pressed'), bg: getComputedStyle(document.body).backgroundColor })`));
check('theme switch turns on the dark theme', before === null && t1.attr === 'dark' && t1.saved === 'dark' && t1.pressed === 'true' && t1.bg === 'rgb(25, 24, 21)', JSON.stringify(t1));
await send('Page.navigate', { url: base + '/work/ai-interview' }); await sleep(2200);
const t2 = JSON.parse(await ev(`JSON.stringify({ attr: document.documentElement.getAttribute('data-theme'), pressed: document.querySelector('[data-theme-toggle]').getAttribute('aria-pressed') })`));
check('the dark theme is kept on the next page load', t2.attr === 'dark' && t2.pressed === 'true', JSON.stringify(t2));
await ev(`document.querySelector('[data-theme-toggle]').click()`); await sleep(200);
check('the switch turns it back to light', (await ev(`document.documentElement.getAttribute('data-theme') + ' ' + localStorage.getItem('theme')`)) === 'light light');
await ev(`localStorage.removeItem('theme')`);

// Phone contents: a sticky button on case pages below 1000px, hidden on desktop
const deskToc = await ev(`getComputedStyle(document.querySelector('[data-phone-toc]')).display`);
check('desktop has no phone contents button', deskToc === 'none', deskToc);
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Page.navigate', { url: base + '/work/hrms-ai-reporting' }); await sleep(2500);
await ev(`document.querySelector('[data-phone-toc] summary').click()`); await sleep(300);
const opened = await ev(`document.querySelector('[data-phone-toc]').open && document.querySelectorAll('[data-phone-toc] a').length`);
await ev(`[...document.querySelectorAll('[data-phone-toc] a')].find(a => a.textContent.includes('How a question')).click()`); await sleep(700);
const after = JSON.parse(await ev(`JSON.stringify({ open: document.querySelector('[data-phone-toc]').open, top: Math.round(document.getElementById('hrms-ai-reporting-answered').getBoundingClientRect().top), btn: Math.round(document.querySelector('[data-phone-toc] summary').getBoundingClientRect().bottom) })`));
check('phone contents opens, jumps and closes', opened === 8 && !after.open && after.top >= after.btn && after.top < after.btn + 60, `${opened} entries, ${JSON.stringify(after)}`);
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

const sm = await (await fetch(base + '/sitemap.xml')).text();
check('sitemap lists HRMS and CV', sm.includes('/work/hrms-ai-reporting') && sm.includes('/cv<'), (sm.match(/<loc>/g) || []).length + ' urls');
console.log(res.join('\n'));
console.log(errs.length ? 'ERRORS ' + JSON.stringify(errs) : 'No console errors.');
c.kill(); process.exit(0);
