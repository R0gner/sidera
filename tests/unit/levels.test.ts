/** The voyage: every level can be done by one person alone, and the rules of being together */
import { expect, test } from 'vitest';
import { BALL, BALLS, DARK, flaresAt, lightOf, beamsAt, createMatch, createVoyage, DASH, FOE, GOLD, HUNTER, hypot, laidIn, LEVELS, NOBODY, planOf, RATE, skyOf, SNAKE, SPHERE, STAR, stepMatch, stepVoyage, VOYAGE, wallAt, type Happening, type Match, type Star, type World } from '../../src/sim/index.ts';
import { Scene } from '../../src/view/scene.ts';
import { replay } from '../../tools/levels/search.ts';
import proof from './levels.proof.json' with { type: 'json' };

const SKIES = { '4:3': 4 / 3, '16:9': 16 / 9, '21:9': 21 / 9 }, ways = proof as Record<string, Record<string, number[]>>;
const begin = (people: number, map: string = LEVELS[0]!.id): Match => createMatch(Array.from({ length: people }, (_, place) => ({ place, bot: null })), { length: 'normal', map, mode: 'voyage' }, 1, 16 / 9);
const until = (match: Match, phase: Match['phase'], most = 3000): Happening[] => { const all: Happening[] = []; for (let i = 0; i < most && match.phase !== phase; i++) all.push(...stepMatch(match, [])); expect(match.phase).toBe(phase); return all; };

for (const { id } of LEVELS) for (const [name, shape] of Object.entries(SKIES)) test(`${id} can be done alone in a sky of ${name}: otherwise npm run levels`, () => {
  const steps = replay(id, skyOf(shape), ways[id]?.[name] ?? []);
  expect(steps).not.toBe(NOBODY);
  // Nobody is through before others have looked
  expect(steps / RATE).toBeGreaterThan(3);
});
test('in every sky one begins safely, waits safely, and nothing lies in the way of the goal or outside', () => {
  for (const { id } of LEVELS) for (const shape of Object.values(SKIES)) {
    const sky = skyOf(shape), world = createVoyage(id, [0, 1, 2, 3, 4, 5, 6, 7], 1, sky), { goal, walls } = laidIn(id, sky), room = VOYAGE.goal + 1;
    expect(goal.x > room && goal.y > room && goal.x < sky.width - room && goal.y < sky.height - room, `${id} ${shape}`).toBe(true);
    for (const p of world.planets) expect(hypot(p.x - goal.x, p.y - goal.y), `${id} ${shape}`).toBeGreaterThan(p.size + VOYAGE.goal);
    for (let i = 0; i < 40 * RATE; i++) stepVoyage(world, [], []);
    expect(world.stars.every((s) => s.out === NOBODY && s.hold === 0), `${id} ${shape}`).toBe(true);
    for (const s of world.stars) for (const w of walls) expect(Math.min(hypot(s.x - w.x0, s.y - w.y0), hypot(s.x - w.x1, s.y - w.y1)), id).toBeGreaterThan(VOYAGE.wall + STAR.size - 0.01);
  }
});
test('a hostile sphere puts out whoever touches it, and not in a dash', () => {
  for (const dash of [0, 10]) {
    const world = createVoyage('streams', [0, 1], 1), events: Happening[] = [], foe = world.spheres.find((s) => s.y > 30 && s.y < 60)!;
    expect(foe.owner).toBe(FOE);
    Object.assign(world.stars[0]!, { x: foe.x - SPHERE.size, y: foe.y, dx: 1, dy: 0, hold: NOBODY, dash });
    stepVoyage(world, [], events);
    expect(events.some((e) => e.type === 'out')).toBe(!dash);
    expect(world.over).toBe(false);
  }
});
test('one at the goal is enough, then comes the next level, and after the last one it is celebrated', () => {
  const match = begin(3, LEVELS.at(-2)!.id);
  until(match, 'fly');
  Object.assign(match.world.stars[1]!, { out: 1 });
  const { goal } = laidIn(match.world.map, match.world.sky);
  const through = (): void => { Object.assign(match.world.stars[0]!, { x: goal.x, y: goal.y, hold: NOBODY }); };
  through();
  expect(stepMatch(match, []).map((e) => e.type)).toEqual(['reach', 'over']);
  until(match, 'ready');
  expect([match.world.map, match.tries]).toEqual([LEVELS.at(-1)!.id, 1]);
  expect(match.world.stars.every((s) => s.out === NOBODY)).toBe(true);
  until(match, 'fly');
  // A boss is at the end, and the goal waits for it
  match.world.trip!.got = Array.from({ length: laidIn(match.world.map, match.world.sky).needs }, (_, i) => i);
  Object.assign(match.world.stars[0]!, { ...laidIn(match.world.map, match.world.sky).goal, hold: NOBODY });
  until(match, 'done');
  expect(match.winner).toBe(0);
});
test('all out: the same level again within a second, and the tries are counted', () => {
  const match = begin(2, 'streams');
  until(match, 'fly');
  for (const s of match.world.stars) s.out = 1;
  let steps = 0;
  const released = (): boolean => { steps++; return stepMatch(match, [0]).some((e) => e.type === 'release'); };
  while (!released());
  // Somebody who goes on pressing flies again
  expect(steps).toBeLessThanOrEqual(RATE * 0.55);
  expect([match.world.map, match.tries]).toEqual(['streams', 2]);
});

