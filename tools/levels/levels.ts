/**
 * Proves that one person alone can do every level, in the narrowest, the usual and the widest sky, and says how hard each is:
 *   npm run levels              all of them, and writes down the ways it has found for tests/unit/levels.test.ts
 *   npm run levels -- streams   only these
 * `arrive`: of 100 tries of somebody who looks ahead but does not press exactly. `bounce`: the same without holding on, so only bouncing
 * and dashing. `together`: two to four who let go one after the other. `caught`: how often one of them is out without having done anything, or
 * finds no way left when they want to go. That has to be about 0, a few are bumped off their circle by others. `early`: how often anybody is
 * out within 3 seconds after the first one has let go, mostly by flying into something. A level is finished when `bounce` is much less than
 * `arrive`, when nobody is caught, and when the levels get harder one after another without a wall between them.
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { LEVELS, RATE, skyOf } from '../../src/sim/index.ts';
import { groupTry, humanTry } from './human.ts';
import { firstWay, search, Ways } from './search.ts';

const SKIES = { '4:3': 4 / 3, '16:9': 16 / 9, '21:9': 21 / 9 } as const, FILE = new URL('../../tests/unit/levels.proof.json', import.meta.url);
/** At once, and seconds for one measurement. Other things run on this machine as well. */
const MOST = 4, LONG = Number(process.env['LONG'] ?? 25), TRIES = 100;
type Job = readonly [id: string, what: string];

function work([id, what]: Job): object {
  const shape = SKIES[what as keyof typeof SKIES], sky = skyOf(shape ?? SKIES['16:9']), ways = new Ways(id, sky);
  if (shape) { const { found } = search(firstWay(id, sky), ways, { steps: 45 * RATE, keep: 300, may: { hold: true, dash: true } }); return { presses: found?.presses ?? null, seconds: found && found.world.tick / RATE, holds: found?.holds }; }
  let seed = 7, tries = 0;
  const begun = Date.now(), times: number[] = [], chance = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
  if (what === 'together') {
    let early = 0, caught = 0;
    for (; tries < TRIES && Date.now() - begun < LONG * 1000; tries++) { const t = groupTry(id, sky, ways, chance, 2 + (tries % 3), 5); early += Number(t.early); caught += Number(t.caught); }
    return { early: Math.round((100 * early) / tries), caught: Math.round((100 * caught) / tries), tries };
  }
  for (; tries < TRIES && Date.now() - begun < LONG * 1000; tries++) { const t = humanTry(id, sky, ways, chance, { hold: what === 'arrive', dash: true }); if (t.reached) times.push(t.seconds); }
  return { part: Math.round((100 * times.length) / tries), tries, seconds: times.sort((a, b) => a - b)[times.length >> 1] ?? null };
}

const args = process.argv.slice(2);
if (args[0] === '--job') process.stdout.write(JSON.stringify(work([args[1]!, args[2]!])));
else {
  const ids = LEVELS.map((l) => l.id).filter((id) => !args.length || args.includes(id)), jobs: Job[] = ids.flatMap((id) => [...Object.keys(SKIES), 'arrive', 'bounce', 'together'].map((what) => [id, what] as const));
  const out = new Map<string, Record<string, number | number[] | null>>(), left = jobs.slice(), proof = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, Record<string, number[]>>;
  const one = ([id, what]: Job): Promise<void> => new Promise((done, fail) => {
    let text = '';
    const run = spawn(process.execPath, [process.argv[1]!, '--job', id, what], { stdio: ['ignore', 'pipe', 'inherit'] });
    run.stdout.on('data', (d: Buffer) => { text += d.toString(); });
    run.on('close', (code) => { if (code) { fail(new Error(`${id} ${what}`)); return; } out.set(`${id} ${what}`, JSON.parse(text)); done(); });
  });
  await Promise.all(Array.from({ length: MOST }, async () => { for (let job = left.shift(); job; job = left.shift()) await one(job); }));
  let isDone = true;
  const seconds = (v: unknown): string => (typeof v === 'number' ? `${v.toFixed(1)} s` : '-');
  for (const id of ids) {
    const of = (what: string) => out.get(`${id} ${what}`)!, skies = Object.keys(SKIES);
    proof[id] = {};
    for (const sky of skies) { const { presses } = of(sky); if (presses) proof[id][sky] = presses as number[]; else isDone = false; }
    console.log(`${id.padEnd(9)} arrive ${of('arrive')['part']} % in ${seconds(of('arrive')['seconds'])}, bounce ${of('bounce')['part']} %, together: caught ${of('together')['caught']} %, early ${of('together')['early']} %   best way: ${skies.map((s) => `${s} ${seconds(of(s)['seconds'])}`).join(', ')}`);
  }
  writeFileSync(FILE, `${JSON.stringify(Object.fromEntries(LEVELS.filter((l) => proof[l.id]).map((l) => [l.id, proof[l.id]])), null, 1).replace(/\n {3,}/g, ' ')}\n`);
  if (!isDone) { console.error('Not every level can be done in every sky'); process.exitCode = 1; }
}
