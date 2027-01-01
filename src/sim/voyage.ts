/**
 * The voyage: together from one side of the sky to the goal on the other, and one is enough. The button does what it always does. All
 * spheres are hostile, nobody collects any, and a dash protects as always. Nothing of this runs in the other modes.
 */
import { ballsOf, GONE, roll, stalks } from './balls.ts';
import { burnt, closes, flaresAt, isOutside } from './dark.ts';
import { endsAt, laidIn, LEVELS, STEP, type Laid, type Stream, type Wall } from './levels.ts';
import { planIn, type PlanetPlan } from './maps.ts';
import { cos, hypot, sin } from './math.ts';
import { eightOf, quickOf } from './orbit.ts';
import { passStar } from './mouths.ts';
import { BALLS, DARK, RATE, SKY, SPHERE, STAR, VOYAGE, type Sky } from './numbers.ts';
import { createRng } from './rng.ts';
import { barsAt, beamsAt, beatAt, handsNow, wheelsAt } from './turning.ts';
import { FOE, GOLD, NOBODY, type Happening, type Mouth, type Planet, type Sphere, type Star, type Trip, type World } from './types.ts';
import { bump, circle, fly, goOut, letGo, moved, press, rested } from './world.ts';

/** Where all hostile spheres of the streams are in this step. One that begins again is another one. */
let last: { laid: Laid; tick: number; spheres: Sphere[] } | null = null;
function streaming(id: string, sky: Sky, tick: number): Sphere[] {
  const laid = laidIn(id, sky);
  // The search for a way looks at the same step again and again
  if (last?.laid !== laid || last.tick !== tick) last = { laid, tick, spheres: spheresOf(laid, tick) };
  return last.spheres;
}
/** How far on its way a stream goes into the wormhole, 0 to 1, and from there how far beside its line it goes on */
function holeOf(s: Stream, ends: readonly Mouth[]): { at: number; x: number; y: number } | null {
  if (s.hole === undefined) return null;
  const from = ends[s.hole]!, to = ends[s.hole ^ 1]!;
  return { at: hypot(from.x - s.x0, from.y - s.y0) / hypot(s.x1 - s.x0, s.y1 - s.y0), x: to.x - from.x, y: to.y - from.y };
}
function spheresOf(laid: Laid, tick: number): Sphere[] {
  const { streams, ends } = laid, turning = wheelsAt(laid, tick).flatMap((w, i) => w.map((s, k) => ball(WHEEL + 100 * i + k, s.x, s.y)));
  return streams.flatMap((s, i) => { const hole = holeOf(s, ends); return s.at.map((at, k): Sphere => {
    const way = s.seconds ? at + tick / (s.seconds * RATE) : at, part = s.seconds ? way % 1 : way, vx = s.seconds && (s.x1 - s.x0) / s.seconds, vy = s.seconds && (s.y1 - s.y0) / s.seconds;
    const beside = hole && part >= hole.at ? hole : { x: 0, y: 0 };
    return { id: 1000 * (i + 1) + k + 100 * (Math.floor(way) % 9), owner: FOE, x: s.x0 + (s.x1 - s.x0) * part + beside.x, y: s.y0 + (s.y1 - s.y0) * part + beside.y, vx, vy, around: NOBODY, radius: 0, angle: 0, spin: 1, belt: NOBODY, young: 0, coming: true };
  }); }).concat(turning);
}

