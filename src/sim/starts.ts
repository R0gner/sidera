/** Fair starts, drawn anew every round: far from each other, no ring next to them, and a field ahead of everybody. */
import { cos, hypot, sin } from './math.ts';
import { MOST_PLAYERS, SKY, START, STAR } from './numbers.ts';
import { between, shuffled, side, whole } from './rng.ts';
import { NOBODY, type Planet, type Star, type World } from './types.ts';

export interface Spot { x: number; y: number; dx: number; dy: number }

/** Aims past a planet, in the middle between its surface and the edge of its field. null: from here it cannot be reached. */
function aim(x: number, y: number, p: Planet, way: 1 | -1, planets: readonly Planet[]): Spot | null {
  const far = hypot(p.x - x, p.y - y), past = (p.size + STAR.size + p.field) / 2, to = far - p.field;
  if (to < START.near || to > START.reach) return null;
  const nx = (p.x - x) / far, ny = (p.y - y) / far, gx = p.x - ny * past * way - x, gy = p.y + nx * past * way - y, length = hypot(gx, gy), dx = gx / length, dy = gy / length;
  // In the way: another planet, or the edge of the sky before the field begins
  const along = (q: Planet): number => Math.max(0, Math.min(length, (q.x - x) * dx + (q.y - y) * dy));
  const free = planets.every((q) => hypot(x + dx * along(q) - q.x, y + dy * along(q) - q.y) > q.size + STAR.size + 1);
  const inside = p.x - ny * past * way > STAR.size && p.x - ny * past * way < SKY.width - STAR.size && p.y + nx * past * way > STAR.size && p.y + nx * past * way < SKY.height - STAR.size;
  return free && inside ? { x, y, dx, dy } : null;
}

const least = (spots: readonly Spot[], s: Spot): number => spots.reduce((m, q) => Math.min(m, hypot(q.x - s.x, q.y - s.y)), Infinity);

export function placeStars(world: Pick<World, 'planets' | 'rings' | 'rng'>, places: readonly number[]): Star[] {
  const { planets, rings, rng } = world, spots: Spot[] = [], SAMPLES = 260;
  for (let i = 0; i < SAMPLES; i++) {
    const x = between(rng, START.edge, SKY.width - START.edge), y = between(rng, START.edge, SKY.height - START.edge);
    if (rings.some((r) => hypot(r.x - x, r.y - y) < START.ring) || planets.some((p) => hypot(p.x - x, p.y - y) < p.size + STAR.size + 3)) continue;
    // The next planet that can be reached, a black hole only if there is no other
    const near = planets.slice().sort((a, b) => Number(a.pull > 0) - Number(b.pull > 0) || hypot(a.x - x, a.y - y) - a.field - hypot(b.x - x, b.y - y) + b.field), way = side(rng);
    for (const p of near) {
      const spot = aim(x, y, p, way, planets) ?? aim(x, y, p, way === 1 ? -1 : 1, planets);
      if (spot) { spots.push(spot); break; }
    }
  }
  // Somewhere is always a place, even if a map leaves none that is good
  while (spots.length < places.length) spots.push(anywhere(spots.length));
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

function anywhere(i: number): Spot {
  const angle = (i * Math.PI * 2) / MOST_PLAYERS;
  return { x: SKY.width / 2 + cos(angle) * (SKY.width / 2 - START.edge), y: SKY.height / 2 + sin(angle) * (SKY.height / 2 - START.edge), dx: -sin(angle), dy: cos(angle) };
}