// What the later levels have of their own. Sent somewhere: as if they had flown there.
const sent = (world: World, place: number, to: Partial<Star>): void => { Object.assign(world.stars[place]!, { hold: NOBODY, dx: 1, dy: 0, dash: 0, ...to }); };
const stepped = (world: World, steps = 1): Happening[] => { const all: Happening[] = []; for (let i = 0; i < steps; i++) stepVoyage(world, [], all); return all; };

test('the beacon brings back whoever is out, once, and the next try begins there', () => {
  const match = begin(3, 'beacon'), { beacon } = laidIn('beacon', match.world.sky).level;
  until(match, 'fly');
  const { world } = match, planet = world.planets[beacon!]!;
  for (const i of [1, 2]) world.stars[i]!.out = 1;
  sent(world, 0, { hold: beacon!, radius: 9, angle: 0, x: planet.x + 9, y: planet.y });
  expect(stepMatch(match, []).filter((e) => e.type === 'beacon')).toHaveLength(1);
  expect(world.stars.every((s) => s.out === NOBODY && s.hold === beacon)).toBe(true);
  world.stars[1]!.out = 1;
  expect(stepMatch(match, []).filter((e) => e.type === 'beacon')).toHaveLength(0);
  expect(world.stars[1]!.out).not.toBe(NOBODY);
  for (const s of world.stars) s.out = 1;
  until(match, 'ready');
  expect(match.world.trip!.lit).toBe(true);
  expect(match.world.stars.every((s) => s.hold === beacon)).toBe(true);
});
test('a new voyage begins at the first planet again, whatever was lit before', () => {
  expect(begin(2, 'beacon').world.stars.every((s) => s.hold === 0)).toBe(true);
});
test('the barrier is away while somebody holds on, and for a while after that', () => {
  const world = createVoyage('barrier', [0, 1], 1), { planet, stays, wall } = laidIn('barrier', world.sky).level.barrier!, lever = world.planets[planet]!, at = [wall.x0, (wall.y0 + wall.y1) / 2] as const;
  expect(wallAt(world, ...at)).not.toBeNull();
  sent(world, 0, { hold: planet, radius: 9, angle: 0, x: lever.x + 9, y: lever.y });
  expect(stepped(world, 5 * RATE).filter((e) => e.type === 'open')).toHaveLength(1);
  expect(wallAt(world, ...at)).toBeNull();
  sent(world, 0, { hold: 0, radius: 9, angle: 0, x: world.planets[0]!.x + 9, y: world.planets[0]!.y });
  stepped(world, stays * RATE - 1);
  expect(wallAt(world, ...at)).toBeNull();
  stepped(world, 1);
  expect(wallAt(world, ...at)).not.toBeNull();
});
test('the goal is shut until every fragment is found, by whomever', () => {
  const world = createVoyage('fragments', [0, 1, 2, 3], 1), { goal, fragments } = laidIn('fragments', world.sky);
  sent(world, 3, { ...goal, dash: 10 });
  expect(stepped(world).map((e) => e.type)).not.toContain('reach');
  world.stars[3]!.out = 1;
  const left: number[] = [];
  fragments.forEach((f, i) => { sent(world, i, { ...f, dash: 10 }); for (const e of stepped(world)) if (e.type === 'fragment') left.push(e.left); });
  expect(left).toEqual([2, 1, 0]);
  sent(world, 0, { ...goal, dash: 10 });
  expect(stepped(world).map((e) => e.type)).toContain('reach');
  expect(world.reached).toBe(0);
});
test('whoever hunts waits until somebody lets go, and then comes nearer to whoever is nearest', () => {
  const world = createVoyage('hunter', [0, 1], 1), far = (): number => { const h = world.spheres.find((s) => s.id === HUNTER)!; return Math.min(...world.stars.filter((s) => s.out === NOBODY).map((s) => hypot(s.x - h.x, s.y - h.y))); }, { speed } = laidIn('hunter', world.sky).level.hunter!;
  const before = { ...world.trip!.hunter! };
  stepped(world, RATE);
  expect(world.trip!.hunter).toEqual(before);
  stepVoyage(world, [0], []);
  const from = far();
  world.stars[0]!.out = 1;
  stepped(world, 4 * RATE);
  // The one who is left circles around its planet
  expect(from - far()).toBeGreaterThan(speed * 4 - 20);
  // It is not quicker than somebody who flies
  expect(speed).toBeLessThan(STAR.speed);
});
test('whoever lets go later still has time: for 4 seconds nobody is caught on the first circle, in every level and sky', () => {
  for (const { id } of LEVELS) for (const shape of Object.values(SKIES)) {
    const world = createVoyage(id, [0, 1, 2, 3, 4, 5, 6, 7], 1, skyOf(shape));
    stepVoyage(world, [0], []);
    // Only those who stay count, and nobody bumps into them
    world.stars = world.stars.slice(1);
    stepped(world, 4 * RATE);
    expect(world.stars.filter((s) => s.out !== NOBODY), `${id} ${shape}`).toEqual([]);
  }
});
test('the storm waits as well, then nobody can stay, and no dash leads through it', () => {
  const world = createVoyage('storm', [0], 1), rows = world.spheres.filter((s) => s.id >= 10_000);
  expect(rows.length).toBeGreaterThan(10);
  stepped(world, 20 * RATE);
  expect(world.stars[0]!.out).toBe(NOBODY);
  world.trip!.woken = world.tick;
  let steps = 0;
  for (; steps < 20 * RATE && !world.over; steps++) stepped(world);
  expect(world.over).toBe(true);
  // Time to go, and not to stay
  expect(steps / RATE).toBeGreaterThan(5); expect(steps / RATE).toBeLessThan(9);
  // In the middle of it, between any two: a dash is over before it is through
  for (const seconds of [7, 8.5, 10]) {
    const again = createVoyage('storm', [0], 1);
    again.trip!.woken = -seconds * RATE;
    stepped(again);
    const front = Math.max(...again.spheres.filter((s) => s.id >= 10_000).map((s) => s.x));
    for (let y = 20; y < 30; y++) { const one: World = structuredClone(again); sent(one, 0, { x: front + 4, y, dx: -1, dash: DASH.steps }); stepped(one, DASH.steps + 30); expect(one.over, `${seconds} s, ${y}`).toBe(true); }
  }
});
test('the way is known from planet to planet, for the music', () => {
  const world = createVoyage('walls', [0, 1], 1);
  stepped(world);
  expect(world.trip!.far).toBe(0);
  const p = world.planets[2]!;
  sent(world, 1, { hold: 2, radius: 9, angle: 0, x: p.x + 9, y: p.y });
  stepped(world);
  world.stars[1]!.out = 1;
  stepped(world);
  expect(world.trip!.far).toBe(2);
});
test('whoever the beacon brings back grows there, and is not drawn across the sky', () => {
  const match = begin(2, 'beacon'), scene = new Scene(), { beacon } = laidIn('beacon', match.world.sky).level;
  until(match, 'fly');
  const { world } = match, planet = world.planets[beacon!]!, step = (): void => { scene.before(match); scene.happened(stepMatch(match, []), match); };
  for (let i = 0; i < 30; i++) step();
  world.stars[1]!.out = world.tick;
  for (let i = 0; i < 5; i++) step();
  sent(world, 0, { hold: beacon!, radius: 9, angle: 0, x: planet.x + 9, y: planet.y });
  const grown: number[] = [];
  for (let i = 0; i < 40; i++) {
    step();
    for (const part of [0, 0.5]) { const s = scene.picture(match, part, 0).stars[1]!; grown.push(s.grown); for (const at of [s, ...s.trail]) expect(hypot(at.x - planet.x, at.y - planet.y)).toBeLessThan(11); }
  }
  expect(grown[0]).toBeLessThan(0.2); expect(grown.at(-1)).toBe(1);
  expect(grown).toEqual([...grown].sort((a, b) => a - b));
});