/** They circle around this planet, with the same room between all of them */
const ringOf = (planet: Planet, hold: number, places: readonly number[], radius: number, spin: 1 | -1): Star[] => places.map((id, i) => {
  // Nobody begins right at the side, where their name would lie upon somebody else
  const angle = Math.PI + ((i + (places.length > 1 ? 0.5 : 0)) * Math.PI * 2) / places.length;
  return { id, x: planet.x + cos(angle) * radius, y: planet.y + sin(angle) * radius, dx: -sin(angle) * spin, dy: cos(angle) * spin, hold, radius, angle, spin, dash: 0, rest: 0, out: NOBODY };
});
const ball = (id: number, x: number, y: number, vx = 0): Sphere => ({ id, owner: FOE, x, y, vx, vy: 0, around: NOBODY, radius: 0, angle: 0, spin: 1, belt: NOBODY, young: 0, coming: true });
/** Where its first row waits, rows one behind the other, so deep that no dash leads through, and how far apart */
const STORM = { from: 1, rows: 6, apart: 4.6 } as const;
/** The id of the sphere that hunts, and that of the head of the snake. Its links follow. */
export const HUNTER = 1, SNAKE = 500, WHEEL = 20_000, BALL = 700, COLOSSUS = 2;
/** How far apart they are */
const LINK = 2.7;
/** How many links it still has */
const linksOf = ({ level: { snake }, needs }: Laid, { got }: Trip): number => (snake ? Math.round((snake.links * (needs - got.length)) / needs) : 0);
function snakeOf(laid: Laid, trip: Trip): Sphere[] {
  const { way } = laid, many = linksOf(laid, trip);
  return Array.from({ length: many }, (_, i) => { const { x, y } = way[placeOn(way.length, trip.snake - i * LINK)]!; return { ...ball(SNAKE + i, x, y), ...(i === many - 1 && { owner: GOLD }) }; });
}
const placeOn = (length: number, far: number): number => ((Math.floor(far / STEP) % length) + length) % length;
/** Those of the streams, whoever hunts, and the storm */
function hostile(id: string, sky: Sky, tick: number, trip: Trip): Sphere[] {
  const { woken, hunter } = trip, laid = laidIn(id, sky), flowing = streaming(id, sky, tick),
    // A stream that goes through a wormhole has a part of its line outside of the sky
    spheres = laid.ends.length ? flowing.filter((s) => s.x > -3.01 && s.y > -3.01 * (sky.height / SKY.height) && s.x < sky.width + 3.01 && s.y < sky.height + 3.01 * (sky.height / SKY.height)) : flowing, { storm, snake } = laid.level;
  if (!hunter && !storm && !snake && !trip.balls.length) return spheres;
  const all = spheres.slice();
  if (hunter) all.push(ball(HUNTER, hunter.x, hunter.y));
  trip.balls.forEach((b, i) => { const s = { ...ball(BALL + i, b.x, b.y, b.vx), owner: b.foe ? FOE : NOBODY }; if (b.rests !== GONE) all.push(s); });
  if (snake) all.push(...snakeOf(laid, trip));
  if (storm) {
    // Everybody sees it before it comes
    const on = woken === NOBODY ? 0 : Math.max(0, (tick - woken) / RATE - storm.waits), grows = storm.speed / storm.quicker, speed = Math.min(on, grows) * storm.quicker;
    const front = STORM.from + (speed * Math.min(on, grows)) / 2 + storm.speed * Math.max(0, on - grows), many = Math.ceil(sky.height / STORM.apart);
    for (let row = 0; row < STORM.rows; row++) for (let i = 0; i <= many - (row % 2); i++) { const x = front - row * STORM.apart; if (x > -3 && x < sky.width + 3) all.push(ball(10_000 + row * 100 + i, x, ((i + (row % 2) / 2) * sky.height) / many, speed)); }
  }
  return all;
}

