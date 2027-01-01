/**
 * What lies in a level and can be pushed. It lies still until somebody flies into it, rolls, and gets slower. Free balls hurt nobody,
 * hostile ones are as hostile as all others, and only a dash pushes them. They open locks and break the shells of the colossus.
 */
import { FOREVER, type Laid, type Wall } from './levels.ts';
import { hypot } from './math.ts';
import { BALLS, DASH, RATE, SPHERE, STAR } from './numbers.ts';
import { NOBODY, type Ball, type Happening, type Star, type Trip, type World } from './types.ts';
import { nearestOn } from './voyage.ts';
import { letGo } from './world.ts';

/** For one step: a root is the same in every browser, and the 64th one is near enough */
const sixth = (part: number): number => { let p = part; for (let i = 0; i < 6; i++) p = Math.sqrt(p); return p; }, SLOWER = sixth(BALLS.slows), TIRED = sixth(BALLS.tires);
/** As rests: it never comes again */
export const GONE = BALLS.stays + BALLS.fades + 1;
type Spot = { x: number; y: number };

export const ballsOf = ({ level: { balls = [] } }: Laid, places: readonly Spot[]): Ball[] => places.map(({ x, y }, i) => ({ x, y, vx: 0, vy: 0, foe: !!balls[i]!.foe, rests: 0, times: 0, by: 0 }));
/** Whether it is there at all: one that lies somewhere for too long goes and comes again where it was at the beginning */
export const isThere = (b: Ball): boolean => b.rests < BALLS.stays;
/** How much of it is there, 0 to 1 */
export const thereOf = (b: Ball, part = 0): number => (b.rests < 0 ? Math.min(1, 1 + (b.rests + part) / BALLS.fades) : Math.max(0, 1 - Math.max(0, b.rests + part - BALLS.stays) / BALLS.fades));

