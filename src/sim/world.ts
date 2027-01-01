/** One round: presses go in, the next state and what has happened come out. */
import { calm, stepBalls } from './billiards.ts';
import { atan2, cos, hypot, sin } from './math.ts';
import { mouthsIn, placeOf, planIn, planOf, type PlanetPlan } from './maps.ts';
import { passSphere, passStar } from './mouths.ts';
import { DASH, HEIR, MOUTH, paceOf, RATE, RING, SKY, SPHERE, STAR, START, SUPPLY, VOYAGE, type Mode, type Sky } from './numbers.ts';
import { eightOf, glideOf, quickOf, round } from './orbit.ts';
import { between, createRng, random, side, type Rng } from './rng.ts';
import { pauseOf, stepRings } from './rings.ts';
import { placeStars } from './starts.ts';
import { wallAt } from './voyage.ts';
import { NOBODY, type Happening, type Planet, type Sphere, type Star, type World } from './types.ts';

const TURN = Math.PI * 2;

/** Where a planet is after so many steps */
const put = (planet: Planet, plan: PlanetPlan, tick: number): void => { if (plan.path) Object.assign(planet, placeOf(plan, tick)); };

export const moved = (planets: Planet[], plans: readonly PlanetPlan[], tick: number): void => planets.forEach((p, i) => put(p, plans[i]!, tick));

const beltLength = (sky: Sky): number => 2 * (sky.width + sky.height - 4 * SPHERE.belt);
/** The belt goes along a rectangle */
function onBelt(way: number, sky: Sky): { x: number; y: number } {
  const whole = beltLength(sky), s = ((way % whole) + whole) % whole, edge = SPHERE.belt, width = sky.width - 2 * edge, height = sky.height - 2 * edge;
  if (s < width) return { x: edge + s, y: edge };
  if (s < width + height) return { x: edge + width, y: edge + s - width };
  if (s < 2 * width + height) return { x: edge + width - (s - width - height), y: edge + height };
  return { x: edge, y: edge + height - (s - 2 * width - height) };
}

const blank = (id: number): Sphere => ({ id, owner: NOBODY, x: 0, y: 0, vx: 0, vy: 0, around: NOBODY, radius: 0, angle: 0, spin: 1, belt: NOBODY, young: 0, coming: false });

/** A free sphere somewhere, not inside of a planet and not next to a star. After some tries it takes what there is. */
function drifting(rng: Rng, world: Pick<World, 'sky' | 'planets' | 'stars' | 'mouths'>, id: number, room: number): Sphere {
  let x = 0, y = 0;
  for (let tries = 0; tries < 40; tries++) {
    x = between(rng, 4, world.sky.width - 4);
    y = between(rng, 4, world.sky.height - 4);
    const free = world.planets.every((p) => hypot(p.x - x, p.y - y) > p.size + SPHERE.size + 1)
      && world.stars.every((s) => s.out !== NOBODY || hypot(s.x - x, s.y - y) > room)
      && !world.mouths?.some((m) => hypot(m.x - x, m.y - y) < MOUTH.size + SPHERE.size);
    if (free) break;
  }
  const angle = between(rng, 0, TURN), speed = between(rng, SPHERE.slow, SPHERE.quick);
  return { ...blank(id), x, y, vx: cos(angle) * speed, vy: sin(angle) * speed };
}

export function createWorld(map: string, places: readonly number[], seed: number, sky: Sky = SKY, mode: Mode = 'normal'): World {
  const plan = planOf(map), plans = planIn(plan.id, sky), rng = createRng(seed);
  const planets = plans.map((p): Planet => ({ x: p.x, y: p.y, size: p.size, field: p.field, pull: p.pull ?? 0, vx: 0, vy: 0, ...(p.quick ? { quick: p.quick } : {}) })), mouths = mouthsIn(plan.id, sky);
  moved(planets, plans, 0);
  plans.forEach((p, i) => { if (p.eight !== undefined) planets[i]!.eight = eightOf(planets, i, p.eight)!; });
  const world: World = {
    map: plan.id, mode, sky: { ...sky }, tick: 0, rng, planets, stars: [], spheres: [], waves: [], next: 0, over: false,
    rings: [], nextRing: pauseOf(rng, true), lastRing: null, ...(mouths ? { mouths } : {}),
  };
  world.stars = placeStars(world, places);
  for (const { planet, count, radius } of plan.circling ?? []) {
    const p = planets[planet]!, spin = side(rng), first = between(rng, 0, TURN);
    for (let i = 0; i < count; i++) {
      const angle = first + (i * TURN) / count;
      world.spheres.push({ ...blank(world.next++), around: planet, radius, angle, spin, x: p.x + cos(angle) * radius, y: p.y + sin(angle) * radius });
    }
  }
  for (let i = 0; i < (plan.belt ?? 0); i++) {
    const belt = (i * beltLength(sky)) / plan.belt!;
    world.spheres.push({ ...blank(world.next++), belt, ...onBelt(belt, sky) });
  }
  while (world.spheres.length < SUPPLY.base) world.spheres.push(drifting(rng, world, world.next++, START.sphere));
  return world;
}

