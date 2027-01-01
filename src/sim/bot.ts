/**
 * Computer players. They see what everybody sees, look ahead along the two ways there are, pressing now or not, and take the better one.
 * What makes them weaker: they think less often, their finger is slower, they look less far, and they are wrong about places.
 */
import { isDeadly } from './billiards.ts';
import { atan2, cos, hypot, sin } from './math.ts';
import { ahead, planIn } from './maps.ts';
import { DASH, GRADES, MOUTH, RATE, RING, SPHERE, STAR, type Grade, type Skill } from './numbers.ts';
import { through } from './mouths.ts';
import { round, type Orbit } from './orbit.ts';
import { createRng, random, type Rng } from './rng.ts';
import { NOBODY, type Mind, type Star, type World } from './types.ts';
import { fieldAt, spinOf, wayOut } from './world.ts';

export const newMind = (place: number, seed: number): Mind => ({ place, rng: createRng(seed), press: NOBODY, calm: 0 });

/** Looks at every fourth step of what is to come */
const STRIDE = 4, BOTH = STAR.size + SPHERE.size;

/** What it is worth to be through a wormhole: a little in any case, and more the fuller it is here and the emptier there */
const FLIGHT = { always: 0.7, each: 0.35, most: 2.4, near: 24 } as const;
function flight({ spheres, mouths, stars }: World, star: Star, into: number): number {
  const crowd = ({ x, y }: { x: number; y: number }): number => spheres.filter((s) => s.owner !== NOBODY && s.owner !== star.id && stars.some((o) => o.id === s.owner && o.out === NOBODY) && hypot(s.x - x, s.y - y) < FLIGHT.near).length;
  return Math.min(FLIGHT.most, Math.max(0, FLIGHT.always + FLIGHT.each * (crowd(mouths![into]!) - crowd(mouths![1 - into]!))));
}

