/**
 * Wormholes. Only whoever flies towards the middle of an end goes in, and comes out on the far side of the other one, as quick as before
 * and in the same direction. So they fly away from it, and nobody falls back in by themselves.
 */
import { hypot } from './math.ts';
import { MOUTH } from './numbers.ts';
import { NOBODY, type Happening, type Mouth, type Sphere, type Star, type World } from './types.ts';

/** Two after each other are the ends of one. dx, dy: of length 1. null: it does not go through. */
export function through(mouths: readonly Mouth[], x: number, y: number, dx: number, dy: number, reach: number = MOUTH.reach): { mouth: number; x: number; y: number } | null {
  for (let i = 0; i < mouths.length; i++) {
    const ox = x - mouths[i]!.x, oy = y - mouths[i]!.y, along = ox * dx + oy * dy;
    if (along >= 0 || ox * ox + oy * oy >= reach * reach) continue;
    const to = mouths[i ^ 1]!;
    return { mouth: i, x: to.x + ox - 2 * along * dx, y: to.y + oy - 2 * along * dy };
  }
  return null;
}

/** Nobody is put out by what they come out into: for a moment nothing hurts them, and a sphere that comes out hurts nobody */
export function passStar({ mouths }: World, star: Star, events: Happening[], reach?: number): void {
  if (star.safe) star.safe--;
  if (!mouths || star.hold !== NOBODY || star.out !== NOBODY) return;
  const to = through(mouths, star.x, star.y, star.dx, star.dy, reach);
  if (!to) return;
  events.push({ type: 'through', star: star.id, mouth: to.mouth, x: star.x, y: star.y, toX: to.x, toY: to.y });
  star.x = to.x; star.y = to.y; star.safe = MOUTH.safe;
}
export function passSphere(mouths: readonly Mouth[], s: Sphere, events: Happening[]): void {
  if (s.coming || s.around !== NOBODY || s.belt !== NOBODY) return;
  const quick = hypot(s.vx, s.vy), to = quick ? through(mouths, s.x, s.y, s.vx / quick, s.vy / quick) : null;
  if (!to) return;
  events.push({ type: 'carried', sphere: s.id, mouth: to.mouth, x: s.x, y: s.y, toX: to.x, toY: to.y });
  s.x = to.x; s.y = to.y;
  if (s.owner !== NOBODY) s.young = Math.max(s.young, MOUTH.safe);
}
