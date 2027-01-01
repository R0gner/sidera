/**
 * The voyage: together from one side of the sky to the goal on the other, and one is enough. The button does what it always does. All
 * spheres are hostile, nobody collects any, and a dash protects as always. Nothing of this runs in the other modes.
 */
import { laidIn, LEVELS, type Laid, type Wall } from './levels.ts';
import { planIn } from './maps.ts';
import { cos, hypot, sin } from './math.ts';
import { RATE, SKY, SPHERE, STAR, VOYAGE, type Sky } from './numbers.ts';
import { createRng } from './rng.ts';
import { FOE, NOBODY, type Happening, type Sphere, type Star, type World } from './types.ts';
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

/** Everybody already circles around the first planet, with the same room between all of them: nothing happens until somebody lets go */
export function createVoyage(id: string, places: readonly number[], seed: number, sky: Sky = SKY): World {
  const { level } = laidIn(id, sky), plans = planIn(level.id, sky), { radius, spin } = level.start;
  const planets = plans.map((p) => ({ x: p.x, y: p.y, size: p.size, field: p.field, pull: p.pull ?? 0, vx: 0, vy: 0 }));
  moved(planets, plans, 0);
  const home = planets[0]!;
  const stars = places.map((place, i): Star => {
    // Nobody begins right at the side, where their name would lie upon somebody else
    const angle = Math.PI + ((i + (places.length > 1 ? 0.5 : 0)) * Math.PI * 2) / places.length;
    return { id: place, x: home.x + cos(angle) * radius, y: home.y + sin(angle) * radius, dx: -sin(angle) * spin, dy: cos(angle) * spin, hold: 0, radius, angle, spin, dash: 0, rest: 0, out: NOBODY };
  });
  return { map: level.id, mode: 'voyage', sky: { ...sky }, tick: 0, rng: createRng(seed), planets, stars, spheres: streaming(level.id, sky, 0), rings: [], waves: [], nextRing: Infinity, lastRing: null, next: 0, over: false, reached: NOBODY };
}

/** The place on a wall that is nearest */
export function nearestOn({ x0, y0, x1, y1 }: Wall, x: number, y: number): { x: number; y: number } {
  const wide = x1 - x0, high = y1 - y0, part = Math.min(1, Math.max(0, ((x - x0) * wide + (y - y0) * high) / (wide * wide + high * high || 1)));
  return { x: x0 + wide * part, y: y0 + high * part };
}
/** What of the walls a comet at this place touches: where it has to be instead, and away from what. null: nothing. */
export function wallAt(world: World, x: number, y: number): { x: number; y: number; nx: number; ny: number } | null {
  const least = VOYAGE.wall + STAR.size;
  for (const wall of laidIn(world.map, world.sky).walls) {
    const at = nearestOn(wall, x, y), far = hypot(x - at.x, y - at.y);
    if (far >= least) continue;
    const nx = far ? (x - at.x) / far : 1, ny = far ? (y - at.y) / far : 0;
    return { x: at.x + nx * least, y: at.y + ny * least, nx, ny };
  }
  return null;
}

export function stepVoyage(world: World, pressed: readonly number[], events: Happening[]): void {
  world.tick++;
  const alive = world.stars.filter((s) => s.out === NOBODY), { goal } = laidIn(world.map, world.sky);
  moved(world.planets, planIn(world.map, world.sky), world.tick);
  for (const star of alive) if (pressed.includes(star.id)) press(world, star, events);
  for (const star of alive) { if (star.hold !== NOBODY) circle(world, star, events); else fly(world, star, events); rested(star); }
  for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) if (alive[i]!.out === NOBODY && alive[j]!.out === NOBODY) bump(world, alive[i]!, alive[j]!, events);
  world.spheres = streaming(world.map, world.sky, world.tick);
  if (world.over) return;
  // Whoever is through is through, also if something touches them in the same step
  const first = alive.find((s) => s.out === NOBODY && hypot(s.x - goal.x, s.y - goal.y) < VOYAGE.goal);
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
