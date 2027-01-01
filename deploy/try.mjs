/**
 * node deploy/try.mjs: starts the finished server of release/ and plays on its page in Chrome.
 * Fails if the headers forbid something, a file is missing, or the server does not say who it is and that somebody plays.
 */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, get, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const WEB = join(import.meta.dirname, '../release/web'), wrong = new Set(), check = (fine, what) => { if (!fine) wrong.add(what); };
const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });
// In a folder without node_modules around it, and with a web server in front, as online
const folder = mkdtempSync(join(tmpdir(), 'sidera-')), socketPath = join(folder, 'server.sock');
const child = spawn(process.execPath, ['--input-type=module', '-'], { cwd: folder, env: { SOCKET: socketPath, PAGE: WEB }, stdio: ['pipe', 'ignore', 'inherit'] });
child.stdin.end(readFileSync(join(WEB, '../server.mjs')));
const healthy = () => new Promise((done) => { get({ socketPath, path: '/healthz' }, async (res) => done(JSON.parse(Buffer.concat(await res.toArray())))).on('error', () => done(null)); });
const front = createServer((req, res) => {
  req.pipe(request({ socketPath, path: req.url, method: req.method, headers: req.headers }, (from) => {
    if (from.statusCode >= 400) wrong.add(`${from.statusCode}: ${req.method} ${req.url}`);
    res.writeHead(from.statusCode, from.headers);
    from.pipe(res);
  }).on('error', () => res.destroy()));
});

let state = null, browser = null;
try {
  for (let i = 0; i < 50 && !state; i++) { await sleep(100); state = await healthy(); }
  const { build } = JSON.parse(readFileSync(join(WEB, 'version.json'), 'utf8'));
  check(state?.build === build && state.playing === 0, `/healthz says ${JSON.stringify(state)} at the beginning, the build is ${build}`);
  await new Promise((done) => { front.listen(0, '127.0.0.1', done); });
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'chrome', args: ['--render-node-override=/dev/null'] });
  const page = await browser.newPage({ locale: 'en-US' });
  page.on('pageerror', (e) => wrong.add(`error in the page: ${e.message}`));
  await page.exposeFunction('forbidden', (what) => { wrong.add(`forbidden: ${what}`); });
  await page.addInitScript(() => addEventListener('securitypolicyviolation', (e) => window.forbidden(`${e.effectiveDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}`)));
  const address = `http://127.0.0.1:${front.address().port}/`;
  await page.goto(address);
  for (const file of ['manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png', 'couchgame.json', 'icon.svg', 'version.json']) check((await page.request.get(address + file)).ok(), `missing: ${file}`);
  await page.locator('h1').waitFor();
  check((await page.locator('meta[name="build"]').getAttribute('content')) === build, 'the page does not know which version it is');
  await page.keyboard.press('a');
  check((await healthy())?.playing === 0, 'somebody counts as playing on the first page');
  await page.keyboard.down('a');
  await page.getByText(/^Round 1/).waitFor();
  await page.keyboard.up('a');
  await page.keyboard.press('a');
  for (let i = 0; i < 100 && (await healthy())?.playing !== 1; i++) await sleep(100);
  check((await healthy())?.playing === 1, '/healthz does not say that somebody plays');
} catch (e) { wrong.add(e.message); }
await browser?.close();
front.close();
child.kill();
rmSync(folder, { recursive: true, force: true });
if (wrong.size) {
  console.log([...wrong].map((w) => `::error::${w}`).join('\n'));
  process.exit(1);
}
console.log('Nothing is forbidden, nothing is missing, and the server knows that somebody plays.');
