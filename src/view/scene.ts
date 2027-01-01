/**
 * What is to be seen right now, as plain data: everything between two steps is blended here, so that src/view/draw.ts only paints and
 * tests/unit/steady.ts can look at the same things without a browser.
 */
import { BALL, BALLS, barsAt, flaresAt, lightOf, beamsAt, beatAt, DASH, endsAt, fieldAt, FOREVER, GOLD, handsNow, HEIR, HUNTER, hypot, laidIn, MOUTH, NOBODY, planOf, RATE, RING, SNAKE, SPHERE, STAR, thereOf, VOYAGE, type Happening, type Match, type PlanetPlan, type Sphere, type Star, type Wall, type World } from '../sim/index.ts';
import { DENT, SIZES, TIMES, WALL } from './look.ts';

export interface SeenPlanet { x: number; y: number; size: number; field: number; hole: boolean; /** What its map says it is, if it does */ kind?: PlanetPlan['kind']; /** It is half of an eight: where the other one is */ eight?: { x: number; y: number }; /** Places of those whom its field would hold, or holds */ near: number[]; /** Where somebody has bounced off it: towards which angle, and how deep it is pressed in there now, as a length. Less than 0: it swings out. */ dents: { angle: number; deep: number }[] }
/** fill: 1 is dangerous for everybody but its owner, anything less does nothing yet */
export interface SeenSphere { id: number; owner: number; x: number; y: number; fill: number; /** It has just become somebody's: 0 to 1, and stays 1 */ taken: number; /** Less than 1 while it goes into a wormhole or comes out of one */ grown?: number; /** How often it has gone through one */ trips?: number; /** Where the head of the snake looks */ turn?: number }
/** One end of a wormhole. What looks the same belongs together, in every mode: both ends of one are green. second: of another wormhole, which is orange and has another form as well. stirred: since something has gone through, 0 to 1, and stays 1. there: how much of it is, if it can be somewhere else. */
export interface SeenMouth { x: number; y: number; stirred: number; second?: boolean; there?: number }
export interface SeenStar {
  place: number; x: number; y: number; /** Where its head looks: where it flies to, and turning softly */ turn: number; grown: number; /** Seconds of the round, for flames: they wait in a pause */ time: number; dash: boolean;
  /** It is still in the round */
  in: boolean;
  /** 1: the next dash is ready */
  ready: number;
  /** Where it was in the last steps, newest last */
  trail: { x: number; y: number }[];
  /** Seconds that the dash has lasted, or the last one did. 0: none yet. */
  dashed: number;
  /** Since the next dash has become ready, 0 to 1, and stays 1 */
  told: number;
  /** How far it has won the round, 0 to 1 */
  won: number;
  /** It is out because of a black hole, and sinks into it */
  sunk: boolean;
  /** A press that did nothing was heard, 1 to 0 */
  heard: number;
  /** Just out of a wormhole nobody can put it out: how much is left of that, 1 to 0 */
  safe?: number;
  /** How often it has gone through a wormhole */
  trips?: number;
}
export interface SeenRing {
  id: number; x: number; y: number;
  /** How far it has drawn itself. 1: it is whole, gold and can be used. */
  drawn: number;
  /** Less than 1: nobody has come, and it goes */
  opacity: number;
  /** Since somebody flew through it, 0 to 1. Then it is gone. */
  used: number;
}
export interface SeenWave { id: number; x: number; y: number; radius: number; owner: number; opacity: number }
/** Where the edge of the sky gives way, because somebody has bounced off it. side: 0 above, 1 right, 2 below, 3 left. at: how far along it, from the left or from above. deep: outwards, less than 0: it swings back. */
export interface SeenWall { side: number; at: number; deep: number }
/** One level goes over into the next: what was there before, so far beside its place, and how much of it is left */
export interface SeenBefore { picture: Picture; x: number; y: number; opacity: number }
/** Only in a voyage. crew: everybody who plays, and whether they are still on their way. reached: seconds since somebody is through the goal, 0: nobody yet. */
export interface SeenVoyage {
  level: number; tries: number;
  /** Everything but the comets is so far beside its place, and so much of it is there */
  slide: { x: number; y: number; opacity: number } | null; before: SeenBefore | null;
  goal: { x: number; y: number }; walls: readonly Wall[]; crew: { place: number; in: boolean }[]; reached: number;
  /** lit: since somebody has reached it, 0 to 1, and stays 1 */
  beacon: { x: number; y: number; size: number; lit: number } | null;
  /** open: how much of it is away, 1 while somebody holds on to its planet. It closes as slowly as the time runs out. */
  barrier: { wall: Wall; x: number; y: number; size: number; open: number } | null;
  /** What turns. Of each there is as much as its opacity says: after a lost try the old one goes and the new one comes. */
  beams: (Wall & { opacity: number })[]; bars: (Wall & { opacity: number })[];
  /** The circles on which hostile spheres go round */
  wheels: { x: number; y: number; radius: number }[];
  /** Fields that come and go: how large they are, and how much is left until it changes */
  beats: { x: number; y: number; field: number; on: boolean; left: number }[];
  /** The planets of the clock. wound: how much of the way around it somebody has gone. lit: since it is done, 0 to 1, and stays 1. */
  marks: { x: number; y: number; size: number; wound: number; lit: number }[];
  /** x, y, size: the planet that moves an end of a wormhole, and to where. left: how much of its time is left, 1 while somebody holds on, 0: it is shut. */
  door: { x: number; y: number; size: number; to: { x: number; y: number }; left: number } | null;
  /** got: since somebody has found it, 0 to 1, and stays 1 */
  fragments: { x: number; y: number; got: number }[];
  /** stirred: how far it is swung out just now, because somebody came against it. Less than 0: in. */
  cushions: { x: number; y: number; r: number; stirred: number }[];
  /** They stop comets, and no balls */
  grates: readonly Wall[];
  /** What a ball opens. left: how much of the time of each switch is left, 1: for good or just now. open: how much of the wall is away. */
  lock: { wall: Wall; switches: { x: number; y: number; left: number }[]; open: number } | null;
  /** Fields that throw everybody out after a while. turns: of each who is on it how much they have left. */
  loose: { x: number; y: number; field: number; turns: { place: number; left: number }[] }[];
  /** The largest of all. shells: how many it still has. broken: since it has lost the last one, 0 to 1. size: with what is left. grown: 0 once nothing is left. */
  colossus: { x: number; y: number; size: number; shells: number; broken: number; grown: number } | null;
  /** Suns that flare up. edge: how far the light gets, with every shade. glows: how near the next flare is. burns: 1 when it begins, down to 0. opacity: how much of it is there at all. */
  flares: { x: number; y: number; reach: number; edge: [number, number][]; glows: number; burns: number; opacity: number }[];
  /** How far the sky has closed in, as a part of its half. null: it never does in this level. */
  closed: number | null;
  /** The star in the goal that falls into itself. left: how much of it there is, 1 to 0. */
  star: { left: number } | null;
  /** Black holes that throw */
  slings: { x: number; y: number; size: number; field: number }[];
  /** A cover over all that nobody sees: clear or not there at all, and nothing between them. opacity: less than 1 only while it comes and goes. around: only so far around this place, otherwise over the whole sky. lights: where one sees. */
  dark: { opacity: number; around: { x: number; y: number; r: number } | null; lights: { x: number; y: number; r: number }[] } | null;
  /** The planet that lights up the sky for a while. left: how much of its time is left. */
  watch: { x: number; y: number; size: number; left: number } | null;
  /** The same for all that the goal waits for, fragments or what the snake has lost */
  pieces: number[];
}
export interface Picture { voyage: SeenVoyage | null; walls: SeenWall[]; planets: SeenPlanet[]; mouths: SeenMouth[]; /** Those who are just going into a wormhole. They are somewhere else already. */ leaving: SeenStar[]; spheres: SeenSphere[]; stars: SeenStar[]; rings: SeenRing[]; waves: SeenWave[]; ready: boolean; /** Seconds since the picture began, for what always moves */ time: number }