// The second world
test('wormholes lead to their own other end, and whoever has just come out is safe', () => {
  const world = createVoyage('pairs', [0], 1), ends = world.mouths!;
  for (const [i, e] of ends.entries()) {
    sent(world, 0, { x: e.x - 3, y: e.y, out: NOBODY });
    const through = stepped(world, 12).find((h) => h.type === 'through'), star = world.stars[0]!, to = ends[i ^ 1]!;
    expect(through, `${i}`).toMatchObject({ mouth: i });
    expect(hypot(star.x - to.x, star.y - to.y)).toBeLessThan(10);
    expect(star.dx).toBe(1);
    // Into something hostile
    const foe = world.spheres[0]!;
    Object.assign(star, { x: foe.x, y: foe.y, safe: 5 });
    expect(stepped(world).some((h) => h.type === 'out')).toBe(false);
  }
});
test('a stream goes through as well, and is hostile on both sides', () => {
  const world = createVoyage('counter', [0], 1), [a, b] = world.mouths!, carried = stepped(world, 16 * RATE).filter((e) => e.type === 'carried');
  expect(carried.length).toBe(laidIn('counter', world.sky).level.streams!.find((s) => s.hole)!.at.length);
  for (const e of carried) { expect(hypot(e.x - b!.x, e.y - b!.y)).toBeLessThan(0.2); expect(hypot(e.toX - a!.x, e.toY - a!.y)).toBeLessThan(0.2); }
});
test('the door: the end lies there while somebody holds on, and for a while after that', () => {
  const world = createVoyage('hold', [0], 1), { level, there } = laidIn('hold', world.sky), { planet, end, stays } = level.door!, lever = world.planets[planet]!, home = world.mouths![end]!;
  sent(world, 0, { hold: planet, radius: 7, angle: 0, x: lever.x + 7, y: lever.y });
  // As long as one likes
  stepped(world, 20 * RATE);
  expect(world.over).toBe(false);
  expect(world.mouths![end]).toEqual(there);
  sent(world, 0, { hold: 0, radius: 9, angle: 0, x: world.planets[0]!.x + 9, y: world.planets[0]!.y });
  stepped(world, stays * RATE - 1);
  expect(world.mouths![end]).toEqual(there);
  stepped(world, 2);
  expect(world.mouths![end]).toEqual(home);
});
test('whoever hunts comes through the wormhole, and not through a wall without a gap', () => {
  const world = createVoyage('follows', [0], 1), p = world.planets[2]!, wall = laidIn('follows', world.sky).walls[0]!, all: Happening[] = [];
  world.trip!.woken = 0;
  let x = world.trip!.hunter!.x;
  for (let i = 0; i < 20 * RATE && !all.some((e) => e.type === 'carried' && e.sphere === HUNTER); i++) {
    Object.assign(world.stars[0]!, { hold: 2, radius: 9, x: p.x + 9, y: p.y, out: NOBODY });
    stepVoyage(world, [], all);
    if (!all.some((e) => e.type === 'carried' && e.sphere === HUNTER)) x = world.trip!.hunter!.x;
    expect(x).toBeLessThan(wall.x0);
  }
  expect(world.trip!.hunter!.x).toBeGreaterThan(wall.x0);
});
test('the snake: its last link is no danger, each time it is caught it is shorter and quicker, and after three times the goal opens', () => {
  const world = createVoyage('snake', [0, 1], 1), { needs, goal } = laidIn('snake', world.sky), links = (): World['spheres'] => world.spheres.filter((s) => s.id >= SNAKE && s.id < SNAKE + 100), long = [links().length], way: number[] = [];
  for (let i = 0; i < needs; i++) {
    sent(world, 1, { ...goal, dash: 10 });
    expect(stepped(world).map((e) => e.type)).not.toContain('reach');
    const from = world.trip!.snake;
    stepped(world, RATE);
    way.push(world.trip!.snake - from);
    const gold = world.spheres.find((s) => s.owner === GOLD)!;
    expect(gold.id).toBe(SNAKE + links().length - 1);
    sent(world, 0, { x: gold.x, y: gold.y, safe: 0, out: NOBODY });
    sent(world, 1, { hold: 0, radius: 9, angle: 0 });
    const events = stepped(world);
    expect(events.filter((e) => e.type === 'fragment')).toMatchObject([{ star: 0, left: needs - 1 - i }]);
    expect(events.some((e) => e.type === 'out' && e.star === 0)).toBe(false);
    sent(world, 0, { hold: 0, radius: 9, angle: 3 });
    long.push(links().length);
  }
  expect(long).toEqual([27, 18, 9, 0]);
  expect(way[0]! < way[1]! && way[1]! < way[2]!).toBe(true);
  // Somebody who flies catches up with it
  expect(Math.max(...way)).toBeLessThan(STAR.speed);
  sent(world, 1, { ...goal, dash: 10 });
  expect(stepped(world).map((e) => e.type)).toContain('reach');
});

