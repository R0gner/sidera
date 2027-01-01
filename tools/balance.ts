/**
 * npm run balance: computer players play matches, and a table says how it went, for 2, 4 and 8.
 * --matches 100 for each number of players, --grade easy|medium|hard|mixed, --players 2,4,8, --maps: each map as well, --length normal, --shape 21:9, --mode billiards
 */
import { setPriority } from 'node:os';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { createMatch, GRADES, hypot, MAPS, NOBODY, RATE, SPHERE, STAR, stepMatch, type Grade, type Length, type Mode } from '../src/sim/index.ts';

interface Job { players: number; seed: number; grade: Grade | 'mixed'; length: Length; shape: number; mode: Mode }
interface Round { players: number; map: string; seconds: number; early: number; soon: number; duel: number; near: number; draw: boolean; /** Of the winner */ place: number; middle: number; ringed: boolean; /** How many rings were used, how often by whoever won, and how often that would be by chance: one of all who were still in */ used: number; helped: number; chance: number; hole: number; /** Flights through a wormhole, and through the middle of an eight */ through: number; cross: number; spheres: number }
interface Result { rounds: Round[]; players: number; seconds: number; wins: (Grade | null)[] }

const NEAR = 1.4;

function play({ players, seed, grade, length, shape, mode }: Job): Result {
  const all = Object.keys(GRADES) as Grade[], seats = Array.from({ length: players }, (_, place) => ({ place, bot: grade === 'mixed' ? all[(place + seed) % 3]! : grade }));
  const match = createMatch(seats, { length, map: null, mode }, seed, shape), rounds: Round[] = [];
  let steps = 0, near = 0, starts = match.world.stars.map((s) => ({ ...s })), hole = 0, through = 0, cross = 0, uses: { star: number; chance: number }[] = [], ringed = new Set<number>(), close = new Set<string>(), begun = match.world;
  while (match.phase !== 'done' && steps < 60 * RATE * 60) {
    const events = stepMatch(match, []), { world } = match;
    steps++;
    if (world !== begun) { begun = world; near = hole = through = cross = 0; uses = []; ringed = new Set(); close = new Set(); starts = world.stars.map((s) => ({ ...s })); }
    for (const e of events) {
      if (e.type === 'through') through++;
      if (e.type === 'cross') cross++;
      if (e.type === 'ring') { ringed.add(e.star); uses.push({ star: e.star, chance: 1 / Math.max(1, world.stars.filter((s) => s.out === NOBODY).length) }); }
      if (e.type === 'out' && e.by === NOBODY) hole++;
    }
    if (match.phase === 'fly') for (const star of world.stars) for (const s of world.spheres) {
      if (star.out !== NOBODY || s.owner === NOBODY || s.owner === star.id) continue;
      const far = hypot(star.x - s.x, star.y - s.y) - (STAR.size + SPHERE.size) * SPHERE.kill, key = `${star.id} ${s.id}`;
      // Missed by a hair: it was that close and is gone again
      if (far < NEAR) close.add(key);
      if (far > NEAR + 1 && close.delete(key)) near++;
    }
    if (!events.some((e) => e.type === 'over')) continue;
    const outs = world.stars.filter((s) => s.out !== NOBODY).map((s) => s.out).sort((a, b) => a - b), winner = world.stars.find((s) => s.out === NOBODY), start = starts.find((s) => s.id === winner?.id);
    const far = starts.map((s) => hypot(s.x - world.sky.width / 2, s.y - world.sky.height / 2)).sort((a, b) => a - b);
    rounds.push({
      players, map: world.map, seconds: world.tick / RATE, early: outs.filter((t) => t < 5 * RATE).length, soon: outs.filter((t) => t < 8 * RATE).length, duel: (world.tick - (outs.at(-2) ?? 0)) / RATE, near, draw: !winner,
      place: winner?.id ?? NOBODY, middle: start ? far.indexOf(hypot(start.x - world.sky.width / 2, start.y - world.sky.height / 2)) / Math.max(1, players - 1) : 0.5, ringed: !!winner && ringed.has(winner.id), used: uses.length, helped: uses.filter((u) => u.star === winner?.id).length, chance: uses.reduce((a, u) => a + u.chance, 0), hole, through, cross, spheres: world.spheres.length,
    });
  }
  return { rounds, players, seconds: steps / RATE, wins: [seats.find((s) => s.place === match.winner)?.bot ?? null] };
}