interface Spot { x: number; y: number }
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Begins quickly and arrives slowly */
/** How far one sees in the dark: around a comet, around it where only the hunter brings the dark, around the goal and the ends of wormholes, and how far the dark of the hunter goes */
export const LIGHT = { comet: 19, near: 11, goal: 10, mouth: 8, hunter: 36 } as const;
export const soft = (t: number): number => 1 - (1 - t) ** 3;
/** Begins and arrives slowly */
const ease = (t: number): number => { const at = Math.min(1, Math.max(0, t)); return at * at * (3 - 2 * at); };
/** So much of the way to where it flies now it turns in a step */
const TURNS = 0.2;
const headingOf = ({ hold, angle, spin, dx, dy }: Star): number => (hold === NOBODY ? Math.atan2(dy, dx) : angle + (spin * Math.PI) / 2);
/** The short way round */
const around = (from: number, to: number): number => { const a = to - from; return a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); };
/** Pressed in, out, and at rest again. age: in seconds. */
const swing = (age: number): number => Math.sin(age * DENT.swings * 2 * Math.PI) * (1 - Math.min(1, age / TIMES.wobbles)) ** 2;

export class Scene {
  private world: World | null = null;
  private map = '';
  private old = { planets: [] as Spot[], stars: [] as Spot[], spheres: new Map<number, Spot>(), waves: new Map<number, number>(), colossus: null as Spot | null, edge: 0 };
  private trails = new Map<number, Spot[]>();
  private turns = new Map<number, { from: number; to: number }>();
  private dashed = new Map<number, number>();
  /** The step in which the next dash was ready */
  private told = new Map<number, number>();
  private young = new Map<number, number>();
  /** When spheres were taken, in steps */
  private taken = new Map<number, number>();
  /** Rings that were used, and in which step. The rules do not know them any more. */
  private used: { id: number; x: number; y: number; at: number }[] = [];
  /** Planets that somebody has bounced off, and in which step */
  private dents: { planet: number; angle: number; at: number }[] = [];
  /** The same for the edge of the sky. deep: as a length. */
  private walls: { side: number; along: number; deep: number; at: number }[] = [];
  /** What a level has of its own, and in which step it has happened */
  private since = new Map<string, number>();
  /** Who was out before this step */
  private gone = new Set<number>();
  private running = new Map<number, SeenWave>();
  private ebbing: (SeenWave & { at: number })[] = [];
  private heard = new Map<number, number>();
  /** Through a wormhole: who was it as they went in, from where to where in that step, and when that step began */
  private passed: { star?: Star; sphere?: Sphere; trips: number; /** How much of it was there: it may have come out only just now */ grown: number; from: Spot; to: Spot; into: Spot; trail: Spot[]; at: number }[] = [];
  /** How often, and when the last time. Stars have their place as a name, spheres "s" and their number. */
  private trips = new Map<string, { count: number; at: number }>();
  /** When something went through each end */
  private stirred: number[] = [];
  /** The door was open before this step */
  private open = false;
  /** What the snake has lost, and when */
  private shed: { spheres: { id: number; x: number; y: number }[]; at: number } | null = null;
  private time = 0;
  /** The last picture, and what of it is still there while everybody flies into the first circle of the next sky */
  private shown: Picture | null = null;
  private entry: { from: Picture; same: boolean; x: number; y: number; planets: Spot[] } | null = null;