/** The planet whose field is around this place, the nearer one measured in parts of its field. NOBODY: none. */
export function fieldAt(planets: readonly Planet[], x: number, y: number): number {
  let best = NOBODY, least = 1;
  planets.forEach((p, i) => {
    const part = hypot(x - p.x, y - p.y) / p.field;
    if (part < least) { least = part; best = i; }
  });
  return best;
}

/** Where a star that circles would fly to if it let go now */
export function wayOut(star: Pick<Star, 'angle' | 'spin' | 'radius'>, planet: Pick<Planet, 'vx' | 'vy' | 'quick' | 'eight'>): { dx: number; dy: number } {
  const quick = quickOf(planet), out = planet.eight ? glideOf(star.radius, planet) : 0, x = -sin(star.angle) * star.spin * quick + planet.vx + cos(star.angle) * out, y = cos(star.angle) * star.spin * quick + planet.vy + sin(star.angle) * out, far = hypot(x, y);
  return { dx: x / far, dy: y / far };
}

/** Which way round: as it was flying past */
export function spinOf(star: Pick<Star, 'x' | 'y' | 'dx' | 'dy'>, planet: Planet): 1 | -1 {
  const past = (star.x - planet.x) * (star.dy * STAR.speed - planet.vy) - (star.y - planet.y) * (star.dx * STAR.speed - planet.vx);
  return past < 0 ? -1 : 1;
}

export function letGo(world: World, star: Star): void {
  if (star.hold === NOBODY) return;
  Object.assign(star, wayOut(star, world.planets[star.hold]!));
  star.hold = NOBODY;
}

export function press(world: World, star: Star, events: Happening[]): void {
  if (star.hold !== NOBODY) {
    letGo(world, star);
    events.push({ type: 'release', star: star.id });
    return;
  }
  const field = fieldAt(world.planets, star.x, star.y);
  if (field !== NOBODY) {
    const p = world.planets[field]!;
    star.spin = spinOf(star, p);
    star.radius = hypot(star.x - p.x, star.y - p.y);
    star.angle = atan2(star.y - p.y, star.x - p.x);
    star.hold = field;
    if (star.dash) { star.dash = 0; star.rest = DASH.rest; }
    events.push({ type: 'hold', star: star.id, planet: field });
    return;
  }
  if (star.dash || star.rest) { events.push({ type: 'refused', star: star.id }); return; }
  star.dash = DASH.steps;
  events.push({ type: 'dash', star: star.id });
}

export function goOut(world: World, star: Star, by: number, events: Happening[]): void {
  if (star.out !== NOBODY) return;
  star.out = world.tick;
  events.push({ type: 'out', star: star.id, by, x: star.x, y: star.y });
}

/**
 * Whoever is out hands their spheres on to the one whose sphere it was, with a wave from where it happened. If that one went out in the
 * same step, they go on to the one whose sphere that was, and so on. Two who went out through each other, a black hole, or somebody who
 * has left: there is nobody, and the wave makes them free.
 */
function handOn(world: World, events: readonly Happening[]): void {
  const outs = events.filter((e) => e.type === 'out');
  if (!outs.length) return;
  const isIn = (place: number): boolean => world.stars.some((s) => s.id === place && s.out === NOBODY);
  const heirOf = (place: number): number => {
    let heir = place;
    for (let i = 0; i <= outs.length; i++) {
      heir = outs.find((o) => o.star === heir)?.by ?? NOBODY;
      if (heir === NOBODY || isIn(heir)) return heir;
    }
    return NOBODY;
  };
  // What was on its way to somebody who is out now goes on to their heir
  for (const w of world.waves) if (outs.some((o) => o.star === w.owner)) w.owner = heirOf(w.owner);
  for (const { star, x, y } of outs) if (world.spheres.some((s) => s.owner === star) || world.waves.some((w) => w.from === star)) world.waves.push({ id: world.next++, x, y, radius: 0, owner: heirOf(star), from: star });
}