// The third world
test('a beam puts out whoever it meets, and not behind a wall or a planet', () => {
  const world = createVoyage('lighthouse', [0], 1), laid = laidIn('lighthouse', world.sky), { planet } = laid.beams[0]!, lamp = world.planets[planet]!;
  let free = 0, shade = 0;
  for (let i = 0; i < 12 * RATE; i++) {
    const [beam] = beamsAt(laid, world.planets, laid.walls, world.tick + 1, []), { x0, y0, x1, y1 } = beam!, long = hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / long, dy = (y1 - y0) / long;
    const at = (far: number): boolean => { const one: World = structuredClone(world); sent(one, 0, { x: lamp.x + dx * far - dy * 0.5, y: lamp.y + dy * far + dx * 0.5, dx, dy }); stepped(one); return one.stars[0]!.out !== NOBODY; };
    expect(at(8)).toBe(true); free++;
    const beyond = lamp.size + long + 6, x = lamp.x + dx * beyond, y = lamp.y + dy * beyond;
    if (long < 60 && x > 3 && x < 157 && y > 3 && y < 87 && world.planets.every((p) => hypot(p.x - x, p.y - y) > p.size + 3)) { expect(at(beyond), `${i}`).toBe(false); shade++; }
    stepped(world);
  }
  expect(free).toBeGreaterThan(100); expect(shade).toBeGreaterThan(50);
});
test('a field that goes lets go of everybody, and comes again', () => {
  const world = createVoyage('blink', [0], 1), i = 1, p = world.planets[i]!, { beat } = planOf('blink').planets[i]!;
  sent(world, 0, { hold: i, radius: 8, angle: 0, x: p.x + 8, y: p.y });
  expect(stepped(world, beat!.on * RATE - 2).some((e) => e.type === 'release')).toBe(false);
  expect(stepped(world, 4).some((e) => e.type === 'release')).toBe(true);
  expect(world.stars[0]!.hold).toBe(NOBODY); expect(p.field).toBe(0);
  stepped(world, beat!.off * RATE);
  expect(world.planets[i]!.field).toBeGreaterThan(0);
});
test('a turnstile pushes whoever is in its way, and puts nobody out', () => {
  const world = createVoyage('turnstile', [0], 1), { x, y } = laidIn('turnstile', world.sky).turnstiles[0]!;
  for (let i = 0; i < 20 * RATE; i++) {
    Object.assign(world.stars[0]!, { hold: NOBODY, ...(i % 60 ? {} : { x: x + 5, y: y + 5, dx: -0.6, dy: -0.8 }) });
    stepped(world);
    const s = world.stars[0]!;
    if (s.out !== NOBODY) { expect(world.spheres.some((o) => hypot(o.x - s.x, o.y - s.y) < 3)).toBe(true); Object.assign(s, { out: NOBODY }); world.over = false; }
    expect(Number.isFinite(s.x + s.y) && s.x > 0 && s.y > 0 && s.x < 160 && s.y < 90).toBe(true);
  }
});
test('the clock: once around each of the four, the quick hand gets quicker, and then both are gone', () => {
  const world = createVoyage('clock', [0], 1), { level, goal, needs } = laidIn('clock', world.sky), quick: number[] = [], left: number[] = [];
  for (const mark of level.clock!.marks) {
    const before = world.trip!.hands[1]!, p = world.planets[mark]!;
    sent(world, 0, { hold: mark, radius: 8, angle: 0, x: p.x + 8, y: p.y, safe: 1e6, out: NOBODY });
    stepped(world, 30);
    quick.push(Math.abs(world.trip!.hands[1]! - before));
    // Half a circle is not enough
    for (const e of stepped(world, 120)) if (e.type === 'fragment') left.push(e.left);
  }
  expect(left).toEqual([3, 2, 1, 0]); expect(world.trip!.got).toHaveLength(needs);
  expect(quick).toEqual([...quick].sort((a, b) => a - b));
  const still = world.trip!.hands.slice();
  sent(world, 0, { x: goal.x - 12, y: goal.y, safe: 0 });
  expect(stepped(world, 60).map((e) => e.type)).toContain('reach');
  expect(world.trip!.hands).toEqual(still);
});

