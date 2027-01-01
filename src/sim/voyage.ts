/**
 * The voyage: together from one side of the sky to the goal on the other, and one is enough. The button does what it always does. All
 * spheres are hostile, nobody collects any, and a dash protects as always. Nothing of this runs in the other modes.
 */
import { laidIn, LEVELS, type Laid, type Wall } from './levels.ts';
import { planIn } from './maps.ts';
import { cos, hypot, sin } from './math.ts';
import { RATE, SKY, SPHERE, STAR, VOYAGE, type Sky } from './numbers.ts';
import { createRng } from './rng.ts';
import { FOE, NOBODY, type Happening, type Planet, type Sphere, type Star, type Trip, type World } from './types.ts';
import { bump, circle, fly, goOut, moved, press, rested } from './world.ts';

/** Where all hostile spheres of the streams are in this step. One that begins again is another one. */
let last: { laid: Laid; tick: number; spheres: Sphere[] } | null = null;
function streaming(id: string, sky: Sky, tick: number): Sphere[] {
  const laid = laidIn(id, sky);
  // The search for a way looks at the same step again and again
  if (last?.laid !== laid || last.tick !== tick) last = { laid, tick, spheres: spheresOf(laid, tick) };
  return last.spheres;
}
function spheresOf({ streams }: Laid, tick: number): Sphere[] {
  return streams.flatMap((s, i) => s.at.map((at, k): Sphere => {
    const way = s.seconds ? at + tick / (s.seconds * RATE) : at, part = s.seconds ? way % 1 : way, vx = s.seconds && (s.x1 - s.x0) / s.seconds, vy = s.seconds && (s.y1 - s.y0) / s.seconds;
    return { id: 1000 * (i + 1) + k + 100 * (Math.floor(way) % 9), owner: FOE, x: s.x0 + (s.x1 - s.x0) * part, y: s.y0 + (s.y1 - s.y0) * part, vx, vy, around: NOBODY, radius: 0, angle: 0, spin: 1, belt: NOBODY, young: 0, coming: true };
  }));
}

/** They circle around this planet, with the same room between all of them */
const ringOf = (planet: Planet, hold: number, places: readonly number[], radius: number, spin: 1 | -1): Star[] => places.map((id, i) => {
  // Nobody begins right at the side, where their name would lie upon somebody else
  const angle = Math.PI + ((i + (places.length > 1 ? 0.5 : 0)) * Math.PI * 2) / places.length;
  return { id, x: planet.x + cos(angle) * radius, y: planet.y + sin(angle) * radius, dx: -sin(angle) * spin, dy: cos(angle) * spin, hold, radius, angle, spin, dash: 0, rest: 0, out: NOBODY };
});
const ball = (id: number, x: number, y: number, vx = 0): Sphere => ({ id, owner: FOE, x, y, vx, vy: 0, around: NOBODY, radius: 0, angle: 0, spin: 1, belt: NOBODY, young: 0, coming: true });
/** Where its first row waits, rows one behind the other, so deep that no dash leads through, and how far apart */
const STORM = { from: 1, rows: 6, apart: 4.6 } as const;
/** The id of the sphere that hunts */
export const HUNTER = 1;
/** Those of the streams, whoever hunts, and the storm */
function hostile(id: string, sky: Sky, tick: number, { woken, hunter }: Trip): Sphere[] {
  const spheres = streaming(id, sky, tick), { storm } = laidIn(id, sky).level;
  if (!hunter && !storm) return spheres;
  const all = spheres.slice();
  if (hunter) all.push(ball(HUNTER, hunter.x, hunter.y));
  if (storm) {
    // Everybody sees it before it comes
    const on = woken === NOBODY ? 0 : Math.max(0, (tick - woken) / RATE - storm.waits), grows = storm.speed / storm.quicker, speed = Math.min(on, grows) * storm.quicker;
    const front = STORM.from + (speed * Math.min(on, grows)) / 2 + storm.speed * Math.max(0, on - grows), many = Math.ceil(sky.height / STORM.apart);
    for (let row = 0; row < STORM.rows; row++) for (let i = 0; i <= many - (row % 2); i++) { const x = front - row * STORM.apart; if (x > -3 && x < sky.width + 3) all.push(ball(10_000 + row * 100 + i, x, ((i + (row % 2) / 2) * sky.height) / many, speed)); }
  }
  return all;
}

/** Everybody already circles around the first planet, with the same room between all of them: nothing happens until somebody lets go */
/** lit: the beacon of this level was reached in a try before, so it begins there */
export function createVoyage(id: string, places: readonly number[], seed: number, sky: Sky = SKY, lit = false): World {
  const { level } = laidIn(id, sky), plans = planIn(level.id, sky), { radius, spin } = level.start;
  const planets = plans.map((p) => ({ x: p.x, y: p.y, size: p.size, field: p.field, pull: p.pull ?? 0, vx: 0, vy: 0 }));
  moved(planets, plans, 0);
  const home = (lit && level.beacon) || 0, trip: Trip = { lit, open: 0, got: [], woken: NOBODY, hunter: level.hunter ? { x: (level.hunter.x * sky.width) / SKY.width, y: (level.hunter.y * sky.height) / SKY.height } : null, far: home };
  const stars = ringOf(planets[home]!, home, places, radius, spin);
  return { map: level.id, mode: 'voyage', sky: { ...sky }, tick: 0, rng: createRng(seed), planets, stars, spheres: hostile(level.id, sky, 0, trip), trip, rings: [], waves: [], nextRing: Infinity, lastRing: null, next: 0, over: false, reached: NOBODY };
}