  private clear(): void {
    this.trails.clear(); this.turns.clear(); this.dashed.clear(); this.told.clear(); this.young.clear(); this.taken.clear(); this.used = []; this.running.clear(); this.ebbing = []; this.heard.clear(); this.dents = []; this.walls = []; this.since.clear(); this.passed = []; this.trips.clear(); this.stirred = []; this.swung = []; this.open = false; this.shed = null; this.entry = null;
  }
  /** One movement from sky to sky: the goal of the one becomes the first planet of the other, or it is the same sky and everybody comes back. Nobody but the picture knows of it. */
  private enter(world: World): void {
    const from = this.shown, trails = new Map(this.trails), turns = new Map(this.turns), same = this.map === world.map, { voyage } = from ?? {};
    this.clear();
    this.world = world; this.map = world.map;
    this.old = { planets: world.planets.map(({ x, y }) => ({ x, y })), stars: world.stars.map(({ x, y }) => ({ x, y })), spheres: new Map(world.spheres.map(({ id, x, y }) => [id, { x, y }])), waves: new Map(), colossus: world.trip?.colossus ?? null, edge: world.trip?.edge ?? 0 };
    if (!from || !voyage) return;
    const x = same ? 0 : voyage.goal.x - world.planets[0]!.x, y = same ? 0 : voyage.goal.y - world.planets[0]!.y;
    this.entry = { from: { ...from, stars: from.stars.map((s) => ({ ...s, x: s.x - x, y: s.y - y })) }, same, x, y, planets: from.planets };
    for (const s of from.stars) if (s.in) { this.trails.set(s.place, (trails.get(s.place) ?? []).map((t) => ({ x: t.x - x, y: t.y - y }))); const turn = turns.get(s.place); if (turn) this.turns.set(s.place, turn); }
  }
  /** A ball that goes, and comes again where it was. It is another one then, nothing flies back. */
  private lying({ trip, tick: now }: World, { id, x, y }: Sphere, tick: number): Partial<SeenSphere> {
    const ball = trip?.balls[id - BALL];
    if (!ball || (!ball.rests && !ball.times)) return {};
    return { ...(ball.rests ? { grown: thereOf(ball, Math.min(0, tick - now)) } : {}), ...(ball.rests < 0 ? { x, y } : {}), ...(ball.times ? { trips: ball.times } : {}) };
  }
  /** What the snake has just lost turns gold and is gone, one link after the other */
  private lost(tick: number): SeenSphere[] {
    const { shed } = this;
    return shed ? shed.spheres.flatMap(({ id, x, y }, i) => { const grown = 1 - Math.max(0, (tick - shed.at) / RATE - (shed.spheres.length - 1 - i) * 0.04) / 0.35; return grown > 0 ? [{ id, x, y, owner: GOLD, fill: 0, taken: 1, grown: Math.min(1, grown), ...(this.trips.has(`s${id}`) ? { trips: this.trips.get(`s${id}`)!.count } : {}) }] : []; }) : [];
  }
  /** How far the way into the first circle is, 0 to 1 */
  private way(tick: number): number { const { entry } = this; return entry ? ease(tick / (entry.same ? VOYAGE.comes : VOYAGE.slides)) : 1; }
  /** Where somebody is on that way, who is here by the rules */
  private entering(place: number, now: Spot, tick: number): Spot {
    const from = this.entry?.from.stars.find((s) => s.place === place), way = from ? this.way(tick) : 1;
    return from && way < 1 ? { x: mix(from.x, now.x, way), y: mix(from.y, now.y, way) } : now;
  }
  /** How much of somebody is there on that way: whoever was out goes wholly, and comes from where that was */
  private appears(place: number, tick: number): number {
    const from = this.entry?.same ? this.entry.from.stars.find((s) => s.place === place) : undefined, late = this.entry && !this.entry.same ? this.entry.from.stars.find((s) => s.place === place && !s.in) : undefined;
    if (from) return Math.max(from.grown * (1 - tick / VOYAGE.seen), ease((tick - VOYAGE.seen) / (RATE * 0.2)));
    return late ? ease(tick / (RATE * 0.4)) : 1;
  }

  /** Before every step: where everything was */
  before({ world }: Match): void {
    if (this.world !== world) { this.clear(); this.world = world; this.map = world.map; }
    this.old = {
      planets: world.planets.map(({ x, y }) => ({ x, y })), stars: world.stars.map(({ x, y }) => ({ x, y })),
      spheres: new Map(world.spheres.map(({ id, x, y }) => [id, { x, y }])), waves: new Map(world.waves.map((w) => [w.id, w.radius])), colossus: world.trip?.colossus ?? null, edge: world.trip?.edge ?? 0,
    };
    this.open = (world.trip?.open ?? 0) > 0; this.bright = (world.trip?.bright ?? 0) > 0;
    this.gone = new Set(world.stars.filter((s) => s.out !== NOBODY).map((s) => s.id));
    for (const star of world.stars) {
      const from = this.turns.get(star.id)?.to ?? headingOf(star);
      this.turns.set(star.id, { from, to: star.out === NOBODY ? from + TURNS * around(from, headingOf(star)) : from });
    }
    for (const { id, out, dash, rest, ...now } of world.stars) {
      const trail = this.trails.get(id) ?? [], { x, y } = this.entering(id, now, world.tick);
      if (out === NOBODY && world.tick) trail.push({ x, y }); else trail.shift();
      if (trail.length > SIZES.trail) trail.shift();
      this.trails.set(id, trail);
      if (dash) this.dashed.set(id, (DASH.steps - dash) / RATE);
      if (rest === 1) this.told.set(id, world.tick + 1);
    }
  }