/** Everybody already circles around the first planet, with the same room between all of them: nothing happens until somebody lets go */
/** lit: the beacon of this level was reached in a try before, so it begins there */
export function createVoyage(id: string, places: readonly number[], seed: number, sky: Sky = SKY, lit = false): World {
  const laid = laidIn(id, sky), { level } = laid, plans = planIn(level.id, sky), { radius, spin } = level.start;
  const planets = plans.map((p) => ({ x: p.x, y: p.y, size: p.size, field: p.field, pull: p.pull ?? 0, vx: 0, vy: 0, ...(p.quick ? { quick: p.quick } : {}) })) as Planet[];
  moved(planets, plans, 0); beat(planets, plans, 0);
  plans.forEach((p, i) => { if (p.eight !== undefined) planets[i]!.eight = eightOf(planets, i, p.eight)!; });
  const home = (lit && level.beacon) || 0, trip: Trip = { lit, open: 0, got: [], woken: NOBODY, hunter: level.hunter ? { x: (level.hunter.x * sky.width) / SKY.width, y: (level.hunter.y * sky.height) / SKY.height } : null, snake: level.snake ? level.snake.links * LINK : NOBODY, hands: (level.clock?.hands ?? []).map(() => 0), wound: laid.marks.map(() => 0), seen: [], bright: 0, since: 0, edge: 0, back: 0, balls: ballsOf(laid, laid.places), pressed: laid.switches.map(() => 0), colossus: level.colossus ? { x: (level.colossus.x * sky.width) / SKY.width, y: (level.colossus.y * sky.height) / SKY.height, dx: 0, dy: 0, stunned: 0 } : null, held: {}, far: home };
  const stars = ringOf(planets[home]!, home, places, radius, spin);
  return { map: level.id, mode: 'voyage', sky: { ...sky }, tick: 0, rng: createRng(seed), planets, stars, spheres: hostile(level.id, sky, 0, trip), trip, ...(laid.ends.length && { mouths: endsAt(laid, 0, false) }), rings: [], waves: [], nextRing: Infinity, lastRing: null, next: 0, over: false, reached: NOBODY };
}

/** The place on a wall that is nearest */
export function nearestOn({ x0, y0, x1, y1 }: Wall, x: number, y: number): { x: number; y: number } {
  const wide = x1 - x0, high = y1 - y0, part = Math.min(1, Math.max(0, ((x - x0) * wide + (y - y0) * high) / (wide * wide + high * high || 1)));
  return { x: x0 + wide * part, y: y0 + high * part };
}
/** Fields that come and go */
function beat(planets: Planet[], plans: readonly PlanetPlan[], tick: number): void { plans.forEach(({ beat: it, field }, i) => { if (it) planets[i]!.field = beatAt(it, tick).on ? field : 0; }); }
/** The walls with the bars of the turnstiles as they stand in this step */
let bars: { laid: Laid; tick: number; walls: readonly Wall[] } | null = null;
function standing({ map, sky, tick }: World, walls: readonly Wall[]): readonly Wall[] {
  const laid = laidIn(map, sky);
  if (!laid.turnstiles.length) return walls;
  if (bars?.laid !== laid || bars.tick !== tick) bars = { laid, tick, walls: barsAt(laid, tick).flat() };
  return [...walls, ...bars.walls];
}
/** What of the walls a comet at this place touches: where it has to be instead, and away from what. null: nothing. */
export function wallAt(world: World, x: number, y: number): { x: number; y: number; nx: number; ny: number } | null {
  const least = VOYAGE.wall + STAR.size;
  const { walls, shut, grates } = laidIn(world.map, world.sky), now = world.trip!.open ? walls : shut;
  for (const wall of standing(world, grates.length ? [...now, ...grates] : now)) {
    const at = nearestOn(wall, x, y), far = hypot(x - at.x, y - at.y);
    if (far >= least) continue;
    const nx = far ? (x - at.x) / far : 1, ny = far ? (y - at.y) / far : 0;
    return { x: at.x + nx * least, y: at.y + ny * least, nx, ny };
  }
  return null;
}