test('a free ball flies off whoever comes against it and puts nobody out, and comes again where it was if it lies anywhere else', () => {
  const world = createVoyage('push', [0], 1), ball = (): { x: number; y: number; times: number } => world.trip!.balls[0]!, { x, y } = ball();
  stepped(world, 200); expect(ball()).toMatchObject({ x, y });
  sent(world, 0, { x: x - 6, y: y - 1.6, out: NOBODY });
  const all = stepped(world, 60);
  expect(all.filter((e) => e.type === 'push')).toHaveLength(1); expect(all.some((e) => e.type === 'out')).toBe(false);
  expect(ball().x).toBeGreaterThan(x + 8);
  for (let i = 0; i < 12 * RATE && !ball().times; i++) { stepped(world); world.stars[0]!.x = 5; world.stars[0]!.y = 5; }
  expect(ball()).toMatchObject({ x, y, times: 1 });
});
test('a hostile ball is pushed by a dash alone, which clears the way, and puts out everybody else', () => {
  for (const dash of [0, 14]) {
    const world = createVoyage('clear', [0, 1], 1), b = world.trip!.balls[0]!;
    sent(world, 0, { x: b.x - 5, y: b.y, dash });
    const all = stepped(world, 40).filter((e) => e.type === 'out' || e.type === 'push').map((e) => e.type);
    expect(new Set(all)).toEqual(new Set([dash ? 'push' : 'out']));
    expect(hypot(world.trip!.balls[0]!.x - b.x, world.trip!.balls[0]!.y - b.y) > 15).toBe(!!dash);
  }
});
test('a lock opens for a ball and for nobody else: for good, or for a while and then the ball is used up', () => {
  for (const [id, stays] of [['push', true], ['giveandtake', false]] as const) {
    const world = createVoyage(id, [0], 1), { switches, level } = laidIn(id, world.sky), { x, y } = switches[0]!, wall = level.lock!.wall, isShut = (): boolean => wallAt(world, wall.x0, 5) !== null;
    sent(world, 0, { x: x - 2, y }); stepped(world, 10); expect(isShut(), id).toBe(true);
    sent(world, 0, { hold: 0, radius: 9, angle: 0 });
    Object.assign(world.trip!.balls[0]!, { x: x - 6, y, vx: 20 });
    expect(stepped(world, 60).filter((e) => e.type === 'open'), id).toHaveLength(1); expect(isShut()).toBe(false);
    stepped(world, level.lock!.stays < 60 ? level.lock!.stays * RATE : 600);
    expect(isShut(), id).toBe(!stays); expect(world.trip!.balls[0]!.times, id).toBe(stays ? 0 : 1);
  }
});
test('a grate stops comets and no balls', () => {
  const world = createVoyage('longshot', [0], 1), { grates } = laidIn('longshot', world.sky), x = grates[0]!.x0;
  expect(wallAt(world, x, 20)).not.toBeNull();
  Object.assign(world.trip!.balls[0]!, { x: x - 6, y: 50, vx: 30 });
  stepped(world, 60);
  expect(world.trip!.balls[0]!.x).toBeGreaterThan(x + 5);
});
test('a loose field throws out whoever is once around, and the first planet does not', () => {
  const world = createVoyage('loose', [0], 1), p = world.planets[1]!;
  expect(stepped(world, 600).some((e) => e.type === 'release')).toBe(false);
  sent(world, 0, { hold: 1, radius: 9, angle: 0, x: p.x + 9, y: p.y, safe: 1e6 });
  const round = (Math.PI * 2 * 9) / STAR.speed * RATE;
  expect(stepped(world, Math.floor(round) - 3).some((e) => e.type === 'release')).toBe(false);
  expect(stepped(world, 6).filter((e) => e.type === 'release')).toHaveLength(1);
});
test('the colossus: each ball breaks one shell and throws it back, a comet breaks none, and after the last one the goal is open', () => {
  const world = createVoyage('colossus', [0, 1], 1), { needs } = laidIn('colossus', world.sky), left: number[] = [];
  sent(world, 1, { x: world.trip!.colossus!.x - BALLS.colossus[0]! - 3, y: world.trip!.colossus!.y });
  expect(stepped(world, 20).some((e) => e.type === 'out')).toBe(true);
  expect(world.trip!.got).toHaveLength(0);
  world.trip!.woken = 1;
  for (let i = 0; i < needs; i++) {
    world.trip!.colossus = { ...world.trip!.colossus!, x: 80, y: 45, stunned: 0 };
    const big = world.trip!.colossus;
    Object.assign(world.trip!.balls[0]!, { x: big.x - 16, y: big.y, vx: 40, vy: 0, rests: 0 });
    for (const e of stepped(world, 50)) if (e.type === 'fragment') left.push(e.left);
    // The last one leaves nothing that could fly off
    if (i + 1 < needs) expect(world.trip!.colossus!.x).toBeGreaterThan(big.x + 4);
  }
  expect(left).toEqual([2, 1, 0]);
  expect(world.spheres.filter((s) => s.id >= BALL && s.id < BALL + 10)).toHaveLength(3);
});

