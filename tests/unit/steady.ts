/** Nothing that is drawn shakes, jumps or flickers, at any picture rate: https://github.com/couchgames-gg/couchgames/blob/main/docs/check.md */
import { check, textOf, type Happened, type Subject, type Thing } from 'couchgames-sdk/check';
import { expect } from 'vitest';
import { createMatch, RATE, RING, SKY, stepMatch, type Happening, type Mode } from '../../src/sim/index.ts';
import { Scene, type Picture } from '../../src/view/scene.ts';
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
const SUBJECT: Subject = {
  name: 'sidera',
  step: 1000 / RATE,
  begin({ seed, setup }) {
    const { players, map, mode = 'normal' } = setup as Setup, scene = new Scene(), match = createMatch(Array.from({ length: players }, (_, place) => ({ place, bot: mode === 'voyage' ? null : 'hard' })), { length: 'long', map, mode }, seed);
    let behind = 0, happened: Happening[] = [], round = '', was: { level: string; run: string } | null = null, last = { level: '', run: '' };
    // In a voyage somebody flies to the goal, the others stay at their planet or are out soon
    const way = (proof as Record<string, Record<string, number[]>>)[map]?.['16:9'], pressed = (): number[] => { const tick = match.world.tick + 1; return mode !== 'voyage' || match.phase !== 'fly' ? [] : [...(way?.includes(tick) ? [0] : []), ...(tick === 200 ? [1] : [])]; };
    const step = (): void => { scene.before(match); const events = stepMatch(match, pressed()); scene.happened(events, match); happened.push(...events); };
    return {
      step,
      state: () => match,
      picture(seconds) {
        behind += seconds * RATE;
        while (behind >= 1) { behind--; step(); }
        const seen = scene.picture(match, behind, seconds), now = `${match.round}`, { voyage } = seen, before = voyage?.before, cut = !voyage && now !== round, of = (name: string): string[] => [...seen.leaving, ...seen.stars].map((s) => `star ${s.place} ${s.trips ?? 0}`).concat(seen.spheres.map((s) => `sphere ${s.id} ${s.trips ?? 0}`)).filter((id) => id.startsWith(`${name} `)).concat(name), events: Happened[] = happened.map((e) => ({ name: e.type, of: about(e).flatMap(of) }));
        round = now;
        happened = [];
        const edge = new Wall(match.world.sky, seen.walls);
        // In a voyage one sky goes over into the next, and there is no cut: what belongs to a level has it in its name, and for a while both are there
        const levelOf = (p: Picture): string => (p.voyage ? ` of ${p.voyage.level}` : ''), at = (s: { x: number; y: number }, by: { x: number; y: number } | null | undefined): readonly [number, number] => [s.x + (by?.x ?? 0), s.y + (by?.y ?? 0)];
        const bodies = (p: Picture, by: { x: number; y: number; opacity: number } | null | undefined, level: string, run: string): Thing[] => [
          ...p.planets.map((q, i): Thing => ({ id: `planet ${i}${level}`, kind: 'planet', at: at(q, by), size: q.size * 2, opacity: by?.opacity ?? 1 })),
          ...p.mouths.map((m, i): Thing => ({ id: `mouth ${i}${level}`, kind: 'mouth', at: at(m, by), size: 8.4, opacity: (m.there ?? 1) * (by?.opacity ?? 1) })),
          // The rows of the storm come slowly through the edge, and a sky that slides on leaves it
          ...(p.voyage?.colossus ? [p.voyage.colossus].map((c): Thing => ({ id: `colossus${level}`, kind: 'sphere', at: at(c, by), size: c.size * 2, opacity: c.grown * (by?.opacity ?? 1) })) : []),
          ...p.spheres.map((s): Thing => ({ id: `sphere ${s.id} ${s.trips ?? 0}${s.id === 1 ? level : run}`, kind: 'sphere', at: at(s, by), size: 2.8, opacity: Math.min(1, (s.grown ?? 1) * 2, s.id < 10_000 ? 1 : Math.max(0, (s.x + 2) / 2.8)) * (by?.opacity ?? 1), ...(s.id < 10_000 && !by && { screen: inPicture(s.x, s.y) }) })),
        ];
        const level = levelOf(seen), run = voyage ? `${level} ${voyage.tries}` : '';
        if (before && !was) was = last;
        if (!before) { was = null; last = { level, run }; }
        const things: Thing[] = [
          // The line around the sky, at a place every ten
          ...[0, 1, 2, 3].flatMap((side) => Array.from({ length: Math.floor(edge.lengthOf(side) / 10) }, (_, i): Thing => { const [x, y] = edge.along(side, i * 10 + 5, i * 10 + 5, 0)[0]!; return { id: `wall ${side} ${i}`, kind: 'wall', at: [x, y], size: 10 }; })),
          ...bodies(seen, voyage?.slide, level, run),
          ...(before ? bodies(before.picture, before, was!.level, was!.run) : []),
          ...seen.rings.map((r) => ({ id: `ring ${r.id}`, kind: 'ring', at: [r.x, r.y], size: RING.size * 2, opacity: Math.min(r.drawn, r.opacity, 1 - r.used) })),
          ...[...seen.leaving, ...seen.stars].filter((s) => s.grown > 0).map((s) => ({ id: `star ${s.place} ${s.trips ?? 0}`, kind: 'star', at: at(s, voyage?.slide), size: 3.5, opacity: s.grown, screen: inPicture(...at(s, voyage?.slide)) })),
          ...seen.waves.map((w) => ({ id: `wave ${w.id}`, kind: 'wave', at: [w.x, w.y], size: Math.max(0.1, w.radius * 2), opacity: w.opacity })),
        ];
        return { things, events, cut, counts: { spheres: seen.spheres.length } };
      },
    };
  },
  plays: Object.fromEntries(([['two', { players: 2, map: 'hole' }], ['four', { players: 4, map: 'moons' }], ['eight', { players: 8, map: 'belt' }], ['billiards', { players: 8, map: 'wanderers', mode: 'billiards' }], ['earth', { players: 4, map: 'earth' }], ['wormhole', { players: 8, map: 'wormhole' }], ['shortcut', { players: 8, map: 'shortcut', mode: 'billiards' }], ['neutron', { players: 8, map: 'neutron' }], ['eight', { players: 8, map: 'eight' }], ['eights', { players: 8, map: 'eights', mode: 'billiards' }], ['voyage', { players: 3, map: 'streams', mode: 'voyage' }], ['ferries', { players: 3, map: 'ferries', mode: 'voyage' }], ['beacon', { players: 3, map: 'beacon', mode: 'voyage' }], ['barrier', { players: 3, map: 'barrier', mode: 'voyage' }], ['hunter', { players: 3, map: 'hunter', mode: 'voyage' }], ['storm', { players: 3, map: 'storm', mode: 'voyage' }], ['counter', { players: 3, map: 'counter', mode: 'voyage' }], ['drifting', { players: 3, map: 'drifting', mode: 'voyage' }], ['hold', { players: 3, map: 'hold', mode: 'voyage' }], ['follows', { players: 3, map: 'follows', mode: 'voyage' }], ['snake', { players: 3, map: 'snake', mode: 'voyage' }], ['satellites', { players: 3, map: 'satellites', mode: 'voyage' }], ['gears', { players: 3, map: 'gears', mode: 'voyage' }], ['blink', { players: 3, map: 'blink', mode: 'voyage' }], ['turnstile', { players: 3, map: 'turnstile', mode: 'voyage' }], ['clock', { players: 3, map: 'clock', mode: 'voyage' }], ['push', { players: 3, map: 'push', mode: 'voyage' }], ['break', { players: 3, map: 'break', mode: 'voyage' }], ['giveandtake', { players: 3, map: 'giveandtake', mode: 'voyage' }], ['table', { players: 3, map: 'table', mode: 'voyage' }], ['colossus', { players: 3, map: 'colossus', mode: 'voyage' }], ['watch', { players: 3, map: 'watch', mode: 'voyage' }], ['slingshot', { players: 3, map: 'slingshot', mode: 'voyage' }], ['eclipse', { players: 3, map: 'eclipse', mode: 'voyage' }], ['nightway', { players: 3, map: 'nightway', mode: 'voyage' }], ['wind', { players: 3, map: 'wind', mode: 'voyage' }], ['collapse', { players: 3, map: 'collapse', mode: 'voyage' }]] as const).map(([name, setup], i) => [name, { game: 'sidera', version: '1', seed: i + 3, steps: 1500, setup, inputs: [] }])),
  kinds: { wall: {}, planet: {}, mouth: {}, ring: {}, star: {}, sphere: {}, wave: { rare: true, jump: Infinity, back: Infinity } },
  // The storm is the most of all: six rows of it
  counts: { spheres: 170 },
  exceptions: [],
};

export const PLAYS = Object.keys(SUBJECT.plays), VOYAGES = PLAYS.filter((p) => (SUBJECT.plays[p]!.setup as Setup).mode === 'voyage');
/** These plays at every picture rate. They are in several files, which run side by side. In a voyage there are no rings, and only some levels have wormholes. */
export async function steady(names: readonly string[]): Promise<void> {
  const subject: Subject = { ...SUBJECT, plays: Object.fromEntries(names.map((n) => [n, SUBJECT.plays[n]!])), ...(VOYAGES.includes(names[0]!) && { kinds: { ...SUBJECT.kinds, mouth: { rare: true }, ring: { rare: true } } }) }, report = await check(subject);
  expect(names.length).toBeGreaterThan(0);
  expect(report.findings.length, textOf(report, subject)).toBe(0);
}
