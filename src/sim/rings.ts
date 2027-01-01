/** Rings turn up by chance, where nobody has an advantage, are used once and are gone. */
import { hypot } from './math.ts';
import { placeOf, planIn, planOf } from './maps.ts';
import { MOUTH, RATE, RING } from './numbers.ts';
import { between, whole, type Rng } from './rng.ts';
import { NOBODY, type Happening, type Ring, type Star, type World } from './types.ts';

/** Steps until the next one begins to draw itself */
export const pauseOf = (rng: Rng, first = false): number => { const [from, to] = first ? RING.first : RING.again; return from + whole(rng, to - from + 1); };

/** No field is there, and no planet comes by for as long as the ring could stay */
function isFree(world: World, x: number, y: number): boolean {
  if (world.planets.some((p) => hypot(p.x - x, p.y - y) < p.field + RING.beside)) return false;
  if (world.mouths?.some((m) => hypot(m.x - x, m.y - y) < MOUTH.size + RING.size + RING.beside)) return false;
  const plans = planIn(world.map, world.sky);
  for (let tick = 0; tick <= RING.draw + RING.stay; tick += RATE / 2) for (const plan of plans) {
    if (!plan.path) continue;
    const at = placeOf(plan, world.tick + tick);
    if (hypot(at.x - x, at.y - y) < plan.size + RING.size + RING.beside) return false;
  }
  return true;
}

/** Of some free places the one that is the best race: about a second to go for the nearest star, and not much more for the next. null: this time there is none. */
export function ringPlace(world: World): { x: number; y: number } | null {
  const { rng } = world, alive = world.stars.filter((s) => s.out === NOBODY);
  let best: { x: number; y: number } | null = null, least = Infinity, found = 0;
  for (let tries = 0; tries < 60 && found < 6; tries++) {
    const x = between(rng, RING.edge, world.sky.width - RING.edge), y = between(rng, RING.edge, world.sky.height - RING.edge);
    if (world.rings.some((r) => hypot(r.x - x, r.y - y) < RING.apart) || (world.lastRing && hypot(world.lastRing.x - x, world.lastRing.y - y) < RING.apart)) continue;
    const ways = alive.map((s) => hypot(s.x - x, s.y - y)).sort((a, b) => a - b), near = ways[0] ?? RING.way;
    if (near < RING.room || !isFree(world, x, y)) continue;
    found++;
    const unfair = Math.abs(near - RING.way) + 1.5 * ((ways[1] ?? near) - near);
    if (unfair < least) { least = unfair; best = { x, y }; }
  }
  return best;
}

export function stepRings(world: World, alive: readonly Star[], events: Happening[]): void {
  for (const ring of world.rings) {
    if (ring.draw) { if (--ring.draw === 0) events.push({ type: 'whole', ring: ring.id }); continue; }
    ring.stay--;
    const by = alive.find((s) => s.out === NOBODY && hypot(s.x - ring.x, s.y - ring.y) < RING.size);
    if (!by) continue;
    ring.stay = 0;
    world.waves.push({ id: world.next++, x: ring.x, y: ring.y, radius: RING.size, owner: by.id, from: NOBODY });
    events.push({ type: 'ring', star: by.id, ring: ring.id, x: ring.x, y: ring.y });
  }
  world.rings = world.rings.filter((r) => r.draw || r.stay > 0);
  if (world.rings.length >= planOf(world.map).rings || --world.nextRing > 0) return;
  const at = ringPlace(world);
  // Nowhere a good place: a little later the stars are somewhere else
  if (!at) { world.nextRing = RING.later; return; }
  const ring: Ring = { id: world.next++, ...at, draw: RING.draw, stay: RING.stay };
  world.rings.push(ring);
  world.lastRing = at;
  world.nextRing = pauseOf(world.rng);
}