/** Off something that stands. more: so much quicker than it came. */
function off(b: Ball, x: number, y: number, nx: number, ny: number, more = 1): void {
  b.x = x; b.y = y;
  const into = b.vx * nx + b.vy * ny;
  if (into < 0) { b.vx -= (1 + more) * into * nx; b.vy -= (1 + more) * into * ny; }
}
function against(b: Ball, { planets, sky }: World, walls: readonly Wall[], { cushions }: Laid, events: Happening[]): void {
  const { size } = SPHERE;
  for (const w of walls) { const at = nearestOn(w, b.x, b.y), far = hypot(b.x - at.x, b.y - at.y), least = BALLS.wall + size; if (far < least) { const nx = far ? (b.x - at.x) / far : 1, ny = far ? (b.y - at.y) / far : 0; off(b, at.x + nx * least, at.y + ny * least, nx, ny); } }
  const round = (x: number, y: number, r: number, more: number): boolean => { const far = hypot(b.x - x, b.y - y), least = r + size; if (far >= least) return false; const nx = far ? (b.x - x) / far : 1, ny = far ? (b.y - y) / far : 0; off(b, x + nx * least, y + ny * least, nx, ny, more); return true; };
  for (const p of planets) round(p.x, p.y, p.size, 1);
  cushions.forEach(({ x, y, r }, cushion) => { const hard = hypot(b.vx, b.vy) / BALLS.most; if (round(x, y, r, BALLS.cushion) && hard > 0.15) events.push({ type: 'cushion', star: Math.max(0, b.by - 1), cushion, hard, x: b.x, y: b.y }); });
  // Hostile ones fly out of the sky, and are gone for good
  if (b.foe) { if (b.x < -size || b.y < -size || b.x > sky.width + size || b.y > sky.height + size) b.rests = GONE; return; }
  if (b.x < size) off(b, size, b.y, 1, 0);
  if (b.x > sky.width - size) off(b, sky.width - size, b.y, -1, 0);
  if (b.y < size) off(b, b.x, size, 0, 1);
  if (b.y > sky.height - size) off(b, b.x, sky.height - size, 0, -1);
}
/** Two swap what they have of their way towards each other */
function meet(a: Ball, b: Ball, events: Happening[]): void {
  const x = b.x - a.x, y = b.y - a.y, far = hypot(x, y), least = 2 * SPHERE.size;
  if (far >= least) return;
  const nx = far ? x / far : 1, ny = far ? y / far : 0, apart = (least - far) / 2, ofA = a.vx * nx + a.vy * ny, ofB = b.vx * nx + b.vy * ny;
  a.x -= nx * apart; a.y -= ny * apart; b.x += nx * apart; b.y += ny * apart;
  if (ofA <= ofB) return;
  a.vx += nx * (ofB - ofA); a.vy += ny * (ofB - ofA); b.vx += nx * (ofA - ofB); b.vy += ny * (ofA - ofB);
  a.by ||= b.by; b.by ||= a.by;
  const hard = Math.min(1, (ofA - ofB) / BALLS.most);
  if (hard > 0.12) events.push({ type: 'meet', star: Math.max(0, a.by - 1), hard, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
}
/** Somebody flies into it: both fly off, and whoever holds on loses it */
function hit(world: World, star: Star, b: Ball, i: number, events: Happening[]): void {
  const x = b.x - star.x, y = b.y - star.y, far = hypot(x, y), least = STAR.size + SPHERE.size;
  if (far >= least) return;
  const nx = far ? x / far : 1, ny = far ? y / far : 0, p = star.hold === NOBODY ? null : world.planets[star.hold]!, out = p && (hypot(star.x - p.x, star.y - p.y) || 1);
  const dx = p ? (-(star.y - p.y) / out!) * star.spin : star.dx, dy = p ? ((star.x - p.x) / out!) * star.spin : star.dy, into = dx * nx + dy * ny, quick = STAR.speed * (star.dash ? DASH.speed : 1);
  b.x = star.x + nx * least; b.y = star.y + ny * least; b.by = star.id + 1;
  const was = b.vx * nx + b.vy * ny, to = Math.max(was, b.foe && into > 0 ? into * BALLS.flees : Math.min(BALLS.most, into * quick * BALLS.push));
  b.vx += nx * (to - was); b.vy += ny * (to - was);
  if (into <= 0) return;
  if (p) letGo(world, star);
  // A dash goes on through all of them, and clears the way
  const turns = star.dash ? 0 : Math.max(0, star.dx * nx + star.dy * ny);
  star.dx -= 2 * turns * nx; star.dy -= 2 * turns * ny;
  // Whoever goes on through it touches it again and again
  if (to > was + 5) events.push({ type: 'push', star: star.id, sphere: i, x: star.x + x / 2, y: star.y + y / 2 });
}

/** One step of all of them, and what they do to locks and to the colossus. walls: all that stop a ball. */
export function roll(world: World, trip: Trip, laid: Laid, walls: readonly Wall[], first: number, alive: readonly Star[], events: Happening[]): void {
  if (!trip.balls.length) return;
  const all = trip.balls.map((b) => ({ ...b })), { places, switches, level: { lock } } = laid;
  all.forEach((b, i) => {
    if (b.rests === GONE) return;
    if (b.rests < 0) b.rests++;
    // Gone, and here again where it was
    if (b.rests >= BALLS.stays + BALLS.fades) { const { x, y } = places[i]!; Object.assign(b, { x, y, vx: 0, vy: 0, rests: -BALLS.fades, times: b.times + 1, by: 0 }); return; }
    if (!isThere(b)) { b.rests++; return; }
    b.x += b.vx / RATE; b.y += b.vy / RATE; b.vx *= b.foe ? TIRED : SLOWER; b.vy *= b.foe ? TIRED : SLOWER;
    if (hypot(b.vx, b.vy) < BALLS.still) { b.vx = b.vy = 0; }
    if (!b.foe && b.rests >= 0) b.rests = b.vx || b.vy || hypot(b.x - places[i]!.x, b.y - places[i]!.y) < 0.5 ? 0 : b.rests + 1;
    against(b, world, walls, laid, events);
  });
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (isThere(all[i]!) && isThere(all[j]!)) meet(all[i]!, all[j]!, events);
  for (const star of alive) if (star.out === NOBODY) all.forEach((b, i) => { if (isThere(b) && (!b.foe || star.dash || star.safe)) hit(world, star, b, first + i, events); });
  if (lock) {
    const before = trip.open;
    for (const { x, y } of switches) for (const b of all) if (!b.foe && isThere(b) && b.rests >= 0 && hypot(b.x - x, b.y - y) < BALLS.pocket) { b.vx = b.vx * 0.88 + (x - b.x) * 0.6; b.vy = b.vy * 0.88 + (y - b.y) * 0.6; b.rests = 0; }
    trip.pressed = trip.pressed.map((left, i) => {
      const { x, y } = switches[i]!, by = all.find((b) => !b.foe && isThere(b) && hypot(b.x - x, b.y - y) < BALLS.switch);
      if (!by) return Math.max(0, left - 1);
      // For good it stays there, and otherwise it goes and comes again where it was
      if (lock.stays < FOREVER) by.rests = BALLS.stays;
      if (!left && trip.pressed.every((p, k) => k === i || p)) events.push({ type: 'open', star: Math.max(0, by.by - 1), x, y });
      return lock.stays * RATE;
    });
    trip.open = Math.min(...trip.pressed);
    if (!trip.open && before) trip.pressed = trip.pressed.map(() => 0);
  }
  if (trip.colossus && trip.got.length < laid.needs) {
    const big = trip.colossus, least = BALLS.colossus[trip.got.length]! + SPHERE.size;
    for (const b of all) {
      const far = hypot(b.x - big.x, b.y - big.y);
      if (!isThere(b) || far >= least) continue;
      const nx = (b.x - big.x) / (far || 1), ny = (b.y - big.y) / (far || 1), into = -(b.vx * nx + b.vy * ny);
      off(b, big.x + nx * least, big.y + ny * least, nx, ny);
      if (into < BALLS.breaks || big.stunned) continue;
      trip.got = [...trip.got, trip.got.length];
      trip.colossus = { ...big, stunned: BALLS.stuns, dx: -nx, dy: -ny };
      events.push({ type: 'fragment', star: Math.max(0, b.by - 1), x: b.x, y: b.y, left: laid.needs - trip.got.length });
      break;
    }
  }
  trip.balls = all;
}
/** It goes slowly after whoever is nearest. Just hit, it is thrown back first. */
export function stalks({ sky }: World, trip: Trip, { level: { colossus }, needs }: Laid, alive: readonly Star[]): void {
  const big = trip.colossus;
  if (!colossus || !big || trip.woken === NOBODY || trip.got.length === needs) return;
  const { stunned } = big, size = BALLS.colossus[trip.got.length]!;
  if (stunned) { const way = (BALLS.thrown * stunned) / BALLS.stuns / RATE; trip.colossus = { ...big, x: Math.min(sky.width - size, Math.max(size, big.x + big.dx * way)), y: Math.min(sky.height - size, Math.max(size, big.y + big.dy * way)), stunned: stunned - 1 }; return; }
  const far = (s: Star): number => hypot(s.x - big.x, s.y - big.y), prey = alive.filter((s) => s.out === NOBODY).reduce<Star | null>((best, s) => (!best || far(s) < far(best) ? s : best), null), way = colossus.speeds[trip.got.length]! / RATE;
  if (prey && far(prey) > way) trip.colossus = { ...big, x: big.x + ((prey.x - big.x) * way) / far(prey), y: big.y + ((prey.y - big.y) * way) / far(prey) };
}