const inSky = (sky: Sky, x: number, y: number, size: number): boolean => x >= size && y >= size && x <= sky.width - size && y <= sky.height - size;

/** On a circle. At the edge of the sky, or where another planet is in the way, it goes round the other way. In billiards it bounces off and flies away, and has to press anew to hold on. */
export function circle(world: World, star: Star, events: Happening[]): void {
  const { hold, angle, spin } = star, crossed = round(star, world.planets, 1), p = world.planets[star.hold]!;
  const free = (): boolean => {
    const p = world.planets[star.hold]!;
    star.x = p.x + cos(star.angle) * star.radius;
    star.y = p.y + sin(star.angle) * star.radius;
    return inSky(world.sky, star.x, star.y, STAR.size) && world.planets.every((q) => q === p || hypot(star.x - q.x, star.y - q.y) >= q.size + STAR.size) && !(world.mode === 'voyage' && wallAt(world, star.x, star.y));
  };
  if (!free() && world.mode === 'billiards') { letGo(world, star); collide(world, star, events, true); return; }
  if (!free()) {
    star.hold = hold;
    star.angle = angle;
    star.spin = spin === 1 ? -1 : 1;
    events.push({ type: 'bounce', star: star.id, planet: world.planets.findIndex((q) => q !== p && hypot(star.x - q.x, star.y - q.y) < q.size + STAR.size), x: star.x, y: star.y });
    // Another planet comes nearer from this side as well
    if (!free()) letGo(world, star);
    if (p.pull && star.radius <= p.size + STAR.size) goOut(world, star, NOBODY, events);
    return;
  }
  if (crossed) events.push({ type: 'cross', star: star.id, planet: star.hold });
  if (p.pull && star.radius <= p.size + STAR.size) goOut(world, star, NOBODY, events);
}

function bounce(star: Star, nx: number, ny: number): boolean {
  const into = star.dx * nx + star.dy * ny;
  if (into >= 0) return false;
  star.dx -= 2 * into * nx;
  star.dy -= 2 * into * ny;
  return true;
}

export function fly(world: World, star: Star, events: Happening[]): void {
  const way = (STAR.speed * (star.dash ? DASH.speed : star.swift ? VOYAGE.swift : 1)) / RATE;
  star.x += star.dx * way;
  star.y += star.dy * way;
  collide(world, star, events);
}
/** Off planets and the edge of the sky. sure: it has hit something in any case, also if that one only runs into it. */
function collide(world: World, star: Star, events: Happening[], sure = false): void {
  const { size } = STAR;
  let hit = sure, off = NOBODY;
  for (const [i, p] of world.planets.entries()) {
    const x = star.x - p.x, y = star.y - p.y, far = hypot(x, y), least = p.size + size;
    if (far >= least) continue;
    if (p.pull && !star.dash) { goOut(world, star, NOBODY, events); return; }
    const nx = far ? x / far : 1, ny = far ? y / far : 0;
    star.x = p.x + nx * least;
    star.y = p.y + ny * least;
    if (bounce(star, nx, ny) || sure) { hit = true; off = i; }
  }
  const wall = world.mode === 'voyage' ? wallAt(world, star.x, star.y) : null;
  if (wall) { star.x = wall.x; star.y = wall.y; hit = bounce(star, wall.nx, wall.ny) || hit; }
  if (star.x < size) { star.x = size; hit = bounce(star, 1, 0) || hit; }
  if (star.x > world.sky.width - size) { star.x = world.sky.width - size; hit = bounce(star, -1, 0) || hit; }
  if (star.y < size) { star.y = size; hit = bounce(star, 0, 1) || hit; }
  if (star.y > world.sky.height - size) { star.y = world.sky.height - size; hit = bounce(star, 0, -1) || hit; }
  if (hit) events.push({ type: 'bounce', star: star.id, planet: off, x: star.x, y: star.y });
}

