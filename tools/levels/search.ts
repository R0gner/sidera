/**
 * Looks for a way through a level with the real rules, for one person, whose only choice is to press now or not. Many states go on side by
 * side, those that are nearly the same count once, and of the rest those that are nearest to the goal stay.
 */
import { createVoyage, endsAt, isThere, fieldAt, GOLD, hypot, laidIn, NOBODY, STAR, stepVoyage, VOYAGE, type Ball, type Happening, type Sky, type Star, type Wall, type World } from '../../src/sim/index.ts';
import { nearestOn } from '../../src/sim/voyage.ts';

type Spot = { x: number; y: number };
/** How far it is to one place from everywhere, around walls and through wormholes */
class Grid {
  private readonly size = 2;
  private readonly wide: number;
  private readonly high: number;
  private readonly far: Float64Array;
  constructor(sky: Sky, goal: Spot, walls: readonly Wall[], ends: readonly Spot[] = []) {
    const { size } = this;
    this.wide = Math.ceil(sky.width / size); this.high = Math.ceil(sky.height / size); this.far = new Float64Array(this.wide * this.high).fill(Infinity);
    const free = Array.from(this.far, (_, i) => { const x = ((i % this.wide) + 0.5) * size, y = (Math.floor(i / this.wide) + 0.5) * size; return walls.every((w) => { const at = nearestOn(w, x, y); return hypot(at.x - x, at.y - y) > VOYAGE.wall + STAR.size * 0.7; }); });
    // Every way from the goal outwards, the shortest first
    const open: number[] = [this.cell(goal.x, goal.y)], holes = ends.map((e) => this.cell(e.x, e.y));
    const reach = (next: number, far: number): void => { if (far >= this.far[next]! - 1e-9) return; if (this.far[next] === Infinity) open.push(next); this.far[next] = far; };
    this.far[open[0]!] = 0;
    while (open.length) {
      let best = 0;
      for (let i = 1; i < open.length; i++) if (this.far[open[i]!]! < this.far[open[best]!]!) best = i;
      const at = open[best]!, cx = at % this.wide, cy = Math.floor(at / this.wide);
      open[best] = open.at(-1)!; open.pop();
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const nx = cx + dx, ny = cy + dy, next = ny * this.wide + nx, far = this.far[at]! + size * hypot(dx, dy);
        if (nx < 0 || ny < 0 || nx >= this.wide || ny >= this.high || !free[next]) continue;
        reach(next, far);
      }
      holes.forEach((cell, i) => { if (cell === at) reach(holes[i ^ 1]!, this.far[at]! + size); });
    }
  }
  private cell(x: number, y: number): number { return Math.min(this.high - 1, Math.max(0, Math.floor(y / this.size))) * this.wide + Math.min(this.wide - 1, Math.max(0, Math.floor(x / this.size))); }
  from(x: number, y: number): number { return Math.min(400, this.far[this.cell(x, y)]!); }
}

/** How far it still is, with everything that has to be done on the way */
export class Ways {
  private readonly goal: Grid;
  private readonly fragments: { grid: Grid; x: number; y: number }[];
  private readonly switches: { grid: Grid; x: number; y: number }[];
  private readonly door: { shut: Grid; lever: Grid; x: number; y: number } | null;
  constructor(id: string, sky: Sky) {
    const laid = laidIn(id, sky), { level, goal, walls, shut, fragments } = laid, by = level.barrier ?? level.door, lever = by && createVoyage(id, [0], 1, sky).planets[by.planet]!, closed = endsAt(laid, 0, false);
    this.goal = new Grid(sky, goal, [...walls, ...laid.grates], endsAt(laid, 0, true));
    this.switches = laid.switches.map((s) => ({ ...s, grid: new Grid(sky, s, shut) }));
    const planets = createVoyage(id, [0], 1, sky).planets, all = level.clock ? level.clock.marks.map((i) => ({ x: planets[i]!.x, y: planets[i]!.y })) : fragments;
    this.fragments = all.map((f) => ({ ...f, grid: new Grid(sky, f, walls, closed) }));
    this.door = lever ? { shut: new Grid(sky, goal, shut, closed), lever: new Grid(sky, lever, shut, closed), x: lever.x, y: lever.y } : null;
  }
  from(x: number, y: number, world: World): number {
    const trip = world.trip!, gold = world.spheres.find((s) => s.owner === GOLD), { mouths = [] } = world;
    // After the snake: to its last link, and each that it still has is as far as a sky
    if (gold) return 150 * (3 - trip.got.length) + Math.min(hypot(gold.x - x, gold.y - y), ...mouths.map((m, i) => hypot(m.x - x, m.y - y) + hypot(mouths[i ^ 1]!.x - gold.x, mouths[i ^ 1]!.y - gold.y)));
    // Something has to be pushed first: how near it comes as it rolls, and how far it is to it
    const pushed = (far: (b: Ball) => number): number => Math.min(...trip.balls.filter((b) => !b.foe && isThere(b)).map((b) => 1.5 * Math.min(...[0, 0.3, 0.6, 0.9, 1.2, 1.44].map((s) => far({ ...b, x: b.x + b.vx * s, y: b.y + b.vy * s }) + s * 3)) + 0.4 * hypot(b.x - x, b.y - y)), 400);
    const { colossus } = trip, shells = world.trip!.colossus ? laidIn(world.map, world.sky).needs - trip.got.length : 0;
    if (colossus && shells) return 500 * shells + pushed((b) => hypot(b.x - colossus.x, b.y - colossus.y));
    if (this.switches.length && !trip.open) return 500 + this.switches.reduce((sum, s, i) => sum + (trip.pressed[i] ? 0 : 200 + pushed((b) => s.grid.from(b.x, b.y))), 0);
    const missing = this.fragments.filter((_, i) => !trip.got.includes(i));
    // The shortest way over all that are missing
    const over = (at: Spot, left: typeof missing): number => (left.length ? Math.min(...left.map((f) => f.grid.from(at.x, at.y) + over(f, left.filter((o) => o !== f)))) : this.goal.from(at.x, at.y));
    // Somebody who winds up a mark gets nearer to all that comes after it
    if (missing.length) return over({ x, y }, missing) - 30 * Math.max(0, ...trip.wound.map((w) => w % 1));
    const { door } = this, far = this.goal.from(x, y);
    if (!door || door.shut.from(x, y) < 390) return far;
    return trip.open ? far : door.lever.from(x, y) + this.goal.from(door.x, door.y) + 20;
  }
}

