// Usage: node contrast.mjs <baseUrl> [paths]
// Pixel-based text contrast (WCAG 1.4.3). For each viewport segment: list visible text, screenshot the page
// with all text made transparent, then compare each text colour with the real pixels behind it.
// Reports the 5th-percentile ratio per text run (robust to a stray border pixel) and the minimum.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [, , baseUrl, pathsArg] = process.argv;
const PORT = 9400 + Math.floor(Math.random() * 300);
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

const COLLECT = `(() => {
  window.__seen ||= new WeakSet(); window.__items = []; window.__nodes = [];
  const H = innerHeight, W = innerWidth, out = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode()); ) {
    if (!n.data.trim() || window.__seen.has(n)) continue;
    const el = n.parentElement; if (!el || el.closest('script,style,noscript,.sr-only')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility !== 'visible') continue;
    // Not drawn at all, such as the inside of a closed <details>
    if (el.checkVisibility && !el.checkVisibility()) continue;
    let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    if (op < 0.05) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    const rects = [...r.getClientRects()].filter(q => q.width > 2 && q.height > 2);
    if (!rects.length || rects.some(q => q.top < 0 || q.bottom > H || q.left < 0 || q.right > W)) continue;
    // Covered by something on top (a drawer card filed in front of another): what shows there is the cover, not this text
    const related = (s) => s === el || el.contains(s) || s.contains(el);
    if (rects.every(q => { const st = document.elementsFromPoint(q.left + q.width / 2, q.top + q.height / 2); const i = st.findIndex(related); return i > 0 && st.slice(0, i).some(s => !related(s)); })) continue;
    window.__seen.add(n); window.__nodes.push(n);
    const c = cs.color.match(/[\\d.]+/g).map(Number);
    const fs = parseFloat(cs.fontSize), fw = +cs.fontWeight;
    const large = fs >= 24 || (fs >= 18.66 && fw >= 700);
    out.push({ text: n.data.trim().slice(0, 48), rects: rects.map(q => [q.left, q.top, q.width, q.height]), c, op, need: large ? 3 : 4.5, fs, fw,
      where: el.closest('[class*=mock]') ? 'mock' : (el.closest('[class*=stage]') ? 'drawer' : '') });
  }
  window.__items = out; return out.length;
})()`;

const HIDE = `*,*::before,*::after,::placeholder{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important;transition:none!important}`;

const ANALYZE = (dataUrl) => `(async () => {
  const img = new Image(); img.src = ${JSON.stringify(dataUrl)}; await img.decode();
  const cv = new OffscreenCanvas(img.width, img.height), cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
  const px = cx.getImageData(0, 0, img.width, img.height).data;
  const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const res = [];
  for (const it of window.__items) {
    if (!it.rects.length) continue;
    const a = (it.c[3] ?? 1) * it.op, ratios = [];
    for (const [x0, y0, w, h] of it.rects) {
      for (let y = Math.max(0, Math.floor(y0)); y < Math.min(img.height, Math.ceil(y0 + h)); y++)
        for (let x = Math.max(0, Math.floor(x0)); x < Math.min(img.width, Math.ceil(x0 + w)); x++) {
          const i = (y * img.width + x) * 4, br = px[i], bg = px[i + 1], bb = px[i + 2];
          const tr = it.c[0] * a + br * (1 - a), tg = it.c[1] * a + bg * (1 - a), tb = it.c[2] * a + bb * (1 - a);
          const l1 = L(tr, tg, tb), l2 = L(br, bg, bb);
          ratios.push((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05));
        }
    }
    ratios.sort((p, q) => p - q);
    const p5 = ratios[Math.floor(ratios.length * 0.05)], min = ratios[0];
    res.push({ rect: it.rects[0]?.map(Math.round).join(','), text: it.text, p5: +p5.toFixed(2), min: +min.toFixed(2), need: it.need, fs: it.fs, fw: it.fw, where: it.where, c: it.c.slice(0, 3).join(','), op: +it.op.toFixed(2) });
  }
  return res;
})()`;