/** What one way is worth: much less than 0 if it ends badly, more for everything one gets on it */
function worth(world: World, star: Star, presses: boolean, skill: Skill, rng: Rng, bored: number): number {
  let { x, y, dx, dy, hold, radius, angle, spin, dash } = star, ring = false, gone = false, value = 0, fresh = star.safe ?? 0;
  const { planets, spheres, mouths } = world, left = new Set(world.stars.filter((s) => s.out !== NOBODY).map((s) => s.id));
  const field = presses && hold === NOBODY ? fieldAt(planets, x, y) : NOBODY;
  switch (true) {
    case !presses: break;
    case hold !== NOBODY:
      if (mouths) {
        // An end of a wormhole is small: it reckons with how long its finger takes
        const orbit: Orbit = { hold, radius, angle, spin };
        round(orbit, planets, skill.delay + 1);
        ({ hold, radius, angle, spin } = orbit);
        x = planets[hold]!.x + cos(angle) * radius; y = planets[hold]!.y + sin(angle) * radius;
      }
      ({ dx, dy } = wayOut({ angle, spin, radius }, planets[hold]!));
      hold = NOBODY;
      value += bored;
      break;
    case field !== NOBODY: {
      const p = planets[field]!;
      spin = spinOf(star, p);
      radius = hypot(x - p.x, y - p.y);
      angle = atan2(y - p.y, x - p.x);
      hold = field;
      dash = 0;
      value += bored;
      break;
    }
    default:
      dash = DASH.steps;
      // It is kept for when it is needed
      value -= 0.9;
  }
  // Where it believes the spheres to be, the same for the whole way
  const ringed = world.rings.map((r) => Math.min(4, 0.6 * spheres.filter((s) => s.owner !== star.id && hypot(s.x - r.x, s.y - r.y) < RING.reach).length)), nearest = world.rings.map(() => Infinity);
  const off = spheres.map(() => (random(rng) < skill.blind ? NaN : (random(rng) - 0.5) * 2 * skill.wrong)), taken = new Set<number>();
  // In billiards it reckons with what it bounces off first, and no further: where all of it flies then nobody knows
  const balls = world.mode === 'billiards', isIn = (place: number): boolean => !left.has(place);
  const plans = planIn(world.map, world.sky);
  let turns = 0;
  for (let t = STRIDE; t <= skill.ahead; t += STRIDE) {
    const time = t / RATE, weight = 1 - (0.6 * t) / skill.ahead, then = ahead(plans, planets, world.tick + t);
    if (hold !== NOBODY) {
      const orbit: Orbit = { hold, radius, angle, spin };
      round(orbit, planets, STRIDE);
      ({ hold, radius, angle, spin } = orbit);
      const p = planets[hold]!, at = then[hold]!;
      if (p.pull && radius < p.size + STAR.size + 2) return value - 9 * weight;
      x = at.x + cos(angle) * radius;
      y = at.y + sin(angle) * radius;
      // In billiards whoever bounces off something loses hold of it
      if (balls && (Math.min(x, y, world.sky.width - x, world.sky.height - y) < STAR.size || planets.some((q, i) => i !== hold && hypot(x - then[i]!.x, y - then[i]!.y) < q.size + STAR.size))) { ({ dx, dy } = wayOut({ angle, spin, radius }, p)); hold = NOBODY; }
    }
    if (hold === NOBODY) {
      const way = (STAR.speed * (dash > 0 ? DASH.speed : 1) * STRIDE) / RATE;
      x += dx * way;
      y += dy * way;
      if (x < STAR.size || x > world.sky.width - STAR.size) { dx = -dx; x += 2 * dx * way; }
      if (y < STAR.size || y > world.sky.height - STAR.size) { dy = -dy; y += 2 * dy * way; }
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i]!, px = x - then[i]!.x, py = y - then[i]!.y, far = hypot(px, py);
        if (far >= p.size + STAR.size) continue;
        if (p.pull) return value - 9 * weight;
        const into = (dx * px + dy * py) / far;
        if (into < 0) { dx -= (2 * into * px) / far; dy -= (2 * into * py) / far; }
      }
    }
    if (mouths && hold === NOBODY) {
      const to = through(mouths, x, y, dx, dy);
      if (to) {
        // Only the first time: there and back again is no way
        if (!gone) value += (0.5 + skill.keen) * flight(world, star, to.mouth) * weight;
        gone = true;
        ({ x, y } = to); fresh = MOUTH.safe;
      }
    }
    const safe = dash > 0 || fresh > 0;
    dash -= STRIDE;
    fresh -= STRIDE;
    for (let i = 0; i < spheres.length; i++) {
      const s = spheres[i]!, wrong = off[i]!;
      if (wrong !== wrong || (!balls && (s.owner === star.id || left.has(s.owner)))) continue;
      let sx: number, sy: number;
      if (s.around !== NOBODY) {
        const p = then[s.around]!, a = s.angle + (s.spin * ((SPHERE.slow + SPHERE.quick) / 2) * time) / s.radius;
        sx = p.x + cos(a) * s.radius;
        sy = p.y + sin(a) * s.radius;
      } else {
        sx = s.x + s.vx * time;
        sy = s.y + s.vy * time;
      }
      const ex = sx + wrong - x, ey = sy - wrong - y, far = ex * ex + ey * ey;
      if (far > 49) continue;
      const bounces = balls && turns < 2 && far < BOTH * BOTH && !taken.has(i) && !isDeadly({ owner: s.owner, young: Math.max(0, s.young - t) }, { id: star.id, dash: Math.max(0, dash + STRIDE), safe: Math.max(0, fresh + STRIDE) }, isIn);
      if (bounces) {
        turns++;
        if (hold !== NOBODY) { ({ dx, dy } = wayOut({ angle, spin, radius }, planets[hold]!)); hold = NOBODY; }
        const length = Math.sqrt(far) || 1, nx = ex / length, ny = ey / length, into = dx * nx + dy * ny;
        if (into > 0) { dx -= 2 * into * nx; dy -= 2 * into * ny; }
        if (s.owner !== NOBODY) { taken.add(i); continue; }
      }
      if (s.owner === star.id || left.has(s.owner)) continue;
      if (s.owner === NOBODY) {
        if (far < BOTH * BOTH && !taken.has(i)) { taken.add(i); value += 1.2 * weight; }
        continue;
      }
      if (safe || s.young > t) continue;
      if (far < (BOTH + 0.6) ** 2) return value - 9 * weight;
      value -= far < (BOTH + 1.8) ** 2 ? 0.25 : 0;
    }
    if (!ring) for (let i = 0; i < world.rings.length; i++) {
      const r = world.rings[i]!, far = hypot(r.x - x, r.y - y);
      nearest[i] = Math.min(nearest[i]!, far);
      if (r.draw < t && far < RING.size) { ring = true; value += ringed[i]! * weight; }
    }
  }
  // Not there yet, but nearer: a way towards a ring is worth something as well
  if (!ring) value += nearest.reduce((most, far, i) => Math.max(most, skill.keen * ringed[i]! * Math.max(0, 1 - far / RING.reach)), 0);
  return value;
}

/** true: it presses in this step */
export function think(world: World, mind: Mind, grade: Grade): boolean {
  const star = world.stars.find((s) => s.id === mind.place);
  if (!star || star.out !== NOBODY || world.over) return false;
  const skill: Skill = GRADES[grade];
  mind.calm++;
  if (mind.press !== NOBODY) {
    if (mind.press-- > 0) return false;
    mind.press = NOBODY;
    mind.calm = 0;
    return true;
  }
  if ((world.tick + mind.place) % skill.every) return false;
  const inside = star.hold !== NOBODY || fieldAt(world.planets, star.x, star.y) !== NOBODY;
  if (!inside && (star.dash || star.rest)) return false;
  // After a while it wants something else, on an eight later: there the way itself changes
  const bored = Math.min(1, mind.calm / (RATE * (star.hold !== NOBODY && world.planets[star.hold]!.eight ? 9 : 4))) * (star.hold === NOBODY ? 0.8 : 1.2);
  if (worth(world, star, true, skill, mind.rng, bored) <= worth(world, star, false, skill, mind.rng, bored) + skill.lazy) return false;
  mind.press = skill.delay;
  return false;
}
