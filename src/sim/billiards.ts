/**
 * The harder mode: everything bounces off everything. Spheres are equal balls, a comet flies on as quick as ever and only its way changes.
 * What is dangerous stays so: nobody bounces off it, unless they dash. Everything is looked at once in a step, so nothing goes on forever:
 * what still touches afterwards is moved apart a little more in the next one.
 */
import { hypot } from './math.ts';
import { BILLIARDS, DASH, SPHERE, STAR } from './numbers.ts';
import { NOBODY, type Happening, type Sphere, type Star, type World } from './types.ts';
import { letGo } from './world.ts';

const isBound = (s: Sphere): boolean => s.around !== NOBODY || s.belt !== NOBODY;
const keepIn = (o: { x: number; y: number }, { sky }: World, size: number): void => { o.x = Math.min(sky.width - size, Math.max(size, o.x)); o.y = Math.min(sky.height - size, Math.max(size, o.y)); };

/** Two balls swap what they have of their flight towards each other. One that is bound keeps its way, and the other one flies off. */
function ball(world: World, a: Sphere, b: Sphere): void {
  const least = 2 * SPHERE.size, x = b.x - a.x, y = b.y - a.y;
  if (x >= least || x <= -least || y >= least || y <= -least || x * x + y * y >= least * least) return;
  const boundA = isBound(a), boundB = isBound(b);
  if (boundA && boundB) return;
  const far = hypot(x, y), nx = far ? x / far : 1, ny = far ? y / far : 0, apart = least - far, ofA = a.vx * nx + a.vy * ny, ofB = b.vx * nx + b.vy * ny;
  const move = (s: Sphere, by: number, to: number, was: number): void => { s.x += nx * by; s.y += ny * by; s.vx += nx * (to - was); s.vy += ny * (to - was); keepIn(s, world, SPHERE.size); };
  if (boundA) { move(b, apart, Math.max(ofB, Math.abs(ofB)), ofB); return; }
  if (boundB) { move(a, -apart, Math.min(ofA, -Math.abs(ofA)), ofA); return; }
  const meet = ofA > ofB;
  move(a, -apart / 2, meet ? ofB : ofA, ofA);
  move(b, apart / 2, meet ? ofA : ofB, ofB);
}

/** A comet and a sphere that does nothing to it. Whoever holds on loses it by that, and flies off. Returns whether the comet flies another way now. */
function push(world: World, star: Star, s: Sphere): boolean | null {
  const least = STAR.size + SPHERE.size, x = s.x - star.x, y = s.y - star.y;
  if (x * x + y * y >= least * least) return null;
  const far = hypot(x, y), nx = far ? x / far : 1, ny = far ? y / far : 0, apart = least - far, quick = STAR.speed * (star.dash ? DASH.speed : 1);
  const p = star.hold === NOBODY ? null : world.planets[star.hold]!, out = p && (hypot(star.x - p.x, star.y - p.y) || 1);
  // In a field it flies along its circle
  const dx = p ? (-(star.y - p.y) / out!) * star.spin : star.dx, dy = p ? ((star.x - p.x) / out!) * star.spin : star.dy, into = dx * nx + dy * ny;
  if (!isBound(s)) {
    const was = s.vx * nx + s.vy * ny, to = Math.max(Math.abs(was), Math.min(BILLIARDS.most, into * quick * BILLIARDS.push));
    s.vx += nx * (to - was); s.vy += ny * (to - was);
    s.x += nx * apart; s.y += ny * apart;
    keepIn(s, world, SPHERE.size);
  }
  if (p && into > 0) letGo(world, star);
  if (isBound(s) && star.hold === NOBODY) { star.x -= nx * apart; star.y -= ny * apart; keepIn(star, world, STAR.size); }
  if (into <= 0) return false;
  // What it flew into, a planet that moves may have changed that
  const against = Math.max(0, star.dx * nx + star.dy * ny);
  star.dx -= 2 * against * nx; star.dy -= 2 * against * ny;
  return true;
}

/** Whether somebody flies into it instead of bouncing off */
export const isDeadly = (s: Pick<Sphere, 'owner' | 'young'>, star: Pick<Star, 'id' | 'dash' | 'safe'>, isIn: (place: number) => boolean): boolean => s.owner !== NOBODY && s.owner !== star.id && !s.young && !star.dash && !star.safe && isIn(s.owner);

export function stepBalls(world: World, events: Happening[]): void {
  const { spheres } = world, alive = world.stars.filter((s) => s.out === NOBODY), isIn = (place: number): boolean => alive.some((s) => s.id === place);
  for (let i = 0; i < spheres.length; i++) {
    const a = spheres[i]!;
    if (a.coming) continue;
    for (let j = i + 1; j < spheres.length; j++) if (!spheres[j]!.coming) ball(world, a, spheres[j]!);
  }
  for (const star of alive) {
    let turns = 0;
    for (const s of spheres) {
      if (s.coming || turns >= BILLIARDS.turns || isDeadly(s, star, isIn)) continue;
      const turned = push(world, star, s);
      if (turned) { turns++; events.push({ type: 'push', star: star.id, sphere: s.id, x: (star.x + s.x) / 2, y: (star.y + s.y) / 2 }); }
    }
  }
  // Whoever is pushed from two sides or gets what another one had
  for (const s of spheres) { const quick = hypot(s.vx, s.vy); if (quick > BILLIARDS.most) { s.vx *= BILLIARDS.most / quick; s.vy *= BILLIARDS.most / quick; } }
}
/** For one step: the 64th root is near enough to 60 a second, and roots are the same in every browser */
const SLOWER = Math.sqrt(Math.sqrt(Math.sqrt(Math.sqrt(Math.sqrt(Math.sqrt(BILLIARDS.slows))))));
/** What was pushed slows down until it drifts like the others. Nothing may lie still either: two that have met can be slow, and get quicker little by little. */
export function calm(s: Sphere): void {
  const quick = hypot(s.vx, s.vy), { slow, quick: most } = SPHERE;
  if (quick >= slow && quick <= most) return;
  if (quick < 0.1) { s.vx += 0.1; return; }
  const by = quick > most ? (most * 0.9 + (quick - most * 0.9) * SLOWER) / quick : BILLIARDS.wakes;
  s.vx *= by; s.vy *= by;
}