/** presses: in which steps. dashes: how many of them were one. holds: how often it held on. */
export interface Way { world: World; presses: number[]; dashes: number; holds: number }
export const copyOf = (w: World): World => ({ ...w, planets: w.planets.map((p) => ({ ...p })), stars: w.stars.map((s) => ({ ...s })), spheres: w.spheres, trip: { ...w.trip! } });
export const firstWay = (id: string, sky: Sky): Way => ({ world: createVoyage(id, [0], 1, sky), presses: [], dashes: 0, holds: 0 });

export const pressesOf = (way: Way): number => way.presses.length;

/** What may be tried. hold: also later, not only at the beginning. dash: at all. */
export interface May { hold: boolean; dash: boolean }
const EVERY = 4;
const star = (w: World): Star => w.stars[0]!;
function after(way: Way, press: boolean, steps: number): Way | null {
  const next: Way = { ...way, world: copyOf(way.world) }, events: Happening[] = [];
  for (let i = 0; i < steps && !next.world.over; i++) stepVoyage(next.world, press && !i ? [0] : [], events);
  if (next.world.over && next.world.reached === NOBODY) return null;
  if (press) { next.presses = [...way.presses, way.world.tick + 1]; next.dashes += Number(events.some((e) => e.type === 'dash')); next.holds += Number(events.some((e) => e.type === 'hold')); }
  return next;
}
/** What a press would be right now. null: nothing that helps. */
const wouldBe = (w: World): 'release' | 'hold' | 'dash' | null => { const s = star(w); return s.hold !== NOBODY ? 'release' : fieldAt(w.planets, s.x, s.y) !== NOBODY ? 'hold' : s.dash || s.rest ? null : 'dash'; };
function keyOf(w: World): string {
  const s = star(w), { lit, open, got, woken, wound, balls, pressed, held } = w.trip!, trip = `${balls.map((b) => `${Math.round(b.x / 2)}.${Math.round(b.y / 2)}.${Math.round(hypot(b.vx, b.vy) / 12)}`).join()} ${pressed.map((p) => Number(p > 0)).join('')} ${Math.round((held[0] ?? 0) * 5)} ${wound.map((x) => Math.ceil(x * 6)).join('')} ${lit} ${open > 0} ${got.join()} ${Math.round(woken / 30)}`;
  if (s.hold !== NOBODY) return `${trip} ${s.hold} ${s.spin} ${Math.round(s.angle * 7) % 44} ${Math.round(s.radius / 1.5)} ${Math.ceil(s.rest / 20)}`;
  return `${trip} ${Math.round(s.x / 1.5)} ${Math.round(s.y / 1.5)} ${Math.round(Math.atan2(s.dy, s.dx) * 5)} ${Math.ceil(s.dash / 5)} ${Math.ceil(s.rest / 20)}`;
}
/** All that is worth going on with after so many steps, or the first that has got there */
export function search(from: Way, ways: Ways, { steps, keep, may }: { steps: number; keep: number; may: May }): { found: Way | null; left: Way[] } {
  let all = [from];
  const end = from.world.tick + steps;
  while (all.length && all[0]!.world.tick < end) {
    const seen = new Map<string, Way>();
    for (const way of all) {
      const kind = wouldBe(way.world), press = kind === 'release' || (kind === 'hold' && may.hold) || (kind === 'dash' && may.dash);
      for (const p of press ? [false, true] : [false]) {
        const next = after(way, p, EVERY);
        if (!next) continue;
        if (next.world.reached !== NOBODY) return { found: next, left: [] };
        const key = keyOf(next.world), old = seen.get(key);
        if (!old || next.presses.length < old.presses.length) seen.set(key, next);
      }
    }
    all = [...seen.values()];
    if (all.length > keep) all = all.map((w) => ({ w, far: worth(w, ways) })).sort((a, b) => a.far - b.far).slice(0, keep).map(({ w }) => w);
  }
  return { found: null, left: all };
}
/** The less the better: how far it is. On a circle one is safe for the moment, and can go on to every side. */
export function worth({ world }: Way, ways: Ways): number { const s = star(world), p = s.hold === NOBODY ? null : world.planets[s.hold]!; return p ? ways.from(p.x, p.y, world) - s.radius * 0.5 : ways.from(s.x, s.y, world); }

/** With exactly these presses: after how many steps it is through, or NOBODY */
export function replay(id: string, sky: Sky, presses: readonly number[]): number {
  const world = createVoyage(id, [0], 1, sky), events: Happening[] = [], last = (presses.at(-1) ?? 0) + 1200;
  while (!world.over && world.tick < last) stepVoyage(world, presses.includes(world.tick + 1) ? [0] : [], events);
  return world.reached === NOBODY ? NOBODY : world.tick;
}
