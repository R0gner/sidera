/**
 * The music of a real round as files, and what can be measured of it: node tools/music/render.mjs <folder> [music ...]
 * For each character: a round with 2, 4 and 8 computer players, the menu and the end of a match. Needs ffmpeg and the installed Chrome.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const [folder = 'test-results/music', ...only] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });
const vite = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
await vite.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--render-node-override=/dev/null'] });
const open = async () => { const page = await browser.newPage(); page.on('pageerror', (e) => console.log(e.message)); await page.goto(`${vite.resolvedUrls.local[0]}tools/music/render.html`); await page.waitForFunction(() => window.render); return page; };
const first = await open();
// A round of about a minute, with its end, the same for all
const seeds = await first.evaluate(() => Object.fromEntries([2, 4, 8].map((stars) => { let best = [0, 999]; for (let seed = 1; seed < 40 && best[1] > 1; seed++) { const off = Math.abs(window.lengthOf(stars, seed) - 58); if (off < best[1]) best = [seed, off]; } return [stars, best[0]]; })));
await first.close();
const ff = (...args) => execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], { stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8', maxBuffer: 1e8 });
const run = (file, filter) => { const out = execFileSync('sh', ['-c', 'ffmpeg -hide_banner -nostdin -i "$0" -af "$1" -f null - 2>&1', file, filter], { encoding: 'utf8', maxBuffer: 1e8 }); return out; };
const last = (text, pattern) => Number([...text.matchAll(pattern)].at(-1)?.[1]);

async function one(page, music, name, stars, seconds, end = false) {
  const { sound, took, making, notes } = await page.evaluate((order) => window.render(order), { music, stars, seed: seeds[stars] ?? 0, seconds, end });
  const raw = `${folder}/${music}-${name}.f32`, wav = `${folder}/${music}-${name}.wav`;
  writeFileSync(raw, Buffer.from(sound, 'base64'));
  ff('-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', raw, wav); rmSync(raw);
  const all = run(wav, 'ebur128=peak=true'), db = (filter) => last(run(wav, `${filter}volumedetect`), /mean_volume: (-?[\d.]+)/g);
  return { music, name, seed: seeds[stars], notes, LUFS: last(all, /I:\s+(-?[\d.]+) LUFS/g), range: last(all, /LRA:\s+(-?[\d.]+) LU/g), peak: last(all, /Peak:\s+(-?[\d.]+) dBFS/g), 'above 4 kHz': +(db('highpass=f=4000:p=2,highpass=f=4000:p=2,') - db('')).toFixed(1), 'times as quick': Math.round(seconds / took), 'seconds to make': +making.toFixed(1) };
}
const musics = only.length ? only : ['glass', 'choir', 'lantern'];
console.table((await Promise.all(musics.map(async (music) => {
  const page = await open(), rows = [];
  for (const [name, stars, seconds, end] of [['round', 4, 60], ['menu', 0, 20], ['two', 2, 60], ['eight', 8, 60], ['end', 8, 20, true]]) rows.push(await one(page, music, name, stars, seconds, end));
  return rows;
}))).flat());
await browser.close(); await vite.close();
