/** Fair starts, drawn anew every round: far from each other, and a field ahead of everybody. */
import { cos, hypot, sin } from './math.ts';
import { MOST_PLAYERS, MOUTH, START, STAR, type Sky } from './numbers.ts';
import { between, shuffled, side, whole } from './rng.ts';
import { NOBODY, type Planet, type Star, type World } from './types.ts';

export interface Spot { x: number; y: number; dx: number; dy: number }

/** Aims past a planet, in the middle between its surface and the edge of its field. null: from here it cannot be reached. */
function aim(x: number, y: number, goal: Planet, way: 1 | -1, now: readonly Planet[], sky: Sky): Spot | null {
  const fits = (to: number): boolean => to >= START.near && to <= START.reach;
  let to = hypot(goal.x - x, goal.y - y) - goal.field;
  if (!fits(to)) return null;
  // Planets that move are somewhere else when one gets there, nearer or farther away
  const then = (q: Planet): Planet => ({ ...q, x: q.x + (q.vx * to) / STAR.speed, y: q.y + (q.vy * to) / STAR.speed });
  for (let i = 0; i < 2; i++) { const q = then(goal); to = hypot(q.x - x, q.y - y) - q.field; }
  if (!fits(to)) return null;
  const planets = now.map(then), p = planets[now.indexOf(goal)]!;
  const far = hypot(p.x - x, p.y - y), past = (p.size + STAR.size + p.field) / 2, nx = (p.x - x) / far, ny = (p.y - y) / far, gx = p.x - ny * past * way - x, gy = p.y + nx * past * way - y, length = hypot(gx, gy), dx = gx / length, dy = gy / length;
  // In the way: another planet, or the edge of the sky before the field begins
  const along = (q: Planet): number => Math.max(0, Math.min(length, (q.x - x) * dx + (q.y - y) * dy));
  const free = planets.every((q) => hypot(x + dx * along(q) - q.x, y + dy * along(q) - q.y) > q.size + STAR.size + 1);
  const inside = p.x - ny * past * way > STAR.size && p.x - ny * past * way < sky.width - STAR.size && p.y + nx * past * way > STAR.size && p.y + nx * past * way < sky.height - STAR.size;
  return free && inside ? { x, y, dx, dy } : null;
}

const least = (spots: readonly Spot[], s: Spot): number => spots.reduce((m, q) => Math.min(m, hypot(q.x - s.x, q.y - s.y)), Infinity);

export function placeStars(world: Pick<World, 'sky' | 'planets' | 'rng' | 'mouths'>, places: readonly number[]): Star[] {
  const { sky, planets, rng, mouths = [] } = world, spots: Spot[] = [], SAMPLES = 260;
  for (let i = 0; i < SAMPLES; i++) {
    const x = between(rng, START.edge, sky.width - START.edge), y = between(rng, START.edge, sky.height - START.edge);
    if (planets.some((p) => hypot(p.x - x, p.y - y) < p.size + STAR.size + 3) || mouths.some((m) => hypot(m.x - x, m.y - y) < MOUTH.start)) continue;
    // The next planet that can be reached, a black hole only if there is no other
    const near = planets.slice().sort((a, b) => Number(a.pull > 0) - Number(b.pull > 0) || hypot(a.x - x, a.y - y) - a.field - hypot(b.x - x, b.y - y) + b.field), way = side(rng);
    for (const p of near) {
      const spot = aim(x, y, p, way, planets, sky) ?? aim(x, y, p, way === 1 ? -1 : 1, planets, sky);
      // Nobody is taken somewhere else before they have pressed once
      if (spot && !mouths.some((m) => { const along = Math.max(0, (m.x - x) * spot.dx + (m.y - y) * spot.dy); return hypot(x + spot.dx * along - m.x, y + spot.dy * along - m.y) < MOUTH.size; })) { spots.push(spot); break; }
    }
  }
  // Somewhere is always a place, even if a map leaves none that is good
  while (spots.length < places.length) spots.push(anywhere(spots.length, sky));
  // Always the one that is farthest from those that are taken. Several beginnings, the best of them counts.
  let best: Spot[] = [], width = -1;
  for (let tries = 0; tries < 8; tries++) {
    const taken = [spots[whole(rng, spots.length)]!];
    let narrowest = Infinity;
    while (taken.length < places.length) {
      let next = spots[0]!, far = -1;
      for (const s of spots) { const d = least(taken, s); if (d > far) { far = d; next = s; } }
      taken.push(next);
      narrowest = Math.min(narrowest, far);
    }
    if (narrowest > width) { width = narrowest; best = taken; }
  }
  const mixed = shuffled(rng, best);
  return places.map((id, i) => ({ id, ...mixed[i]!, hold: NOBODY, radius: 0, angle: 0, spin: 1, dash: 0, rest: 0, out: NOBODY }));
}

function anywhere(i: number, sky: Sky): Spot {
  const angle = (i * Math.PI * 2) / MOST_PLAYERS;
  return { x: sky.width / 2 + cos(angle) * (sky.width / 2 - START.edge), y: sky.height / 2 + sin(angle) * (sky.height / 2 - START.edge), dx: -sin(angle), dy: cos(angle) };
}
