/** One round: presses go in, the next state and what has happened come out. */
import { atan2, cos, hypot, sin } from './math.ts';
import { MAPS, type MapPlan, type PlanetPlan } from './maps.ts';
import { DASH, LATE, RATE, RING, SKY, SPHERE, STAR } from './numbers.ts';
import { between, createRng, side, type Rng } from './rng.ts';
import { placeStars } from './starts.ts';
import { NOBODY, type Happening, type Planet, type Sphere, type Star, type World } from './types.ts';

const TURN = Math.PI * 2;

export const planOf = (id: string): MapPlan => MAPS.find((m) => m.id === id) ?? MAPS[0]!;

/** Where a planet is after so many steps */
function put(planet: Planet, plan: PlanetPlan, tick: number): void {
  const { path } = plan;
  if (!path) return;
  const speed = TURN / path.seconds, angle = path.at * TURN + (tick / RATE) * speed;
  planet.x = plan.x + path.x * cos(angle);
  planet.y = plan.y + path.y * sin(angle);
  planet.vx = -path.x * sin(angle) * speed;
  planet.vy = path.y * cos(angle) * speed;
}

const BELT = { width: SKY.width - 2 * SPHERE.belt, height: SKY.height - 2 * SPHERE.belt } as const;
export const BELT_LENGTH = 2 * (BELT.width + BELT.height);
/** The belt goes along a rectangle */
export function onBelt(way: number): { x: number; y: number } {
  const s = ((way % BELT_LENGTH) + BELT_LENGTH) % BELT_LENGTH, { width, height } = BELT, edge = SPHERE.belt;
  if (s < width) return { x: edge + s, y: edge };
  if (s < width + height) return { x: edge + width, y: edge + s - width };
  if (s < 2 * width + height) return { x: edge + width - (s - width - height), y: edge + height };
  return { x: edge, y: edge + height - (s - 2 * width - height) };
}

const blank = (id: number): Sphere => ({ id, owner: NOBODY, x: 0, y: 0, vx: 0, vy: 0, around: NOBODY, radius: 0, angle: 0, spin: 1, belt: NOBODY, young: 0, fade: 0 });

/** A free sphere somewhere, not inside of a planet and not next to a star. After some tries it takes what there is. */
function drifting(rng: Rng, world: Pick<World, 'planets' | 'stars'>, id: number, room: number): Sphere {
  let x = 0, y = 0;
  for (let tries = 0; tries < 40; tries++) {
    x = between(rng, 4, SKY.width - 4);
    y = between(rng, 4, SKY.height - 4);
    const free = world.planets.every((p) => hypot(p.x - x, p.y - y) > p.size + SPHERE.size + 1)
      && world.stars.every((s) => s.out !== NOBODY || hypot(s.x - x, s.y - y) > room);
    if (free) break;
  }
  const angle = between(rng, 0, TURN), speed = between(rng, SPHERE.slow, SPHERE.quick);
  return { ...blank(id), x, y, vx: cos(angle) * speed, vy: sin(angle) * speed };
}