/** Two stars that meet swap what they have of their flight towards each other, and are pushed apart */
export function bump(world: World, a: Star, b: Star, events: Happening[]): void {
  const x = b.x - a.x, y = b.y - a.y, far = hypot(x, y), least = 2 * STAR.size;
  if (far >= least) return;
  const nx = far ? x / far : 1, ny = far ? y / far : 0;
  letGo(world, a);
  letGo(world, b);
  const ofA = a.dx * nx + a.dy * ny, ofB = b.dx * nx + b.dy * ny, apart = (least - far) / 2;
  const turn = (star: Star, by: number): void => {
    const dx = star.dx + nx * by, dy = star.dy + ny * by, length = hypot(dx, dy) || 1;
    star.dx = dx / length;
    star.dy = dy / length;
  };
  turn(a, Math.min(ofA, ofB) - ofA - STAR.push);
  turn(b, Math.max(ofA, ofB) - ofB + STAR.push);
  a.x -= nx * apart; a.y -= ny * apart;
  b.x += nx * apart; b.y += ny * apart;
  // At the edge of the sky nobody is pushed out of it
  for (const s of [a, b]) { s.x = Math.min(world.sky.width - STAR.size, Math.max(STAR.size, s.x)); s.y = Math.min(world.sky.height - STAR.size, Math.max(STAR.size, s.y)); }
  events.push({ type: 'bump', star: a.id, other: b.id, x: a.x + x / 2, y: a.y + y / 2 });
}

/** Somewhere just outside of the edge, drifting in from there like all others. Not right next to somebody. null: this time there is no such place. */
function entrance(world: World): Pick<Sphere, 'x' | 'y' | 'vx' | 'vy'> | null {
  const { rng, planets, sky } = world, out = SPHERE.size + SUPPLY.outside;
  for (let tries = 0; tries < 30; tries++) {
    const s = between(rng, 0, 2 * (sky.width + sky.height)), upright = s >= 2 * sky.width, far = random(rng) < 0.5, along = between(rng, 12, (upright ? sky.height : sky.width) - 12), across = far ? (upright ? sky.width : sky.height) + out : -out;
    const lean = between(rng, -0.6, 0.6), speed = between(rng, SPHERE.slow, SPHERE.quick) / hypot(1, lean), into = far ? -speed : speed;
    const [x, y, vx, vy] = upright ? [across, along, into, lean * speed] : [along, across, lean * speed, into];
    if (planets.every((p) => hypot(p.x - x, p.y - y) > p.size + SPHERE.size + 6) && world.stars.every((t) => t.out !== NOBODY || hypot(t.x - x, t.y - y) > SUPPLY.room)) return { x, y, vx, vy };
  }
  return null;
}
/** One more, and nothing says so: free ones hurt nobody */
function supply(world: World): void {
  if (world.tick % paceOf(world.stars.length) || world.spheres.length >= SUPPLY.most) return;
  const at = entrance(world);
  if (at) world.spheres.push({ ...blank(world.next++), ...at, coming: true });
}

function drift(world: World, s: Sphere): void {
  if (s.young) s.young--;
  const middle = (SPHERE.slow + SPHERE.quick) / 2;
  if (s.belt !== NOBODY) {
    s.belt = (s.belt + middle / RATE) % beltLength(world.sky);
    Object.assign(s, onBelt(s.belt, world.sky));
    return;
  }
  if (s.around !== NOBODY) {
    const p = world.planets[s.around]!;
    s.angle += (s.spin * middle) / RATE / s.radius;
    s.x = p.x + cos(s.angle) * s.radius;
    s.y = p.y + sin(s.angle) * s.radius;
    return;
  }
  const { size } = SPHERE, { width, height } = world.sky;
  if (world.mode === 'billiards') calm(s);
  s.x += s.vx / RATE;
  s.y += s.vy / RATE;
  for (const p of world.planets) {
    const x = s.x - p.x, y = s.y - p.y, least = p.size + size;
    if (x * x + y * y >= least * least) continue;
    const far = hypot(x, y) || 1, nx = x / far, ny = y / far, into = s.vx * nx + s.vy * ny;
    s.x = p.x + nx * least;
    s.y = p.y + ny * least;
    if (into < 0) { s.vx -= 2 * into * nx; s.vy -= 2 * into * ny; }
  }
  if (s.coming) {
    s.coming = !inSky(world.sky, s.x, s.y, size);
    // Whatever it has met out there, it goes on inwards
    const least = SPHERE.slow / 2;
    if (s.x < size) s.vx = Math.max(least, s.vx);
    if (s.x > width - size) s.vx = Math.min(-least, s.vx);
    if (s.y < size) s.vy = Math.max(least, s.vy);
    if (s.y > height - size) s.vy = Math.min(-least, s.vy);
    return;
  }
  if (s.x < size) { s.x = size; s.vx = Math.abs(s.vx); }
  if (s.x > width - size) { s.x = width - size; s.vx = -Math.abs(s.vx); }
  if (s.y < size) { s.y = size; s.vy = Math.abs(s.vy); }
  if (s.y > height - size) { s.y = height - size; s.vy = -Math.abs(s.vy); }
}