/** What a level has of its own: whoever comes to it changes it */
function happens(world: World, trip: Trip, alive: readonly Star[], events: Happening[]): void {
  const laid = laidIn(world.map, world.sky), { level, fragments } = laid, { beacon, barrier, clock, door, hunter, snake, watch, collapse } = level, { marks } = laid, lever = barrier ?? door;
  const on = (planet: number): Star | undefined => alive.find((s) => s.out === NOBODY && s.hold === planet);
  trip.far = alive.reduce((far, s) => (s.out === NOBODY ? Math.max(far, s.hold) : far), trip.far);
  if (lever) {
    const by = on(lever.planet), { x, y } = world.planets[lever.planet]!;
    if (by && !trip.open) events.push({ type: 'open', star: by.id, x, y });
    trip.open = by ? lever.stays * RATE : Math.max(0, trip.open - 1);
  }
  for (const s of alive) if (s.out === NOBODY && s.hold !== NOBODY && !trip.seen.includes(s.hold)) trip.seen = [...trip.seen, s.hold];
  if (watch) {
    const by = on(watch.planet), { x, y } = world.planets[watch.planet]!;
    if (by && !trip.bright) events.push({ type: 'open', star: by.id, x, y });
    trip.bright = by ? watch.stays * RATE : Math.max(0, trip.bright - 1);
  }
  const first = beacon === undefined || trip.lit ? undefined : on(beacon);
  if (first) {
    const planet = world.planets[beacon!]!, out = world.stars.filter((s) => s.out !== NOBODY), { radius, spin } = level.start;
    trip.lit = true;
    events.push({ type: 'beacon', star: first.id, x: planet.x, y: planet.y });
    // They come back on the other side of whoever has done it
    ringOf(planet, beacon!, out.map((s) => s.id), radius, spin).forEach((s, i) => Object.assign(out[i]!, s));
  }
  fragments.forEach((f, i) => {
    const by = trip.got.includes(i) ? undefined : alive.find((s) => s.out === NOBODY && hypot(s.x - f.x, s.y - f.y) < VOYAGE.fragment);
    if (!by) return;
    trip.got = [...trip.got, i];
    events.push({ type: 'fragment', star: by.id, x: f.x, y: f.y, left: fragments.length - trip.got.length });
  });
  if (clock) {
    const now = handsNow(laid, trip);
    trip.hands = trip.hands.map((turn, i) => turn + now[i]! / RATE);
  }
  if (marks.length) {
    // Whoever lets go too early begins anew
    trip.wound = trip.wound.map((way, i) => { const by = on(marks[i]!); return trip.got.includes(i) ? 1 : by ? way + quickOf(world.planets[by.hold]!) / by.radius / RATE / (Math.PI * 2) : Math.max(0, way - 2 / RATE); });
    marks.forEach((planet, i) => {
      if (trip.wound[i]! < 1 || trip.got.includes(i)) return;
      const { x, y } = world.planets[planet]!;
      trip.got = [...trip.got, i]; trip.since = world.tick;
      if (collapse) trip.back += collapse.back;
      events.push({ type: 'fragment', star: on(planet)?.id ?? 0, x, y, left: laid.needs - trip.got.length });
    });
  }
  if (level.loose) {
    const held: Record<number, number> = {};
    for (const s of alive) {
      if (s.out !== NOBODY || s.hold === NOBODY || !s.hold) continue;
      const way = (trip.held[s.id] ?? 0) + quickOf(world.planets[s.hold]!) / s.radius / RATE / (Math.PI * 2);
      if (way < level.loose) { held[s.id] = way; continue; }
      letGo(world, s); events.push({ type: 'release', star: s.id });
    }
    trip.held = held;
  }
  for (const s of alive) { if (s.swift) s.swift--; laid.cushions.forEach((c, i) => cushioned(s, c, i, events)); }
  roll(world, trip, laid, standing(world, trip.open ? laid.walls : laid.shut), BALL, alive, events);
  stalks(world, trip, laid, alive);
  if (hunter && trip.hunter && trip.woken !== NOBODY) trip.hunter = hunting(world, trip.hunter, hunter.speed / RATE, alive, events);
  if (snake && trip.got.length < laid.needs) {
    const { way } = laid, before = trip.snake, gold = world.spheres.find((s) => s.owner === GOLD), by = gold && alive.find((s) => s.out === NOBODY && hypot(s.x - gold.x, s.y - gold.y) < VOYAGE.catches);
    trip.snake += snake.speeds[trip.got.length]! / RATE;
    // Whoever looks on sees each link go in on one side and come out on the other
    for (let i = linksOf(laid, trip) - 1; i >= 0; i--) for (let at = placeOn(way.length, before - i * LINK), to = placeOn(way.length, trip.snake - i * LINK); at !== to;) {
      const from = way[at]!;
      at = (at + 1) % way.length;
      const { jump, x, y } = way[at]!;
      if (jump !== undefined) events.push({ type: 'carried', sphere: SNAKE + i, mouth: jump ^ 1, x: from.x, y: from.y, toX: x, toY: y });
    }
    if (by) { trip.got = [...trip.got, trip.got.length]; events.push({ type: 'fragment', star: by.id, x: gold!.x, y: gold!.y, left: laid.needs - trip.got.length }); }
  }
}
/** Off a cushion one flies quicker for a while, and whoever holds on loses it */
function cushioned(s: Star, { x, y, r }: { x: number; y: number; r: number }, cushion: number, events: Happening[]): void {
  const far = hypot(s.x - x, s.y - y), least = r + STAR.size;
  if (far >= least || s.out !== NOBODY || s.hold !== NOBODY) return;
  const nx = far ? (s.x - x) / far : 1, ny = far ? (s.y - y) / far : 0, into = s.dx * nx + s.dy * ny;
  s.x = x + nx * least; s.y = y + ny * least;
  if (into >= 0) return;
  s.dx -= 2 * into * nx; s.dy -= 2 * into * ny; s.swift = VOYAGE.swiftly;
  events.push({ type: 'cushion', star: s.id, cushion, hard: 1, x: s.x - nx * STAR.size, y: s.y - ny * STAR.size });
}
/** Straight to whoever is nearest. Wormholes lead there as well, for it as for everybody, and through a wall without a gap nothing else does. */
function hunting({ map, sky, mouths = [] }: World, at: Mouth, way: number, alive: readonly Star[], events: Happening[]): Mouth {
  const { walls } = laidIn(map, sky);
  let best = Infinity, to: Mouth | null = null, into = NOBODY;
  const look = (far: number, where: Mouth, mouth: number): void => { if (far < best) { best = far; to = where; into = mouth; } }, far = (a: Mouth, b: Mouth): number => hypot(a.x - b.x, a.y - b.y);
  for (const s of alive) if (s.out === NOBODY) { if (!walls.some((w) => w.y0 < 0 && w.y1 > sky.height && (w.x0 - at.x) * (w.x0 - s.x) < 0)) look(far(at, s), s, NOBODY); mouths.forEach((m, i) => look(far(at, m) + far(mouths[i ^ 1]!, s), m, i)); }
  const goal = to as Mouth | null, left = goal ? far(at, goal) : 0;
  if (!goal || left <= way) {
    if (!goal || into === NOBODY) return at;
    const { x, y } = mouths[into ^ 1]!;
    events.push({ type: 'carried', sphere: HUNTER, mouth: into, x: at.x, y: at.y, toX: x, toY: y });
    return { x, y };
  }
  return { x: at.x + ((goal.x - at.x) * way) / left, y: at.y + ((goal.y - at.y) * way) / left };
}
/** What of the streams goes through a wormhole in this step */
function carries({ streams, ends }: Laid, tick: number, spheres: readonly Sphere[], events: Happening[]): void {
  let n = 0;
  for (const s of streams) {
    const hole = holeOf(s, ends);
    for (const at of s.at) {
      const sphere = spheres[n++]!, step = 1 / (s.seconds * RATE), part = (at + tick * step) % 1;
      if (hole && part >= hole.at && part - step < hole.at) events.push({ type: 'carried', sphere: sphere.id, mouth: s.hole!, x: sphere.x - hole.x, y: sphere.y - hole.y, toX: sphere.x, toY: sphere.y });
    }
  }
}