  private bright = false;
  /** Of each cushion: when somebody came against it, and how hard */
  private swung: { at: number; hard: number }[] = [];
  /** After every step */
  happened(events: readonly Happening[], { world }: Match): void {
    if (this.open && !world.trip?.open) this.since.set('shut', world.tick);
    if (this.bright && !world.trip?.bright) this.since.set('dims', world.tick);
    for (const e of events) {
      switch (e.type) {
        case 'ring': this.used.push({ id: e.ring, x: e.x, y: e.y, at: world.tick }); break;
        case 'bounce': if (e.planet !== NOBODY) this.dent(world, e.planet, e); else this.bulge(world, e.star, e); break;
        case 'cushion': this.swung[e.cushion] = { at: world.tick, hard: e.hard }; break;
        case 'through': this.pass(world, `${e.star}`, e, this.old.stars[world.stars.findIndex((s) => s.id === e.star)]!); break;
        case 'carried': this.pass(world, `s${e.sphere}`, e, this.old.spheres.get(e.sphere)); break;
        case 'ready': if (world.trip) this.enter(world); break;
        case 'refused': this.heard.set(e.star, this.time); break;
        case 'take': this.taken.set(e.sphere, world.tick); this.young.set(e.sphere, world.spheres.find((s) => s.id === e.sphere)?.young || SPHERE.young); break;
        case 'beacon': this.since.set(e.type, world.tick); this.back(world); break;
        case 'open': this.since.set(e.type, world.tick); break;
        case 'fragment':
          this.since.set(`fragment ${world.trip!.got.at(-1)!}`, world.tick);
          if (world.trip!.snake !== NOBODY) this.shed = { at: world.tick - 1, spheres: [...this.old.spheres].flatMap(([id, { x, y }]) => (id >= SNAKE && id < SNAKE + 100 && !world.spheres.some((s) => s.id === id) ? [{ id, x, y }] : [])) };
          break;
        default:
      }
    }
  }

  /** In the same step it flies into one end and out of the other. It is two things in the picture, and neither of them jumps. */
  private pass(world: World, name: string, e: Extract<Happening, { type: 'through' | 'carried' }>, old: Spot | undefined): void {
    const { tick } = world, from = old ? { ...old } : { x: e.x, y: e.y }, last = this.trips.get(name), count = last?.count ?? 0, star = e.type === 'through' ? world.stars.find((s) => s.id === e.star) : undefined, sphere = e.type === 'carried' ? world.spheres.find((s) => s.id === e.sphere) : undefined;
    this.passed = this.passed.filter((g) => tick - g.at < 2 * RATE * TIMES.passes);
    this.passed.push({ ...(star ? { star: { ...star } } : {}), ...(sphere ? { sphere: { ...sphere } } : {}), trips: count, grown: last ? Math.min(1, (tick - 1 - last.at) / RATE / TIMES.comes) : 1, from, to: { x: e.x, y: e.y }, into: world.mouths![e.mouth]!, trail: star ? [...(this.trails.get(star.id) ?? [])] : [], at: tick - 1 });
    this.trips.set(name, { count: count + 1, at: tick - 1 });
    this.stirred[e.mouth] = this.stirred[e.mouth ^ 1] = tick - 1;
    if (old) { old.x = e.toX - (e.x - from.x); old.y = e.toY - (e.y - from.y); }
    if (star) this.trails.set(star.id, []);
  }
  /** Where something is that goes in: as it was flying, and then slower into the middle */
  private sinking({ from, to, into, at, grown }: { from: Spot; to: Spot; into: Spot; at: number; grown: number }, tick: number): Spot & { grown: number } {
    const steps = tick - at, part = Math.min(1, Math.max(0, steps - 1) / RATE / TIMES.passes), way = soft(part);
    return steps < 1 ? { x: mix(from.x, to.x, steps), y: mix(from.y, to.y, steps), grown } : { x: mix(to.x, into.x, way), y: mix(to.y, into.y, way), grown: grown * (1 - part) };
  }

  private dent(world: World, planet: number, { x, y }: Spot): void {
    const p = world.planets[planet]!;
    this.dents = this.dents.filter((d) => world.tick - d.at < TIMES.wobbles * RATE);
    this.dents.push({ planet, angle: Math.atan2(y - p.y, x - p.x), at: world.tick });
  }
  /** In a corner both sides give way */
  private bulge({ tick, sky, stars }: World, place: number, { x, y }: Spot): void {
    const star = stars.find((s) => s.id === place)!, near = STAR.size + 0.01;
    this.walls = this.walls.filter((w) => tick - w.at < TIMES.wobbles * RATE);
    for (const [side, far, along, into] of [[0, y, x, star.dy], [1, sky.width - x, y, star.dx], [2, sky.height - y, x, star.dy], [3, x, y, star.dx]] as const) {
      // Whoever turns round on a circle does not fly anywhere
      if (far <= near) this.walls.push({ side, along, at: tick, deep: (WALL.light + WALL.hard * (star.hold === NOBODY ? Math.abs(into) : 0.5)) * (star.dash ? WALL.dash : 1) });
    }
  }
  private dentsOf(planet: number, tick: number): SeenPlanet['dents'] {
    let left: number = DENT.most;
    return this.dents.filter((d) => d.planet === planet).map(({ angle, at }) => {
      const age = Math.max(0, tick - at) / RATE, deep = DENT.deep * swing(age), now = Math.sign(deep) * Math.min(left, Math.abs(deep));
      left -= Math.abs(now);
      return { angle, deep: now };
    }).filter((d) => d.deep);
  }