function take(world: World, s: Sphere, star: number, events: Happening[]): void {
  events.push({ type: 'take', star, sphere: s.id, x: s.x, y: s.y, from: s.owner });
  s.owner = star;
  s.young = star === NOBODY ? 0 : SPHERE.young + Math.round(Math.max(0, SPHERE.first - world.tick) * SPHERE.longer);
}

function waves(world: World, events: Happening[]): void {
  for (const w of world.waves) {
    w.radius += (w.from === NOBODY ? RING.speed : HEIR.speed) / RATE;
    if (w.from === NOBODY) w.radius = Math.min(RING.reach, w.radius);
  }
  // Whatever drifts cannot get away from a wave, and what it has passed it need not look at again
  for (const w of world.waves) {
    const ring = w.from === NOBODY;
    if (ring && w.owner === NOBODY) continue;
    for (const s of world.spheres) {
      if (s.owner === w.owner || (!ring && s.owner !== w.from)) continue;
      const far = hypot(s.x - w.x, s.y - w.y);
      if (far <= w.radius && (!ring || w.radius <= RING.size + 2 || far > w.radius - 3)) take(world, s, w.owner, events);
    }
  }
  world.waves = world.waves.filter((w) => (w.from === NOBODY ? w.radius < RING.reach && w.owner !== NOBODY : world.spheres.some((s) => s.owner === w.from) || world.waves.some((v) => v.owner === w.from)));
}

/** All that touch in the same step are out in the same moment, so nobody is first because of their place */
function touch(world: World, alive: readonly Star[], events: Happening[]): void {
  const both = STAR.size + SPHERE.size, near = (both * SPHERE.take) ** 2, deadly = (both * SPHERE.kill) ** 2, out: [Star, number][] = [], isIn = new Set(alive.filter((s) => s.out === NOBODY).map((s) => s.id));
  for (const star of alive) {
    if (star.out !== NOBODY) continue;
    for (const s of world.spheres) {
      const x = s.x - star.x, y = s.y - star.y, far = x * x + y * y;
      if (far >= near || s.owner === star.id) continue;
      if (s.owner === NOBODY) { take(world, s, star.id, events); continue; }
      // What is left of somebody who is out does nothing until it has somebody else
      if (far < deadly && !s.young && !star.dash && !star.safe && isIn.has(s.owner)) { out.push([star, s.owner]); break; }
    }
  }
  for (const [star, by] of out) goOut(world, star, by, events);
}

export function rested(star: Star): void { if (star.rest) star.rest--; if (star.dash && --star.dash === 0) star.rest = DASH.rest; }

/** pressed: the places of everybody who has pressed their button since the last step */
export function stepWorld(world: World, pressed: readonly number[], events: Happening[]): void {
  world.tick++;
  const plans = planIn(world.map, world.sky), alive = world.stars.filter((s) => s.out === NOBODY);
  moved(world.planets, plans, world.tick);
  for (const star of alive) if (pressed.includes(star.id)) press(world, star, events);
  for (const star of alive) {
    if (star.hold !== NOBODY) circle(world, star, events); else fly(world, star, events);
    rested(star);
    passStar(world, star, events);
  }
  for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) if (alive[i]!.out === NOBODY && alive[j]!.out === NOBODY) bump(world, alive[i]!, alive[j]!, events);
  for (const s of world.spheres) drift(world, s);
  if (world.mouths) for (const s of world.spheres) passSphere(world.mouths, s, events);
  if (world.mode === 'billiards') stepBalls(world, events);
  waves(world, events);
  if (world.over) return;
  stepRings(world, alive, events);
  touch(world, alive, events);
  supply(world);
  handOn(world, events);
  const left = world.stars.filter((s) => s.out === NOBODY);
  if (left.length > 1) return;
  world.over = true;
  if (left[0]) events.push({ type: 'win', star: left[0].id });
}

/** Somebody is gone in the middle of a round */
export function removeStar(world: World, place: number, events: Happening[]): void {
  const star = world.stars.find((s) => s.id === place);
  if (!star || world.over) return;
  goOut(world, star, NOBODY, events);
  handOn(world, events);
}