test('a sun glows before it burns, and behind a wall or outside of its circle nobody is hit', () => {
  const world = createVoyage('flare', [0, 1, 2], 1), { level, walls } = laidIn('flare', world.sky), f = level.flares![0]!, sun = world.planets[f.planet!]!, wall = walls[0]!;
  let glowed = 0;
  const hit = new Set<number>();
  for (let i = 0; i < f.seconds * RATE; i++) {
    // In the light, behind the wall below it, and just outside
    sent(world, 0, { x: sun.x, y: sun.y - 12 }); sent(world, 1, { x: (wall.x0 + wall.x1) / 2, y: wall.y0 + 4 }); sent(world, 2, { x: sun.x - f.reach - 1.5, y: sun.y });
    for (const e of stepped(world)) if (e.type === 'out') { hit.add(e.star); expect(glowed).toBeGreaterThanOrEqual(DARK.glows - 1); }
    glowed = flaresAt(laidIn('flare', world.sky), world.planets, world.trip!, world.tick)[0]!.glows ? glowed + 1 : glowed;
    if (hit.size) break;
  }
  expect([...hit]).toEqual([0]);
});
test('a dash does not last as long as a flare', () => { expect(DARK.burns).toBeGreaterThan(DASH.steps * 1.5); });
test('the picture shows exactly where a flare burns', () => {
  const world = createVoyage('flare', [0], 1), laid = laidIn('flare', world.sky), f = { ...flaresAt(laid, world.planets, world.trip!, 0)[0]! }, edge = lightOf(f, laid.walls, world.planets);
  expect(edge.some(([x, y]) => hypot(x - f.x, y - f.y) < f.reach - 2)).toBe(true);
  for (const [x, y] of edge) expect(hypot(x - f.x, y - f.y)).toBeLessThan(f.reach + 0.01);
});
test('a black hole throws the further the closer one was', () => {
  const swift = [22, 9].map((radius) => { const world = createVoyage('slingshot', [0], 1), p = world.planets[1]!; sent(world, 0, { hold: 1, radius, angle: 0, x: p.x + radius, y: p.y }); stepVoyage(world, [0], []); return world.stars[0]!.swift ?? 0; });
  expect(swift[0]).toBeLessThan(swift[1]! / 2);
});
test('the beacon lights up the sky for a while', () => {
  const world = createVoyage('watch', [0], 1), { watch } = laidIn('watch', world.sky).level;
  expect(world.trip!.bright).toBe(0);
  sent(world, 0, { hold: watch!.planet, radius: 9, angle: 0 });
  expect(stepped(world).filter((e) => e.type === 'open')).toHaveLength(1);
  sent(world, 0, { hold: 0, radius: 9, angle: 0 });
  stepped(world, watch!.stays * RATE - 2); expect(world.trip!.bright).toBeGreaterThan(0);
  stepped(world, 3); expect(world.trip!.bright).toBe(0);
});
test('the sky waits until somebody has let go, closes in, gives some of it back with each mark, and opens after the last one', () => {
  const world = createVoyage('collapse', [0, 1], 1), { level, needs, goal } = laidIn('collapse', world.sky), { marks, back } = level.collapse!;
  stepped(world, 300); expect(world.trip!.edge).toBe(0);
  world.trip!.woken = world.tick;
  const around = (i: number): void => { const p = world.planets[marks[i]!]!; sent(world, 0, { hold: marks[i]!, radius: 7, angle: 0, x: p.x + 7, y: p.y, safe: 1e6 }); };
  around(0);
  stepped(world, 60); sent(world, 1, { x: 2, y: 45 });
  const first = stepped(world); expect(first.filter((e) => e.type === 'out').map((e) => e.star)).toEqual([1]);
  expect(world.trip!.edge).toBeGreaterThan(0);
  for (let i = 0; i < needs; i++) {
    around(i);
    for (let k = 0; k < 200 && world.trip!.got.length <= i; k++) stepped(world);
    expect(world.trip!.got).toHaveLength(i + 1);
    const before = world.trip!.edge;
    stepped(world, Math.ceil((back / DARK.opens) * RATE)); expect(world.trip!.edge).toBeLessThan(before);
  }
  stepped(world, 300); expect(world.trip!.edge).toBe(0);
  sent(world, 0, { x: goal.x - 12, y: goal.y, out: NOBODY });
  expect(stepped(world, 60).map((e) => e.type)).toContain('reach');
});
test('in the dark everybody, the goal and all that is hostile are always to be seen, and a planet once somebody was there', () => {
  for (const { id, dark } of LEVELS) if (dark === true) {
    const match = begin(3, id), scene = new Scene();
    until(match, 'fly');
    Object.assign(match.world.stars[1]!, { hold: NOBODY, x: 80, y: 45 });
    const { voyage, spheres, stars } = scene.picture(match, 1, 0), { lights, opacity } = voyage!.dark!, isLit = (x: number, y: number, r: number): boolean => lights.some((l) => hypot(l.x - x, l.y - y) + r <= l.r + 0.01);
    expect(opacity).toBe(1);
    // What is hostile lies above the cover, so all of it has to be among the spheres
    expect(spheres.filter((s) => s.owner === FOE).length, id).toBe(match.world.spheres.length);
    for (const s of stars) expect(isLit(s.x, s.y, 12), id).toBe(true);
    expect(isLit(voyage!.goal.x, voyage!.goal.y, VOYAGE.goal + 2), id).toBe(true);
    const far = match.world.planets.at(-1)!, last = match.world.planets.length - 1;
    expect(isLit(far.x, far.y, far.field), id).toBe(false);
    match.world.trip!.seen = [0, last];
    const now = scene.picture(match, 1, 0).voyage!.dark!.lights; expect(now.some((l) => hypot(l.x - far.x, l.y - far.y) < 1 && l.r > far.field), id).toBe(true);
  }
});