  /** Whoever was out is somewhere else now: they grow there, and do not fly across the sky */
  private back({ stars, tick }: World): void {
    stars.forEach((s, i) => {
      if (!this.gone.has(s.id) || s.out !== NOBODY) return;
      this.old.stars[i] = { x: s.x, y: s.y };
      this.trails.set(s.id, []); this.turns.set(s.id, { from: headingOf(s), to: headingOf(s) });
      this.since.set(`back ${s.id}`, tick);
    });
  }
  /** How long ago something has happened, 0 to 1. What was so from the beginning of this try has no step, and is 1. */
  private past(what: string, tick: number): number { return Math.min(1, Math.max(0, tick - (this.since.get(what) ?? -1e9)) / RATE / TIMES.told); }
  /** A field that comes grows out of its planet, and goes back into it */
  private fieldOf(plan: PlanetPlan | undefined, field: number, size: number, tick: number): number {
    if (!plan?.beat) return field;
    const { on, left } = beatAt(plan.beat, tick), since = (1 - left) * (on ? plan.beat.on : plan.beat.off), there = soft(Math.min(1, since / 0.25));
    return size + (plan.field - size) * (on ? there : 1 - there);
  }
  /** What there is only in a voyage */
  private voyage({ world, round, tries }: Match, planets: readonly SeenPlanet[], tick: number, reached: number): SeenVoyage {
    const laid = laidIn(world.map, world.sky), { level, goal, walls, shut, fragments, there, needs, wheels, cushions, grates, switches } = laid, { lit, open, got, hands, wound, pressed, colossus, held } = world.trip!, { beacon, barrier, door, lock, loose, watch, collapse } = level, { edge, bright } = world.trip!;
    const since = (what: string): number => this.past(what, tick), { clock } = level, now = handsNow(laid, world.trip!), back = Math.max(0, world.tick - tick) / RATE, over = clock && got.length === needs ? 1 - soft(since(`fragment ${got.at(-1)}`)) : 1;
    const turns = <W extends Wall>(all: readonly W[], opacity = 1): (Wall & { opacity: number })[] => all.map(({ x0, y0, x1, y1 }) => ({ x0, y0, x1, y1, opacity }));
    const spot = (i: number): { x: number; y: number; size: number } => { const { x, y, size } = planets[i]!; return { x, y, size }; };
    const forever = lock && lock.stays === FOREVER, last = got.length ? since(`fragment ${got.at(-1)}`) : 1, was = this.old.colossus ?? colossus, part = 1 - back * RATE;
    return {
      cushions: cushions.map((c, i) => { const s = this.swung[i]; return { ...c, stirred: s ? 1.2 * s.hard * swing(Math.max(0, tick - s.at) / RATE) : 0 }; }), grates,
      lock: lock ? { wall: shut.at(-1)!, switches: switches.map(({ x, y }, i) => ({ x, y, left: forever && pressed[i] ? 1 : pressed[i]! / (lock.stays * RATE) })), open: open ? soft(since('open')) * (forever ? 1 : Math.min(1, open / RATE)) : 0 } : null,
      loose: loose ? planets.flatMap(({ x, y, field }, i) => (i && field ? [{ x, y, field, turns: world.stars.filter((s) => s.out === NOBODY && s.hold === i).map((s) => ({ place: s.id, left: Math.max(0, 1 - (held[s.id] ?? 0) / loose) })) }] : [])) : [],
      colossus: colossus && was ? { x: mix(was.x, colossus.x, part), y: mix(was.y, colossus.y, part), shells: needs - got.length, broken: last, size: BALLS.colossus[Math.min(needs - 1, got.length)]!, grown: got.length === needs ? 1 - soft(last) : 1 } : null,
      flares: flaresAt(laid, planets, world.trip!, tick).map((f) => ({ ...f, edge: lightOf(f, open ? walls : shut, world.planets.map((p, i) => ({ ...p, x: planets[i]!.x, y: planets[i]!.y }))), opacity: world.trip!.since && laid.flares[0]!.from !== undefined ? soft(last) : 1 })),
      closed: collapse ? mix(this.old.edge, edge, part) : null, star: collapse ? { left: (needs - got.length + (got.length ? 1 - soft(last) : 0)) / needs } : null,
      slings: level.sling ? planets.filter((p) => p.hole).map(({ x, y, size, field }) => ({ x, y, size, field })) : [],
      dark: level.dark ? { opacity: watch ? (bright ? 1 - soft(since('open')) : soft(since('dims'))) : 1, around: level.dark === 'hunter' ? { x: 0, y: 0, r: LIGHT.hunter } : null, lights: [] } : null,
      watch: watch ? { ...spot(watch.planet), left: bright / (watch.stays * RATE) } : null,
      level: round, tries: tries!, slide: null, before: null, goal, walls, reached, crew: world.stars.map((s) => ({ place: s.id, in: s.out === NOBODY })),
      beacon: beacon === undefined ? null : { ...spot(beacon), lit: lit ? since('beacon') : 0 },
      barrier: barrier ? { ...spot(barrier.planet), wall: shut.at(-1)!, open: open ? soft(since('open')) * (open / (barrier.stays * RATE)) : 0 } : null,
      beams: over ? turns(beamsAt(laid, world.planets.map((p, i) => ({ ...p, x: planets[i]!.x, y: planets[i]!.y })), open ? walls : shut, tick, hands.map((turn, i) => turn - now[i]! * back)), over) : [], bars: turns(barsAt(laid, tick).flat()), wheels: wheels.map(({ x, y, radius }) => ({ x, y, radius })),
      beats: planOf(world.map).planets.flatMap(({ beat, field }, i) => (beat ? [{ x: planets[i]!.x, y: planets[i]!.y, field, ...beatAt(beat, tick) }] : [])), marks: laid.marks.map((planet, i) => ({ ...spot(planet), wound: Math.min(1, wound[i]!), lit: got.includes(i) ? since(`fragment ${i}`) : 0 })),
      door: door ? { ...spot(door.planet), to: there!, left: open ? open / (door.stays * RATE) : 0 } : null,
      fragments: fragments.map((f, i) => ({ ...f, got: got.includes(i) ? since(`fragment ${i}`) : 0 })), pieces: Array.from({ length: needs }, (_, i) => (got.includes(i) ? since(`fragment ${i}`) : 0)),
    };
  }