export function createWorld(map: string, places: readonly number[], seed: number): World {
  const plan = planOf(map), rng = createRng(seed);
  const planets = plan.planets.map((p): Planet => ({ x: p.x, y: p.y, size: p.size, field: p.field, pull: p.pull ?? 0, vx: 0, vy: 0 }));
  planets.forEach((p, i) => put(p, plan.planets[i]!, 0));
  const world: World = {
    map: plan.id, tick: 0, rng, planets, stars: [], spheres: [], waves: [], haste: 1, next: 0, over: false,
    rings: plan.rings.map(({ x, y }) => ({ x, y, rest: 0 })),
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
    const belt = (i * BELT_LENGTH) / plan.belt!;
    world.spheres.push({ ...blank(world.next++), belt, ...onBelt(belt) });
  }
  const many = Math.round(SPHERE.base + SPHERE.each * places.length);
  while (world.spheres.length < many) world.spheres.push(drifting(rng, world, world.next++, RING.size + 8.5));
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
export function wayOut(star: Pick<Star, 'angle' | 'spin'>, planet: Pick<Planet, 'vx' | 'vy'>): { dx: number; dy: number } {
  const x = -sin(star.angle) * star.spin * STAR.speed + planet.vx, y = cos(star.angle) * star.spin * STAR.speed + planet.vy, far = hypot(x, y);
  return { dx: x / far, dy: y / far };
}

/** Which way round: as it was flying past */
export function spinOf(star: Pick<Star, 'x' | 'y' | 'dx' | 'dy'>, planet: Planet): 1 | -1 {
  const past = (star.x - planet.x) * (star.dy * STAR.speed - planet.vy) - (star.y - planet.y) * (star.dx * STAR.speed - planet.vx);
  return past < 0 ? -1 : 1;
}

function letGo(world: World, star: Star): void {
  if (star.hold === NOBODY) return;
  Object.assign(star, wayOut(star, world.planets[star.hold]!));
  star.hold = NOBODY;
}

function press(world: World, star: Star, events: Happening[]): void {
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

function goOut(world: World, star: Star, by: number, events: Happening[]): void {
  if (star.out !== NOBODY) return;
  star.out = world.tick;
  for (const s of world.spheres) if (s.owner === star.id && !s.fade) s.fade = SPHERE.fade;
  for (const w of world.waves) if (w.owner === star.id) w.owner = NOBODY;
  events.push({ type: 'out', star: star.id, by, x: star.x, y: star.y });
}

const inSky = (x: number, y: number, size: number): boolean => x >= size && y >= size && x <= SKY.width - size && y <= SKY.height - size;

/** On a circle. At the edge of the sky, or where another planet is in the way, it goes round the other way. */
function circle(world: World, star: Star, events: Happening[]): void {
  const p = world.planets[star.hold]!, before = star.angle;
  star.radius -= p.pull / RATE;
  star.angle += (star.spin * STAR.speed) / RATE / star.radius;
  const free = (): boolean => {
    star.x = p.x + cos(star.angle) * star.radius;
    star.y = p.y + sin(star.angle) * star.radius;
    return inSky(star.x, star.y, STAR.size) && world.planets.every((q) => q === p || hypot(star.x - q.x, star.y - q.y) >= q.size + STAR.size);
  };
  if (!free()) {
    star.angle = before;
    star.spin = star.spin === 1 ? -1 : 1;
    events.push({ type: 'bounce', star: star.id, x: star.x, y: star.y });
    // Another planet comes nearer from this side as well
    if (!free()) letGo(world, star);
  }
  if (p.pull && star.radius <= p.size + STAR.size) goOut(world, star, NOBODY, events);
}

function bounce(star: Star, nx: number, ny: number): boolean {
  const into = star.dx * nx + star.dy * ny;
  if (into >= 0) return false;
  star.dx -= 2 * into * nx;
  star.dy -= 2 * into * ny;
  return true;
}

function fly(world: World, star: Star, events: Happening[]): void {
  const way = (STAR.speed * (star.dash ? DASH.speed : 1)) / RATE, { size } = STAR;
  star.x += star.dx * way;
  star.y += star.dy * way;
  let hit = false;
  for (const p of world.planets) {
    const x = star.x - p.x, y = star.y - p.y, far = hypot(x, y), least = p.size + size;
    if (far >= least) continue;
    if (p.pull && !star.dash) { goOut(world, star, NOBODY, events); return; }
    const nx = far ? x / far : 1, ny = far ? y / far : 0;
    star.x = p.x + nx * least;
    star.y = p.y + ny * least;
    hit = bounce(star, nx, ny) || hit;
  }
  if (star.x < size) { star.x = size; hit = bounce(star, 1, 0) || hit; }
  if (star.x > SKY.width - size) { star.x = SKY.width - size; hit = bounce(star, -1, 0) || hit; }
  if (star.y < size) { star.y = size; hit = bounce(star, 0, 1) || hit; }
  if (star.y > SKY.height - size) { star.y = SKY.height - size; hit = bounce(star, 0, -1) || hit; }
  if (hit) events.push({ type: 'bounce', star: star.id, x: star.x, y: star.y });
}

/** Two stars that meet swap what they have of their flight towards each other, and are pushed apart */
function bump(world: World, a: Star, b: Star, events: Happening[]): void {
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
  events.push({ type: 'bump', star: a.id, other: b.id, x: a.x + x / 2, y: a.y + y / 2 });
}

function drift(world: World, s: Sphere, events: Happening[]): void {
  if (s.young) s.young--;
  if (s.fade && --s.fade === 0) { s.owner = NOBODY; events.push({ type: 'free', sphere: s.id }); }
  const { haste } = world, middle = ((SPHERE.slow + SPHERE.quick) / 2) * haste;
  if (s.belt !== NOBODY) {
    s.belt = (s.belt + middle / RATE) % BELT_LENGTH;
    Object.assign(s, onBelt(s.belt));
    return;
  }
  if (s.around !== NOBODY) {
    const p = world.planets[s.around]!;
    s.angle += (s.spin * middle) / RATE / s.radius;
    s.x = p.x + cos(s.angle) * s.radius;
    s.y = p.y + sin(s.angle) * s.radius;
    return;
  }
  const { size } = SPHERE;
  s.x += (s.vx * haste) / RATE;
  s.y += (s.vy * haste) / RATE;
  for (const p of world.planets) {
    const x = s.x - p.x, y = s.y - p.y, least = p.size + size;
    if (x * x + y * y >= least * least) continue;
    const far = hypot(x, y) || 1, nx = x / far, ny = y / far, into = s.vx * nx + s.vy * ny;
    s.x = p.x + nx * least;
    s.y = p.y + ny * least;
    if (into < 0) { s.vx -= 2 * into * nx; s.vy -= 2 * into * ny; }
  }
  if (s.x < size) { s.x = size; s.vx = Math.abs(s.vx); }
  if (s.x > SKY.width - size) { s.x = SKY.width - size; s.vx = -Math.abs(s.vx); }
  if (s.y < size) { s.y = size; s.vy = Math.abs(s.vy); }
  if (s.y > SKY.height - size) { s.y = SKY.height - size; s.vy = -Math.abs(s.vy); }
}

function take(world: World, s: Sphere, star: number, events: Happening[]): void {
  events.push({ type: 'take', star, sphere: s.id, x: s.x, y: s.y, from: s.owner });
  s.owner = star;
  s.fade = 0;
  s.young = Math.max(SPHERE.young, SPHERE.peace + Math.round(((s.id * 0.618) % 1) * SPHERE.waking) - world.tick);
}

function rings(world: World, alive: readonly Star[], events: Happening[]): void {
  for (const w of world.waves) {
    const before = w.radius;
    w.radius = Math.min(RING.reach, w.radius + RING.speed / RATE);
    if (w.owner === NOBODY) continue;
    for (const s of world.spheres) {
      const far = hypot(s.x - w.x, s.y - w.y);
      // The first step takes everything that is inside of the ring already
      if (far <= w.radius && (far > before - 1 || before <= RING.size) && s.owner !== w.owner) take(world, s, w.owner, events);
    }
  }
  world.waves = world.waves.filter((w) => w.radius < RING.reach && w.owner !== NOBODY);
  world.rings.forEach((ring, i) => {
    if (ring.rest) { ring.rest--; return; }
    const by = alive.find((s) => s.out === NOBODY && hypot(s.x - ring.x, s.y - ring.y) < RING.size);
    if (!by) return;
    ring.rest = RING.rest;
    world.waves.push({ x: ring.x, y: ring.y, radius: RING.size, owner: by.id, ring: i });
    events.push({ type: 'ring', star: by.id, ring: i });
  });
}

/** All that touch in the same step are out in the same moment, so nobody is first because of their place */
function touch(world: World, alive: readonly Star[], events: Happening[]): void {
  const both = STAR.size + SPHERE.size, near = (both * SPHERE.take) ** 2, deadly = (both * SPHERE.kill) ** 2, out: [Star, number][] = [];
  for (const star of alive) {
    if (star.out !== NOBODY) continue;
    for (const s of world.spheres) {
      const x = s.x - star.x, y = s.y - star.y, far = x * x + y * y;
      if (far >= near || s.owner === star.id || s.fade) continue;
      if (s.owner === NOBODY) { take(world, s, star.id, events); continue; }
      if (far < deadly && !s.young && !star.dash) { out.push([star, s.owner]); break; }
    }
  }
  for (const [star, by] of out) goOut(world, star, by, events);
}

function late(world: World, events: Happening[]): void {
  const since = world.tick - LATE.after;
  if (since < 0) return;
  if (since === 0) events.push({ type: 'late' });
  world.haste = Math.min(LATE.quickest, 1 + (since / RATE) * LATE.faster);
  if (since % LATE.every || world.spheres.length >= LATE.most) return;
  const s = drifting(world.rng, world, world.next++, SPHERE.size * 4);
  world.spheres.push(s);
  events.push({ type: 'more', sphere: s.id });
}

/** pressed: the places of everybody who has pressed their button since the last step */
export function stepWorld(world: World, pressed: readonly number[], events: Happening[]): void {
  world.tick++;
  const plan = planOf(world.map), alive = world.stars.filter((s) => s.out === NOBODY);
  world.planets.forEach((p, i) => put(p, plan.planets[i]!, world.tick));
  for (const star of alive) if (pressed.includes(star.id)) press(world, star, events);
  for (const star of alive) {
    if (star.hold !== NOBODY) circle(world, star, events); else fly(world, star, events);
    if (star.rest) star.rest--;
    if (star.dash && --star.dash === 0) star.rest = DASH.rest;
  }
  for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) if (alive[i]!.out === NOBODY && alive[j]!.out === NOBODY) bump(world, alive[i]!, alive[j]!, events);
  for (const s of world.spheres) drift(world, s, events);
  if (world.over) return;
  rings(world, alive, events);
  touch(world, alive, events);
  late(world, events);
  const left = world.stars.filter((s) => s.out === NOBODY);
  if (left.length > 1) return;
  world.over = true;
  if (left[0]) events.push({ type: 'win', star: left[0].id });
}

/** Somebody is gone in the middle of a round */
export function removeStar(world: World, place: number, events: Happening[]): void {
  const star = world.stars.find((s) => s.id === place);
  if (star && !world.over) goOut(world, star, NOBODY, events);
}