const runs = [];
const paths = pathsArg ? pathsArg.split(',') : ['/', '/work/ai-interview', '/work/erp-faq-chatbot', '/work/hrms-ai-reporting', '/cv', '/404'];
for (const path of paths) for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) runs.push({ path, w, h, mobile });
runs.push({ path: '/', w: 1440, h: 900, ask: 'What does the FAQ bot search?', name: 'home+answer' });

let fails = 0, checked = 0;
const worst = [];
for (const r of runs) {
  await send('Emulation.setDeviceMetricsOverride', { width: r.w, height: r.h, deviceScaleFactor: 1, mobile: !!r.mobile });
  await send('Page.navigate', { url: 'about:blank' }); await sleep(100);
  const loaded = waitLoad(); await send('Page.navigate', { url: baseUrl + r.path }); await loaded;
  await evalJs('document.fonts.ready.then(() => true)'); await sleep(5500);
  if (r.ask) await evalJs(`(async () => { const i = document.querySelector('#ask-input'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(i, ${JSON.stringify(r.ask)}); i.dispatchEvent(new Event('input', { bubbles: true })); i.form.requestSubmit(); await new Promise(r => setTimeout(r, 1800)); return true; })()`);
  const label = r.name || `${r.path} @${r.w}`;
  const H = r.ask ? r.h : await evalJs('document.documentElement.scrollHeight');
  const rows = [];
  for (let y = 0; y < H; y += r.h - 160) {
    if (!r.ask) { await evalJs(`window.scrollTo(0, ${y})`); await sleep(1300); }
    await evalJs(`(async () => { for (let i = 0; i < 40 && document.getAnimations().some(a => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity); i++) await new Promise(r => setTimeout(r, 100)); return true; })()`);
    const n = await evalJs(COLLECT); if (!n) continue;
    await evalJs(`(() => { const s = document.createElement('style'); s.id = '__hide'; s.textContent = ${JSON.stringify(HIDE)}; document.head.append(s); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => {
      // Measure again with the text hidden: hiding stops any motion still running, so this is where the screenshot sees the text
      window.__items.forEach((it, k) => { const g = document.createRange(); g.selectNodeContents(window.__nodes[k]); it.rects = [...g.getClientRects()].filter(q => q.width > 2 && q.height > 2).map(q => [q.left, q.top, q.width, q.height]);
        // Still fading (a demo's script-driven motion, which hiding can't stop): this frame isn't where the text rests, so leave it to a later pass
        let op = 1; for (let e = window.__nodes[k].parentElement; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
        if (Math.abs(op - it.op) > 0.02) { it.rects = []; window.__seen.delete(window.__nodes[k]); } });
      r(true);
    }))); })()`);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    // DUMP=<folder> keeps every screenshot the check measured, to look at a failure
    if (process.env.DUMP) (await import('node:fs')).writeFileSync(`${process.env.DUMP}/${label.replace(/[^a-z0-9@]+/gi, '_')}-${y}.png`, Buffer.from(shot.result.data, 'base64'));
    await evalJs(`document.getElementById('__hide').remove(); true`);
    rows.push(...(await evalJs(ANALYZE('data:image/png;base64,' + shot.result.data))));
  }
  checked += rows.length;
  const bad = rows.filter((x) => x.p5 < x.need);
  fails += bad.length;
  console.log(`\n== ${label}: ${rows.length} text runs, ${bad.length} below the minimum`);
  for (const b of bad) console.log(`   FAIL ${String(b.p5).padStart(5)} (min ${b.min}) need ${b.need}  ${b.fs}px/${b.fw} rgb(${b.c}) op=${b.op} ${b.where}  "${b.text}"${process.env.DUMP ? ' at ' + b.rect : ''}`);
  worst.push(...rows.map((x) => ({ ...x, label })));
}
worst.sort((a, b) => a.p5 / a.need - b.p5 / b.need);
console.log(`\nClosest to the line (all pages):`);
for (const w of worst.slice(0, 14)) console.log(`   ${String(w.p5).padStart(5)} need ${w.need}  ${w.fs}px/${w.fw} rgb(${w.c}) ${w.where.padEnd(6)} ${w.label.padEnd(26)} "${w.text}"`);
console.log(`\nChecked ${checked} text runs, ${fails} below WCAG AA.`);
ws.close(); chrome.kill(); process.exit(0);