  /** Where the ends of all wormholes are, and that of a door at both of its places: it goes from one to the other without being anywhere between them */
  private mouths(world: World, tick: number, part: number, fresh: boolean): SeenMouth[] {
    const seen = ({ x, y }: Spot, end: number): SeenMouth => ({ x, y, stirred: fresh && this.stirred[end] !== undefined ? Math.min(1, Math.max(0, tick - this.stirred[end]!) / RATE / TIMES.stirs) : 1 });
    if (!world.trip) return (world.mouths ?? []).map(seen);
    const laid = laidIn(world.map, world.sky), { door } = laid.level, kind = (m: SeenMouth, i: number): SeenMouth => ({ ...m, second: i > 1 });
    const before = endsAt(laid, world.tick - 1, false), now = endsAt(laid, world.tick, false), all = now.map((m, i) => kind(seen({ x: mix(before[i]!.x, m.x, part), y: mix(before[i]!.y, m.y, part) }, i), i));
    const { collapse } = laid.level;
    // What is left of the star is the way out
    if (collapse && world.trip.got.length === laid.needs) return [...all, { ...laid.goal, stirred: 1, there: soft(this.past(`fragment ${world.trip.got.at(-1)}`, tick)) }];
    if (!door) return all;
    const open = world.trip.open ? soft(this.past('open', tick)) : 1 - soft(this.past('shut', tick));
    return [...all.map((m, i) => (i === door.end ? { ...m, there: 1 - open } : m)), { ...kind(seen(laid.there!, door.end), door.end), there: open }];
  }

  /** A wave that has reached all it had to runs on a little and fades */
  private ebb(waves: readonly SeenWave[], tick: number): SeenWave[] {
    for (const [id, wave] of this.running) if (!waves.some((w) => w.id === id)) { this.ebbing.push({ ...wave, at: tick }); this.running.delete(id); }
    for (const w of waves) this.running.set(w.id, w);
    this.ebbing = this.ebbing.filter((w) => tick - w.at < TIMES.ebbs * RATE);
    return this.ebbing.map(({ at, ...w }) => ({ ...w, radius: w.radius + (HEIR.speed * (tick - at)) / RATE, opacity: w.opacity * (1 - (tick - at) / RATE / TIMES.ebbs) }));
  }