if (!isMainThread) {
  parentPort!.postMessage((workerData as Job[]).map(play));
} else {
  setPriority(10);                                    // others work on this machine as well
  const { values } = parseArgs({ options: { matches: { type: 'string', default: '100' }, grade: { type: 'string', default: 'mixed' }, players: { type: 'string', default: '2,4,8' }, length: { type: 'string', default: 'normal' }, maps: { type: 'boolean' }, seed: { type: 'string', default: '1' }, shape: { type: 'string', default: '16:9' }, mode: { type: 'string', default: 'normal' } } });
  const began = Date.now(), counts = values.players.split(',').map(Number), [w, h] = values.shape.split(':').map(Number), jobs: Job[] = [];
  for (let i = 0; i < Number(values.matches); i++) for (const players of counts) jobs.push({ players, seed: Number(values.seed) * 100_000 + i, grade: values.grade as Grade, length: values.length as Length, shape: w! / h!, mode: values.mode as Mode });
  const THREADS = 3, results = (await Promise.all(Array.from({ length: THREADS }, (_, t) => new Promise<Result[]>((done, failed) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % THREADS === t) });
    worker.once('message', done);
    worker.once('error', failed);
  })))).flat();
  const mean = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length), part = (list: readonly boolean[]): string => `${Math.round(100 * mean(list.map(Number)))} %`;
  const at = (list: readonly number[], q: number): number => list.slice().sort((a, b) => a - b)[Math.floor(q * (list.length - 1))] ?? 0;
  const row = (rounds: readonly Round[]): Record<string, string | number> => {
    const s = rounds.map((r) => r.seconds), stars = rounds.reduce((a, r) => a + r.players, 0);
    return {
      rounds: rounds.length, 'middle s': at(s, 0.5).toFixed(0), '10 to 90 %': `${at(s, 0.1).toFixed(0)}-${at(s, 0.9).toFixed(0)}`, '30 to 80 s': part(s.map((x) => x >= 30 && x <= 80)), longest: Math.max(...s).toFixed(0),
      'out in 5 s': `${((100 * rounds.reduce((a, r) => a + r.early, 0)) / stars).toFixed(1)} %`, 'in 8 s': `${((100 * rounds.reduce((a, r) => a + r.soon, 0)) / stars).toFixed(1)} %`, 'duel s': at(rounds.map((r) => r.duel), 0.5).toFixed(1), 'near misses each': (rounds.reduce((a, r) => a + r.near, 0) / stars).toFixed(1),
      draws: part(rounds.map((r) => r.draw)), 'rings a round': mean(rounds.map((r) => r.used)).toFixed(1), 'user wins, by chance %': ((uses) => `${Math.round((100 * rounds.reduce((a, r) => a + r.helped, 0)) / uses)}, ${Math.round((100 * rounds.reduce((a, r) => a + r.chance, 0)) / uses)}`)(Math.max(1, rounds.reduce((a, r) => a + r.used, 0))), 'winner had a ring': part(rounds.map((r) => r.ringed)), 'start of winner': mean(rounds.filter((r) => !r.draw).map((r) => r.middle)).toFixed(2), spheres: mean(rounds.map((r) => r.spheres)).toFixed(0), swallowed: rounds.reduce((a, r) => a + r.hole, 0), 'through each': (rounds.reduce((a, r) => a + r.through, 0) / stars).toFixed(1), 'middle each': (rounds.reduce((a, r) => a + r.cross, 0) / stars).toFixed(1),
    };
  };
  console.table(Object.fromEntries(counts.map((n) => [n, row(results.flatMap((r) => r.rounds).filter((r) => r.players === n))])));
  console.table(Object.fromEntries(counts.map((n) => {
    const own = results.filter((r) => r.players === n), rounds = own.flatMap((r) => r.rounds), wins = Array.from({ length: n }, (_, p) => Math.round((100 * rounds.filter((r) => r.place === p).length) / rounds.length));
    return [n, { 'rounds in a match': mean(own.map((r) => r.rounds.length)).toFixed(1), minutes: mean(own.map((r) => r.seconds / 60)).toFixed(1), 'matches won by easy, medium, hard': (Object.keys(GRADES) as Grade[]).map((g) => Math.round((100 * own.filter((r) => r.wins[0] === g).length) / own.length)).join(', '), 'rounds won by place, %': wins.join(' ') }];
  })));
  if (values.maps) for (const n of counts) { console.log(`${n} players`); console.table(Object.fromEntries(MAPS.map((m) => [m.id, row(results.flatMap((r) => r.rounds).filter((r) => r.players === n && r.map === m.id))]))); }
  console.log(`${results.length} matches in ${((Date.now() - began) / 1000).toFixed(0)} s`);
}
