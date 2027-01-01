/** Looks for a moment with everybody still in and a sky as full as it gets: node tools/looks/moment.ts <map> <seconds> */
import { writeFileSync } from 'node:fs';
import { createMatch, MAPS, NOBODY, SPHERE, stepMatch, type Match } from '../../src/sim/index.ts';
const [map = 'crown', seconds = '50', file] = process.argv.slice(2), end = Date.now() + Number(seconds) * 1000, BACK = 60;
if (!MAPS.some((m) => m.id === map)) throw new Error(map);
let best = { score: 0, seed: 0, tick: 0, spheres: 0, text: '' }, seed = 1;
const seats = Array.from({ length: 8 }, (_, place) => ({ place, bot: 'hard' as const }));
const score = ({ world: w }: Match): number => {
  const there = w.spheres.filter((s) => !s.coming), of = (i: number): number => there.filter((s) => s.owner === i).length;
  let n = there.length + 3 * w.stars.filter((s) => of(s.id)).length + Math.min(4, 2 * w.stars.filter((s) => s.hold !== NOBODY).length) + (w.stars.some((s) => s.dash) ? 1 : 0) + Math.min(3, of(NOBODY));
  const all = [...w.stars.map((s) => ({ x: s.x, y: s.y, r: 5 })), ...there.map((s) => ({ x: s.x, y: s.y, r: SPHERE.size }))];
  all.forEach((a, i) => { if (a.x < a.r || a.x > 160 - a.r || a.y < a.r || a.y > 90 - a.r) n -= 1; for (const b of all.slice(i + 1)) if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r) n -= 1.5; });
  return n;
};
for (; Date.now() < end; seed++) {
  const m = createMatch(seats, { length: 'normal', map }, seed), past: string[] = [];
  for (let i = 0; i < 12000; i++) {
    stepMatch(m, []);
    if (m.phase === 'ready') continue;
    if (m.phase !== 'fly' || m.world.stars.some((s) => s.out !== NOBODY)) break;
    if (i % 10) continue;
    past.push(JSON.stringify(m)); if (past.length > BACK / 10 + 1) past.shift();
    const s = past.length > BACK / 10 ? score(m) : 0;
    if (s > best.score) best = { score: s, seed, tick: m.world.tick, spheres: m.world.spheres.length, text: past[0]! };
  }
}
console.log(map, seed, 'rounds', { ...best, text: '' });
if (file) writeFileSync(file, best.text);