export function stepVoyage(world: World, pressed: readonly number[], events: Happening[]): void {
  world.tick++;
  const alive = world.stars.filter((s) => s.out === NOBODY), laid = laidIn(world.map, world.sky), { goal, level } = laid;
  const plans = planIn(world.map, world.sky);
  moved(world.planets, plans, world.tick);
  beat(world.planets, plans, world.tick);
  // A field that goes lets go of everybody
  for (const star of alive) if (star.hold !== NOBODY && !world.planets[star.hold]!.field) { letGo(world, star); events.push({ type: 'release', star: star.id }); }
  for (const star of alive) if (pressed.includes(star.id)) {
    const p = level.sling && star.hold !== NOBODY ? world.planets[star.hold]! : null, { radius } = star;
    press(world, star, events);
    if (p?.pull) star.swift = Math.round(DARK.sling * Math.min(1, Math.max(0, 1 - (radius - p.size - STAR.size) / (p.field - p.size - STAR.size))));
  }
  for (const star of alive) { if (star.hold !== NOBODY) circle(world, star, events); else fly(world, star, events); rested(star); passStar(world, star, events, VOYAGE.mouth); }
  for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) if (alive[i]!.out === NOBODY && alive[j]!.out === NOBODY) bump(world, alive[i]!, alive[j]!, events);
  const trip = world.trip!;
  if (trip.woken === NOBODY && events.some((e) => e.type === 'release')) trip.woken = world.tick;
  if (!world.over) happens(world, trip, alive, events);
  if (world.mouths) world.mouths = endsAt(laid, world.tick, trip.open > 0);
  world.spheres = hostile(world.map, world.sky, world.tick, trip);
  if (world.mouths) carries(laid, world.tick, streaming(world.map, world.sky, world.tick), events);
  if (world.over) return;
  // Whoever is through is through, also if something touches them in the same step
  const isOpen = trip.got.length === laid.needs, first = alive.find((s) => isOpen && s.out === NOBODY && hypot(s.x - goal.x, s.y - goal.y) < VOYAGE.goal);
  if (first) {
    world.over = true; world.reached = first.id;
    events.push({ type: 'reach', star: first.id, x: goal.x, y: goal.y });
    return;
  }
  const both = (STAR.size + SPHERE.size) * SPHERE.kill;
  for (const star of alive) if (star.out === NOBODY && !star.dash && !star.safe && world.spheres.some((s) => s.owner === FOE && hypot(s.x - star.x, s.y - star.y) < both)) goOut(world, star, NOBODY, events);
  const big = trip.colossus && trip.got.length < laid.needs ? trip.colossus : null;
  if (big) for (const star of alive) if (star.out === NOBODY && !star.dash && hypot(big.x - star.x, big.y - star.y) < BALLS.colossus[trip.got.length]! + STAR.size * SPHERE.kill) goOut(world, star, NOBODY, events);
  if (laid.flares.length) {
    const flares = flaresAt(laid, world.planets, trip, world.tick), now = trip.open ? laid.walls : laid.shut;
    for (const f of flares) {
      if (f.burns === 1) events.push({ type: 'flare', x: f.x, y: f.y });
      if (f.burns) for (const star of alive) if (star.out === NOBODY && !star.dash && !star.safe && burnt(f, star, now, world.planets)) goOut(world, star, NOBODY, events);
    }
  }
  if (level.collapse) { closes(trip, laid); for (const star of alive) if (star.out === NOBODY && isOutside(trip, world.sky, star)) goOut(world, star, NOBODY, events); }
  if (laid.beams.length || (level.clock && trip.got.length < laid.needs)) {
    const beams = beamsAt(laid, world.planets, trip.open ? laid.walls : laid.shut, world.tick, trip.hands), near = VOYAGE.beam + STAR.size * SPHERE.kill;
    for (const star of alive) if (star.out === NOBODY && !star.dash && !star.safe && beams.some((w) => { const at = nearestOn(w, star.x, star.y); return hypot(at.x - star.x, at.y - star.y) < near; })) goOut(world, star, NOBODY, events);
  }
  world.over = alive.every((s) => s.out !== NOBODY);
}
export const FIRST_LEVEL = LEVELS[0]!.id;