/** The place on a wall that is nearest */
export function nearestOn({ x0, y0, x1, y1 }: Wall, x: number, y: number): { x: number; y: number } {
  const wide = x1 - x0, high = y1 - y0, part = Math.min(1, Math.max(0, ((x - x0) * wide + (y - y0) * high) / (wide * wide + high * high || 1)));
  return { x: x0 + wide * part, y: y0 + high * part };
}
/** What of the walls a comet at this place touches: where it has to be instead, and away from what. null: nothing. */
export function wallAt(world: World, x: number, y: number): { x: number; y: number; nx: number; ny: number } | null {
  const least = VOYAGE.wall + STAR.size;
  const { walls, shut } = laidIn(world.map, world.sky);
  for (const wall of world.trip!.open ? walls : shut) {
    const at = nearestOn(wall, x, y), far = hypot(x - at.x, y - at.y);
    if (far >= least) continue;
    const nx = far ? (x - at.x) / far : 1, ny = far ? (y - at.y) / far : 0;
    return { x: at.x + nx * least, y: at.y + ny * least, nx, ny };
  }
  return null;
}

/** What a level has of its own: whoever comes to it changes it */
function happens(world: World, trip: Trip, alive: readonly Star[], events: Happening[]): void {
  const { level, fragments } = laidIn(world.map, world.sky), { beacon, barrier, hunter } = level;
  const on = (planet: number): Star | undefined => alive.find((s) => s.out === NOBODY && s.hold === planet);
  trip.far = alive.reduce((far, s) => (s.out === NOBODY ? Math.max(far, s.hold) : far), trip.far);
  if (barrier) {
    const by = on(barrier.planet), { x, y } = world.planets[barrier.planet]!;
    if (by && !trip.open) events.push({ type: 'open', star: by.id, x, y });
    trip.open = by ? barrier.stays * RATE : Math.max(0, trip.open - 1);
  }
  const first = beacon === undefined || trip.lit ? undefined : on(beacon);
  if (first) {
    const planet = world.planets[beacon!]!, out = world.stars.filter((s) => s.out !== NOBODY), { radius, spin } = level.start;
    trip.lit = true;
    events.push({ type: 'beacon', star: first.id, x: planet.x, y: planet.y });
    // They come back on the other side of whoever has done it
    ringOf(planet, beacon!, out.map((s) => s.id), radius, spin).forEach((s, i) => Object.assign(out[i]!, s));
  }
  fragments.forEach((f, i) => {
    const by = trip.got.includes(i) ? undefined : alive.find((s) => s.out === NOBODY && hypot(s.x - f.x, s.y - f.y) < VOYAGE.fragment);
    if (!by) return;
    trip.got = [...trip.got, i];
    events.push({ type: 'fragment', star: by.id, x: f.x, y: f.y, left: fragments.length - trip.got.length });
  });
  if (hunter && trip.hunter && trip.woken !== NOBODY) {
    const at = trip.hunter, far = (s: Star): number => hypot(s.x - at.x, s.y - at.y), prey = alive.filter((s) => s.out === NOBODY).reduce<Star | null>((best, s) => (!best || far(s) < far(best) ? s : best), null), way = hunter.speed / RATE;
    if (prey && far(prey) > way) trip.hunter = { x: at.x + ((prey.x - at.x) * way) / far(prey), y: at.y + ((prey.y - at.y) * way) / far(prey) };
  }
}

export function stepVoyage(world: World, pressed: readonly number[], events: Happening[]): void {
  world.tick++;
  const alive = world.stars.filter((s) => s.out === NOBODY), { goal } = laidIn(world.map, world.sky);
  moved(world.planets, planIn(world.map, world.sky), world.tick);
  for (const star of alive) if (pressed.includes(star.id)) press(world, star, events);
  for (const star of alive) { if (star.hold !== NOBODY) circle(world, star, events); else fly(world, star, events); rested(star); }
  for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) if (alive[i]!.out === NOBODY && alive[j]!.out === NOBODY) bump(world, alive[i]!, alive[j]!, events);
  const trip = world.trip!;
  if (trip.woken === NOBODY && events.some((e) => e.type === 'release')) trip.woken = world.tick;
  if (!world.over) happens(world, trip, alive, events);
  world.spheres = hostile(world.map, world.sky, world.tick, trip);
  if (world.over) return;
  // Whoever is through is through, also if something touches them in the same step
  const isOpen = trip.got.length === laidIn(world.map, world.sky).fragments.length, first = alive.find((s) => isOpen && s.out === NOBODY && hypot(s.x - goal.x, s.y - goal.y) < VOYAGE.goal);
  if (first) {
    world.over = true; world.reached = first.id;
    events.push({ type: 'reach', star: first.id, x: goal.x, y: goal.y });
    return;
  }
  const both = (STAR.size + SPHERE.size) * SPHERE.kill;
  for (const star of alive) if (star.out === NOBODY && !star.dash && world.spheres.some((s) => hypot(s.x - star.x, s.y - star.y) < both)) goOut(world, star, NOBODY, events);
  world.over = alive.every((s) => s.out !== NOBODY);
}
export const FIRST_LEVEL = LEVELS[0]!.id;
