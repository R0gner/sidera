/**
 * How long the longest picture takes when one level goes over into the next and when a try begins again, in the finished game in Chrome and in
 * the real Firefox, both drawn by the processor: node tools/flow.mjs [chrome|firefox] [design]. Only compare numbers of the same machine.
 */
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { build, preview } from 'vite';

const args = process.argv.slice(2), only = args.find((a) => a === 'chrome' || a === 'firefox'), design = args.find((a) => a !== only) ?? 'poster';
/** In the page: three people, levels one after the other. Each picture of each change is measured, and what it shows is really waited for. */
const MEASURE = `
  const g = window.sidera, wait = (ms) => new Promise((r) => setTimeout(r, ms)), rows = [], log = [];
  for (const c of 'abc') g.seats.join('key:' + c, { kind: 'key', code: 'Key' + c.toUpperCase(), text: c });
  const levels = ['orbits', 'streams', 'walls', 'ferries', 'beacon', 'pull', 'barrier', 'fragments', 'hunter', 'storm'];
  Object.assign(g.options, { together: true, level: 'orbits', design: '${design}', done: levels }); g.resized(); await wait(300);
  const paint = g.paint.bind(g); let last = performance.now();
  g.paint = (...a) => { const t = performance.now(); paint(...a); document.querySelector('canvas').getContext('2d').getImageData(0, 0, 1, 1); const took = performance.now() - t, m = g.match; log.push({ t, took, gap: t - last, what: m ? m.round + ' ' + m.tries : '' }); last = t; };
  g.start(); await wait(4000);
  const note = (name) => {
    const at = log.findIndex((p, i) => i && p.what !== log[i - 1].what), from = log[at].t, near = log.filter((p) => p.t > from - 400 && p.t < from + 1600), calm = log.filter((p) => p.t < from - 400), mid = (l) => l.map((p) => p.took).sort((a, b) => a - b)[l.length >> 1] ?? 0;
    rows.push({ name, usual: mid(calm), worst: Math.max(...near.map((p) => p.took)), gap: Math.max(...near.map((p) => p.gap)), after: Math.round(near.reduce((a, p) => (p.took > a.took ? p : a)).t - from) });
  };
  for (let i = 0; i < 9; i++) {
    log.length = 0; await wait(500);
    for (const s of g.match.world.stars) s.out = g.match.world.tick;
    await wait(3000); note('again ' + levels[i]);
    log.length = 0; await wait(500);
    const seen = g.scene.picture(g.match, 1, 0).voyage; g.match.world.trip.got = seen.fragments.map((_, k) => k);
    Object.assign(g.match.world.stars[0], { x: seen.goal.x, y: seen.goal.y, hold: -1, out: -1 });
    await wait(5600); note(levels[i] + ' to ' + levels[i + 1]);
  }
  return rows;`;
const show = (browser, rows) => {
  console.log(`\n${browser}, ${design}: ms of one picture`);
  for (const r of rows) console.log(`${r.name.padEnd(24)} usual ${r.usual.toFixed(1).padStart(5)}  longest ${r.worst.toFixed(1).padStart(6)}  (${String(r.after).padStart(5)} ms after)  longest from one to the next ${r.gap.toFixed(0).padStart(4)}`);
  const all = (name) => rows.filter((r) => r.name.startsWith('again') === (name === 'again')).map((r) => r.worst).sort((a, b) => a - b);
  for (const name of ['again', 'next']) { const l = all(name); console.log(`${name.padEnd(6)} middle ${l[l.length >> 1].toFixed(1)}, longest ${l.at(-1).toFixed(1)}`); }
};
async function chrome(url) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--render-node-override=/dev/null'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
    await page.goto(url); await page.waitForFunction(() => window.sidera);
    show('Chrome', await page.evaluate(`(async () => { ${MEASURE} })()`));
  } finally { await browser.close(); }
}
async function firefox(url) {
  const port = 24000 + Math.floor(Math.random() * 9000), driver = spawn('geckodriver', ['--port', String(port)], { stdio: 'ignore', env: { ...process.env, MOZ_WEBRENDER: '1', LIBGL_ALWAYS_SOFTWARE: '1' } });
  const ask = async (method, path, body) => { const r = await (await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: { 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) })).json(); if (r.value?.error) throw new Error(r.value.message); return r.value; };
  let session;
  try {
    for (let i = 0; i < 50; i++) { try { if ((await ask('GET', '/status')).ready) break; } catch { /* not yet */ } await new Promise((r) => { setTimeout(r, 200); }); }
    const opened = await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'firefox', timeouts: { script: 300_000 }, 'moz:firefoxOptions': { args: ['-headless', '--width=1920', '--height=1080'], prefs: { 'gfx.webrender.software': true, 'layers.acceleration.disabled': true, 'media.cubeb.backend': 'null' } } } } });
    session = `/session/${opened.sessionId}`;
    await ask('POST', `${session}/url`, { url });
    await new Promise((r) => { setTimeout(r, 1500); });
    const rows = await ask('POST', `${session}/execute/async`, { script: `const done = arguments[arguments.length - 1]; (async () => { ${MEASURE} })().then(done, (e) => done('ERROR ' + e.stack));`, args: [] });
    if (typeof rows === 'string') throw new Error(rows);
    show('Firefox', rows);
  } finally { if (session) await ask('DELETE', session).catch(() => undefined); driver.kill(); }
}
const outDir = `dist-test/flow-${process.pid}`;
await build({ mode: 'test', logLevel: 'error', build: { outDir, emptyOutDir: true } });
const site = await preview({ logLevel: 'error', build: { outDir }, preview: { port: 0, host: '127.0.0.1' } }), url = site.resolvedUrls.local[0];
try { if (only !== 'firefox') await chrome(url); if (only !== 'chrome') await firefox(url); } finally { await new Promise((done) => { site.httpServer.close(done); site.httpServer.closeAllConnections(); }); (await import('node:fs')).rmSync(outDir, { recursive: true, force: true }); }
