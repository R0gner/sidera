/**
 * The music of real rounds as files, what can be measured of it, and what happens when: node tools/music/render.mjs <folder> [name ...] [--before] [--piece] [--people] [--bass ...]
 * A round with 2, 4 and 8 computer players from its beginning to its end, the menu, the end of a match, and the steps of the piece one
 * after another. With --before it is the music of before, which has no steps. With --piece, --people or a kind of tone only that is heard, in a file of its own. Needs ffmpeg and the installed Chrome.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const [folder = 'test-results/music', ...names] = process.argv.slice(2), only = names.filter((n) => !n.startsWith('--')), music = names.includes('--before') ? 'before' : 'new', parts = names.filter((n) => n.startsWith('--') && n !== '--before').map((n) => n.slice(2));
mkdirSync(folder, { recursive: true });
const vite = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
await vite.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--render-node-override=/dev/null'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log(e.message));
await page.goto(`${vite.resolvedUrls.local[0]}tools/music/render.html`);
await page.waitForFunction(() => window.render);
// Rounds of about a minute, and two are left for the last quarter of it
const rounds = await page.evaluate(() => Object.fromEntries([2, 4, 8].map((stars) => {
  let best = { off: 999 };
  for (let seed = 1; seed < 40 && best.off > 2; seed++) { const long = window.lengthOf(stars, seed), off = Math.abs(long - 62) + (stars > 2 ? Math.abs(window.crowdOf(stars, seed) - 43) : 0); if (off < best.off) best = { off, seed, long }; }
  return [stars, best];
})));
const ff = (...args) => execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], { stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8', maxBuffer: 1e8 });
const run = (file, filter) => execFileSync('sh', ['-c', 'ffmpeg -hide_banner -nostdin -i "$0" -af "$1" -f null - 2>&1', file, filter], { encoding: 'utf8', maxBuffer: 1e8 });
const last = (text, pattern) => Number([...text.matchAll(pattern)].at(-1)?.[1]);

async function one(part, title, what, stars = 0, seconds = rounds[stars].long) {
  const name = part ? `${title}-${part}` : title, seed = rounds[stars]?.seed ?? 0, { sound, took, making, notes, told } = await page.evaluate((order) => window.render(order), { music, what, stars, seed, seconds, only: part });
  const raw = `${folder}/${name}.f32`, wav = `${folder}/${name}.wav`;
  writeFileSync(raw, Buffer.from(sound, 'base64'));
  if (told.length) writeFileSync(`${folder}/${name}.txt`, `${told.join('\n')}\n`);
  ff('-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', raw, wav); rmSync(raw);
  const all = run(wav, 'ebur128=peak=true'), db = (filter) => last(run(wav, `${filter}volumedetect`), /mean_volume: (-?[\d.]+)/g);
  return { name, seed, seconds: Math.round(seconds), notes, LUFS: last(all, /I:\s+(-?[\d.]+) LUFS/g), range: last(all, /LRA:\s+(-?[\d.]+) LU/g), peak: last(all, /Peak:\s+(-?[\d.]+) dBFS/g), 'above 4 kHz': +(db('highpass=f=4000:p=2,highpass=f=4000:p=2,') - db('')).toFixed(1), 'times as quick': Math.round(seconds / took), 'seconds to make': +making.toFixed(1) };
}
const rows = [];
for (const [name, ...order] of [['round-4', 'round', 4], ['round-2', 'round', 2], ['round-8', 'round', 8], ['steps', 'steps', 0, 46], ['menu', 'menu', 0, 70], ['end', 'end', 8, 24]]) if (!only.length || only.includes(name)) for (const part of parts.length ? parts : [undefined]) rows.push(await one(part, name, ...order));
console.table(rows);
await browser.close(); await vite.close();