test('nobody ever stands still: from the first step of a level everybody circles, and a press on the way there counts once they arrive', () => {
  const match = begin(2, 'streams'), where = (): string => match.world.stars.map((s) => `${s.x} ${s.y}`).join(), goes: number[] = [];
  let before = where();
  for (let i = 0; i < 200; i++) {
    const events = stepMatch(match, i === 3 || i === 5 ? [1] : []);
    if (events.some((e) => e.type === 'release')) goes.push(i);
    expect(where()).not.toBe(before);
    before = where();
  }
  // Two presses on the way are one
  expect(goes).toEqual([VOYAGE.lands - 1]);
  expect(match.world.tick).toBe(200);
});
test('from sky to sky it is one movement: the goal becomes the first planet, and nobody jumps', () => {
  const match = begin(3, 'orbits'), scene = new Scene(), { goal } = laidIn('orbits', match.world.sky);
  type Shown = { stars: { x: number; y: number }[]; slide: { x: number; y: number } | null };
  const seen: Shown[] = [], step = (): Happening[] => {
    scene.before(match);
    const events = stepMatch(match, []);
    scene.happened(events, match);
    const p = scene.picture(match, 1, 1 / RATE), slide = p.voyage!.slide;
    seen.push({ slide, stars: p.stars.map((s) => ({ x: s.x + (slide?.x ?? 0), y: s.y + (slide?.y ?? 0) })) });
    return events;
  };
  for (let i = 0; i < 150; i++) step();
  // One is out somewhere
  match.world.stars[2]!.out = match.world.tick;
  for (let i = 0; i < 80; i++) step();
  Object.assign(match.world.stars[0]!, { x: goal.x - 8, y: goal.y, dx: 1, dy: 0, hold: NOBODY });
  while (match.round === 1) step();
  const first = seen.length - 1, home = match.world.planets[0]!;
  expect([home.x + seen[first]!.slide!.x, home.y + seen[first]!.slide!.y].map(Math.round)).toEqual([goal.x, goal.y].map(Math.round));
  for (let i = 0; i < 100; i++) step();
  expect(seen.at(-1)!.slide).toBeNull();
  for (let i = first - 2; i < seen.length; i++) seen[i]!.stars.forEach((s, k) => expect(hypot(s.x - seen[i - 1]!.stars[k]!.x, s.y - seen[i - 1]!.stars[k]!.y), `${i - first} ${k}`).toBeLessThan(6));
});