  /** part: how far it is from the last step but one to the last, 0 to 1. seconds: since the last picture. */
  picture(match: Match, part: number, seconds: number): Picture {
    const { world, phase, past } = match;
    this.time += seconds;
    const fresh = this.world === world, at = (old: Spot | undefined, now: Spot): Spot => (fresh && old ? { x: mix(old.x, now.x, part), y: mix(old.y, now.y, part) } : { x: now.x, y: now.y });
    const tick = fresh ? world.tick - 1 + part : world.tick;
    const plans = planOf(world.map).planets, planets = world.planets.map((p, i): SeenPlanet => ({ ...at(this.old.planets[i], p), size: p.size, field: this.fieldOf(plans[i], p.field, p.size, tick), hole: p.pull > 0, kind: plans[i]?.kind, near: [], dents: fresh ? this.dentsOf(i, tick) : [], ...(p.eight ? { eight: { x: world.planets[p.eight.other]!.x, y: world.planets[p.eight.other]!.y } } : {}) }));
    // Since something has come out of a wormhole, 0 to 1, and stays 1
    const come = (name: string): number => { const trip = fresh ? this.trips.get(name) : undefined; return trip ? Math.min(1, Math.max(0, tick - trip.at) / RATE / TIMES.comes) : 1; }, tripsOf = (name: string): { trips?: number } => { const trip = this.trips.get(name); return fresh && trip ? { trips: trip.count } : {}; };
    const won = phase === 'done' ? 1 : phase === 'over' ? Math.min(1, (past - 1 + part) / RATE / TIMES.won) : 0;
    const stars = world.stars.map((s, i): SeenStar => {
      const spot = this.entering(s.id, at(this.old.stars[i], s), tick), hole = s.out === NOBODY ? undefined : planets.find((p) => p.hole && hypot(p.x - s.x, p.y - s.y) < p.size + STAR.size + 1), gone = s.out === NOBODY ? 0 : (tick - s.out) / RATE / TIMES.gone, trail = this.trails.get(s.id) ?? [], turn = fresh ? this.turns.get(s.id) : undefined;
      const seen: SeenStar = {
        ...spot, place: s.id, turn: turn ? mix(turn.from, turn.to, part) : headingOf(s), grown: s.out === NOBODY ? Math.min(come(`${s.id}`), this.appears(s.id, tick), soft(this.past(`back ${s.id}`, tick))) : Math.max(0, 1 - Math.max(0, gone)), time: tick / RATE, dash: s.dash > 0, in: s.out === NOBODY, ...(s.safe ? { safe: Math.max(0, s.safe - part) / MOUTH.safe } : {}), ...tripsOf(`${s.id}`),
        ready: s.dash ? 0 : 1 - Math.max(0, s.rest - part) / DASH.rest, trail: trail.concat(spot), dashed: s.dash ? Math.max(0, DASH.steps - s.dash - 1 + part) / RATE : this.dashed.get(s.id) ?? 0, told: s.dash || s.rest ? 1 : Math.min(1, Math.max(0, tick - (this.told.get(s.id) ?? -1e9)) / RATE / TIMES.told), won: s.out === NOBODY ? Math.max(0, won) : 0, sunk: !!hole, heard: Math.max(0, 1 - (this.time - (this.heard.get(s.id) ?? -9)) / TIMES.heard),
      };
      if (hole) { const into = soft(Math.min(1, Math.max(0, gone))); seen.x = mix(spot.x, hole.x, into); seen.y = mix(spot.y, hole.y, into); }
      if (s.out !== NOBODY) return seen;
      const held = s.hold, field = held === NOBODY ? fieldAt(world.planets, s.x, s.y) : held;
      if (field === NOBODY) return seen;
      planets[field]!.near.push(s.id);
      // An eight is one field, so both halves of it have the same guests
      const { eight } = world.planets[field]!;
      if (eight) planets[eight.other]!.near.push(s.id);
      return seen;
    });
    const left = new Map(world.stars.filter((s) => s.out !== NOBODY).map((s) => [s.id, Math.min(0.5, Math.max(0, tick - s.out) / RATE)]));
    const waves = world.waves.map((w): SeenWave => { const radius = fresh ? mix(this.old.waves.get(w.id) ?? w.radius, w.radius, part) : w.radius; return { id: w.id, x: w.x, y: w.y, radius, owner: w.owner, opacity: w.from === NOBODY ? Math.min(1, (radius - RING.size) / 4, (RING.reach - radius) / 8) : Math.min(radius / 5, Math.max(0.25, 0.9 - radius / 120)) }; });
    const isReached = (world.reached ?? NOBODY) !== NOBODY;
    if (this.entry && this.way(tick) >= 1) this.entry = null;
    const going = fresh ? this.passed.filter((g) => tick - g.at < 1 + TIMES.passes * RATE) : [];
    const seen: Picture = {
      mouths: this.mouths(world, tick, part, fresh),
      leaving: going.flatMap((g): SeenStar[] => { const now = stars.find((s) => s.place === g.star?.id); if (!now) return []; const { grown, ...spot } = this.sinking(g, tick); return [{ ...now, ...spot, grown, in: true, sunk: true, won: 0, told: 1, heard: 0, safe: 0, trips: g.trips, trail: g.trail.concat(spot) }]; }),
      voyage: world.trip ? this.voyage(match, planets, tick, !isReached ? 0 : phase === 'done' ? Infinity : Math.max(0.01, (past - 1 + part) / RATE)) : null,
      walls: fresh ? this.walls.map((w) => ({ side: w.side, at: w.along, deep: w.deep * swing(Math.max(0, tick - w.at) / RATE) })).filter((w) => w.deep) : [],
      planets, stars, ready: phase === 'ready' && (!world.trip || (match.tries === 1 && !this.entry)), time: this.time,
      spheres: [...this.lost(tick), ...going.flatMap(({ sphere: s, ...g }): SeenSphere[] => (s ? [{ id: s.id, owner: s.owner, fill: s.owner === NOBODY ? 0 : 0.999, taken: 1, trips: g.trips, ...this.sinking(g, tick) }] : [])), ...world.spheres.map((s): SeenSphere => ({
        id: s.id, owner: s.owner, ...(s.id === SNAKE ? { turn: Math.atan2(s.vy, s.vx) } : {}), ...at(this.old.spheres.get(s.id), s), ...this.lying(world, s, tick), ...(come(`s${s.id}`) < 1 ? { grown: come(`s${s.id}`) } : {}), ...tripsOf(`s${s.id}`),
        fill: s.owner === NOBODY ? 0 : 1 - Math.min(1, Math.max(left.get(s.owner) ?? 0, (s.young - part) / (this.young.get(s.id) ?? SPHERE.young))),
        taken: Math.min(1, Math.max(0, tick - (this.taken.get(s.id) ?? -1e9)) / RATE / TIMES.taken),
      }))],
      rings: [
        ...world.rings.map(({ id, x, y, draw, stay }): SeenRing => ({ id, x, y, drawn: draw ? 1 - Math.max(0, draw + 1 - part) / (RING.draw + 1) : 1, opacity: Math.min(1, (stay + 1 - part) / RATE / TIMES.fades), used: 0 })),
        // What is left of the round before does not belong into the first picture of the next one
        ...(fresh ? this.used : []).map(({ at, ...ring }): SeenRing => ({ ...ring, drawn: 1, opacity: 1, used: Math.max(0, tick - at) / RATE / TIMES.used })).filter((r) => r.used < 1),
      ],
      waves: [...waves, ...(fresh ? this.ebb(waves, tick) : [])],
    };
    return (this.shown = this.lit(this.entry ? this.between(seen, this.entry, Math.max(0, tick)) : seen, world, tick));
  }
  /** Where one sees in the dark: around everybody, the goal, all that shines, and every planet somebody has been to */
  private lit(seen: Picture, { trip, planets: real }: World, tick: number): Picture {
    const { voyage } = seen;
    if (!voyage?.dark) return seen;
    const { slide, goal, flares } = voyage, by = slide ?? { x: 0, y: 0 }, hunter = seen.spheres.find((s) => s.id === HUNTER), { dark } = voyage;
    const still = [{ ...goal, r: LIGHT.goal }, ...seen.planets.flatMap((p, i) => (i && !trip!.seen.includes(i) && (voyage.watch?.x !== p.x || voyage.watch.y !== p.y) ? [] : [{ x: p.x, y: p.y, r: real[i]!.field + 2 }])), ...seen.mouths.map((m) => ({ x: m.x, y: m.y, r: LIGHT.mouth })), ...flares.map((f) => ({ x: f.x, y: f.y, r: f.burns ? f.reach : 0 }))];
    const lights = [...seen.stars.filter((s) => s.grown > 0).map((s) => ({ x: s.x, y: s.y, r: (dark.around ? LIGHT.near : LIGHT.comet) * s.grown })), ...still.map((l) => ({ ...l, x: l.x + by.x, y: l.y + by.y }))].filter((l) => l.r > 0);
    return { ...seen, voyage: { ...voyage, dark: { ...dark, lights, opacity: dark.opacity * (slide ? slide.opacity : 1), around: dark.around && hunter ? { x: hunter.x + by.x, y: hunter.y + by.y, r: dark.around.r * (trip!.woken === NOBODY ? 0.55 : 0.55 + 0.45 * ease((tick - trip!.woken) / RATE)) } : dark.around } } };
  }
  /** What of the sky before is still there, and how much of the next one */
  private between(seen: Picture, { from, same, x, y, planets }: NonNullable<Scene['entry']>, tick: number): Picture {
    const way = this.way(tick), voyage = seen.voyage!, old = from.voyage!, stars = seen.stars.map((s) => { const was = from.stars.find((f) => f.place === s.place); return was ? { ...s, won: was.won * (1 - way) } : s; });
    const reached = old.reached ? old.reached + tick / RATE : 0, left: Picture = { ...from, stars: [], leaving: [], waves: [], rings: [], time: seen.time, voyage: { ...old, slide: null, before: null, reached } };
    if (!same) return { ...seen, stars, voyage: { ...voyage, slide: { x: x * (1 - way), y: y * (1 - way), opacity: ease(way * 1.6) }, before: { picture: left, x: -x * way, y: -y * way, opacity: 1 - ease(way * 1.25 - 0.25) } } };
    // The same sky: planets glide to where they begin, and what is hostile goes there and comes here
    const fades = ease(tick / (RATE * 0.35)), faded = (all: SeenVoyage['beams'], much: number): SeenVoyage['beams'] => all.map((w) => ({ ...w, opacity: w.opacity * much })).filter((w) => w.opacity > 0), hunter = from.spheres.find((s) => s.id === HUNTER);
    return {
      ...seen, stars, planets: seen.planets.map((p, i) => ({ ...p, x: mix(planets[i]!.x, p.x, way), y: mix(planets[i]!.y, p.y, way) })),
      spheres: seen.spheres.map((s) => (s.id === HUNTER && hunter ? { ...s, x: mix(hunter.x, s.x, way), y: mix(hunter.y, s.y, way) } : { ...s, grown: fades })),
      voyage: {
        ...voyage, beams: [...faded(old.beams, 1 - fades), ...faded(voyage.beams, fades)], bars: [...faded(old.bars, 1 - fades), ...faded(voyage.bars, fades)],
        marks: voyage.marks.map((m, i) => ({ ...m, wound: Math.max(m.wound, old.marks[i]!.wound * (1 - way)), lit: Math.max(m.lit, old.marks[i]!.lit * (1 - way)) })), barrier: voyage.barrier && { ...voyage.barrier, open: Math.max(voyage.barrier.open, old.barrier!.open * (1 - way)) }, fragments: voyage.fragments.map((f, i) => ({ ...f, got: Math.max(f.got, old.fragments[i]!.got * (1 - way)) })), pieces: voyage.pieces.map((got, i) => Math.max(got, old.pieces[i]! * (1 - way))),
        closed: voyage.closed === null ? null : Math.max(voyage.closed, (old.closed ?? 0) * (1 - way)), star: voyage.star && { left: mix(old.star!.left, voyage.star.left, way) }, flares: [...old.flares.map((f) => ({ ...f, opacity: f.opacity * (1 - fades) })), ...voyage.flares.map((f) => ({ ...f, opacity: f.opacity * fades }))].filter((f) => f.opacity > 0),
        dark: voyage.dark && old.dark ? { ...voyage.dark, opacity: mix(old.dark.opacity, voyage.dark.opacity, way) } : voyage.dark,
        colossus: voyage.colossus && old.colossus ? { ...voyage.colossus, x: mix(old.colossus.x, voyage.colossus.x, way), y: mix(old.colossus.y, voyage.colossus.y, way), size: mix(old.colossus.size * old.colossus.grown, voyage.colossus.size, way) } : voyage.colossus,
        lock: voyage.lock && old.lock ? { ...voyage.lock, open: old.lock.open * (1 - way), switches: voyage.lock.switches.map((s, i) => ({ ...s, left: old.lock!.switches[i]!.left * (1 - way) })) } : voyage.lock,
        before: fades < 1 ? { picture: { ...left, planets: [], mouths: [], voyage: null, spheres: from.spheres.filter((s) => s.id !== HUNTER).map((s) => ({ ...s, grown: 1 - fades })) }, x: 0, y: 0, opacity: 1 } : null,
      },
    };
  }
}
