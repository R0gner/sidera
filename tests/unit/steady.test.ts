/** Nothing that is drawn shakes, jumps or flickers, at any picture rate: https://github.com/R0gner/couchgames/blob/main/docs/check.md */
import { check, textOf, type Happened, type Subject, type Thing } from 'couchgames-sdk/check';
import { expect, test } from 'vitest';
import { createMatch, RATE, RING, SKY, stepMatch, type Happening, type Mode } from '../../src/sim/index.ts';
import { Scene } from '../../src/view/scene.ts';
import { Wall } from '../../src/view/wall.ts';
import proof from './levels.proof.json' with { type: 'json' };

const inPicture = (x: number, y: number): readonly [number, number] => [x / SKY.width, y / SKY.height];
/** What an event is about, as ids of things */
const about = (e: Happening): string[] => {
  const ids: string[] = [];
  if ('star' in e) ids.push(`star ${e.star}`);
  if ('other' in e) ids.push(`star ${e.other}`);
  if ('sphere' in e) ids.push(`sphere ${e.sphere}`);
  if ('ring' in e) ids.push(`ring ${e.ring}`);
  return ids;
};

interface Setup { players: number; map: string; mode?: Mode }
const subject: Subject = {
  name: 'sidera',
  step: 1000 / RATE,
  begin({ seed, setup }) {
    const { players, map, mode = 'normal' } = setup as Setup, scene = new Scene(), match = createMatch(Array.from({ length: players }, (_, place) => ({ place, bot: mode === 'voyage' ? null : 'hard' })), { length: 'long', map, mode }, seed);
    let behind = 0, happened: Happening[] = [], round = '';
    // In a voyage somebody flies to the goal, the others stay at their planet or are out soon
    const way = (proof as Record<string, Record<string, number[]>>)[map]?.['16:9'], pressed = (): number[] => { const tick = match.world.tick + 1; return mode !== 'voyage' || match.phase !== 'fly' ? [] : [...(way?.includes(tick) ? [0] : []), ...(tick === 200 ? [1] : [])]; };
    const step = (): void => { scene.before(match); const events = stepMatch(match, pressed()); scene.happened(events, match); happened.push(...events); };
    return {
      step,
      state: () => match,
      picture(seconds) {
        behind += seconds * RATE;
        while (behind >= 1) { behind--; step(); }
        const seen = scene.picture(match, behind, seconds), now = `${match.round} ${match.tries}`, cut = now !== round, of = (name: string): string[] => [...seen.leaving, ...seen.stars].map((s) => `star ${s.place} ${s.trips ?? 0}`).concat(seen.spheres.map((s) => `sphere ${s.id} ${s.trips ?? 0}`)).filter((id) => id.startsWith(`${name} `)).concat(name), events: Happened[] = happened.map((e) => ({ name: e.type, of: about(e).flatMap(of) }));
        round = now;
        happened = [];
        const edge = new Wall(match.world.sky, seen.walls);
        const things: Thing[] = [
          // The line around the sky, at a place every ten
          ...[0, 1, 2, 3].flatMap((side) => Array.from({ length: Math.floor(edge.lengthOf(side) / 10) }, (_, i): Thing => { const [x, y] = edge.along(side, i * 10 + 5, i * 10 + 5, 0)[0]!; return { id: `wall ${side} ${i}`, kind: 'wall', at: [x, y], size: 10 }; })),
          ...seen.planets.map((p, i) => ({ id: `planet ${i}`, kind: 'planet', at: [p.x, p.y], size: p.size * 2 })),
          ...seen.mouths.map((m) => ({ id: `mouth ${m.end}`, kind: 'mouth', at: [m.x, m.y] as const, size: 8.4 })),
          ...seen.rings.map((r) => ({ id: `ring ${r.id}`, kind: 'ring', at: [r.x, r.y], size: RING.size * 2, opacity: Math.min(r.drawn, r.opacity, 1 - r.used) })),
          // The rows of the storm come slowly through the edge
          ...seen.spheres.map((s) => ({ id: `sphere ${s.id} ${s.trips ?? 0}`, kind: 'sphere', at: [s.x, s.y], size: 2.8, opacity: Math.min(1, (s.grown ?? 1) * 2), ...(s.id < 10_000 && { screen: inPicture(s.x, s.y) }) })),
          ...[...seen.leaving, ...seen.stars].filter((s) => s.grown > 0).map((s) => ({ id: `star ${s.place} ${s.trips ?? 0}`, kind: 'star', at: [s.x, s.y], size: 3.5, opacity: s.grown, screen: inPicture(s.x, s.y) })),
          ...seen.waves.map((w) => ({ id: `wave ${w.id}`, kind: 'wave', at: [w.x, w.y], size: Math.max(0.1, w.radius * 2), opacity: w.opacity })),
        ];
        return { things, events, cut, counts: { spheres: seen.spheres.length } };
      },
    };
  },
  plays: Object.fromEntries(([['two', { players: 2, map: 'hole' }], ['four', { players: 4, map: 'moons' }], ['eight', { players: 8, map: 'belt' }], ['billiards', { players: 8, map: 'wanderers', mode: 'billiards' }], ['earth', { players: 4, map: 'earth' }], ['wormhole', { players: 8, map: 'wormhole' }], ['shortcut', { players: 8, map: 'shortcut', mode: 'billiards' }], ['neutron', { players: 8, map: 'neutron' }], ['eight', { players: 8, map: 'eight' }], ['eights', { players: 8, map: 'eights', mode: 'billiards' }], ['voyage', { players: 3, map: 'streams', mode: 'voyage' }], ['ferries', { players: 3, map: 'ferries', mode: 'voyage' }], ['beacon', { players: 3, map: 'beacon', mode: 'voyage' }], ['barrier', { players: 3, map: 'barrier', mode: 'voyage' }], ['hunter', { players: 3, map: 'hunter', mode: 'voyage' }], ['storm', { players: 3, map: 'storm', mode: 'voyage' }]] as const).map(([name, setup], i) => [name, { game: 'sidera', version: '1', seed: i + 3, steps: 1500, setup, inputs: [] }])),
  kinds: { wall: {}, planet: {}, mouth: {}, ring: {}, star: {}, sphere: {}, wave: { rare: true, jump: Infinity, back: Infinity } },
  // The storm is the most of all: six rows of it
  counts: { spheres: 170 },
  exceptions: [],
};

test('nothing looks wrong at any picture rate', async () => {
  const report = await check(subject);
  expect(report.findings.length, textOf(report, subject)).toBe(0);
}, 60_000);
