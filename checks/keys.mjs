// Keyboard walk over the React build: Tab order, "/" shortcut, Enter on a Try question, focus ring.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [, , baseUrl, outDir] = process.argv;
mkdirSync(outDir, { recursive: true });
const PORT = 9335;
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cdp-'))}`, '--no-first-run', '--hide-scrollbars', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find((t) => t.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map(); const errors = [];
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' ')); });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
const key = async (k, code, vk, text) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, text }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk }); await sleep(120); };
await send('Page.enable'); await send('Runtime.enable');
// NO_SPLASH: the splash has its own test (splash.mjs); mark it as seen so these checks see the page itself
await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { sessionStorage.setItem('splash', '1') } catch (e) {}` });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: baseUrl + '/' }); await sleep(6000);
const desc = `(() => { const a = document.activeElement; if (!a || a === document.body) return 'body'; const t = (a.getAttribute('aria-label') || a.textContent || a.value || '').trim().replace(/\\s+/g,' ').slice(0, 50); const o = getComputedStyle(a).outlineStyle + ' ' + getComputedStyle(a).outlineWidth; return a.tagName.toLowerCase() + (a.id ? '#' + a.id : '') + ' "' + t + '" outline=' + o; })()`;
const out = [];
for (let i = 0; i < 26; i++) { await key('Tab', 'Tab', 9); out.push(String(i + 1).padStart(2) + ' ' + await evalJs(desc)); if (i === 0) { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(outDir, 'k-skip.png'), Buffer.from(s.result.data, 'base64')); } if (i === 5) { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(outDir, 'k-try.png'), Buffer.from(s.result.data, 'base64')); } }
console.log(out.join('\n'));
await evalJs('document.activeElement.blur(); window.scrollTo(0, 3000)'); await sleep(300);
await key('/', 'Slash', 191, '/');
console.log('after "/":', await evalJs(desc), 'scrollY=', await evalJs('Math.round(scrollY)'), 'value=', await evalJs('document.querySelector("#ask-input").value'));
// Tab to the third Try question and press Enter
await evalJs('document.querySelectorAll("button")[0].focus()');
const tryBtn = await evalJs('(() => { const b = [...document.querySelectorAll("button")].find(x => x.textContent === "Where did Jay study?"); b.focus(); return !!b })()');
await key('Enter', 'Enter', 13, '\r'); await sleep(1500);
console.log('Enter on Try:', tryBtn, 'q=', await evalJs('document.querySelector("#ask-input").value'), 'chips=', await evalJs('[...document.querySelectorAll("button[aria-label^=\\"Open source\\"]")].map(b=>b.getAttribute("aria-label")).join(" | ")'));
// Enter on first chip navigates and flashes
await evalJs('document.querySelector("button[aria-label^=\\"Open source\\"]").focus()');
await key('Enter', 'Enter', 13, '\r'); await sleep(1500);
console.log('Enter on chip:', await evalJs('location.pathname + location.hash'), 'flash=', await evalJs('!!document.querySelector(".flash")'));
const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(outDir, 'k-chip.png'), Buffer.from(s.result.data, 'base64'));
console.log(errors.length ? 'Console problems:\n' + errors.join('\n') : 'No console errors.');
ws.close(); chrome.kill(); process.exit(0);
