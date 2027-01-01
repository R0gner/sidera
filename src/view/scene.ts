/**
 * What is to be seen right now, as plain data: everything between two steps is blended here, so that src/view/draw.ts only paints and
 * tests/unit/steady.test.ts can look at the same things without a browser.
 */
import { atan2, cos, DASH, fieldAt, hypot, NOBODY, RATE, RING, sin, SPHERE, spinOf, STAR, wayOut, type Happening, type Match, type World } from '../sim/index.ts';
import { SIZES, TIMES } from './look.ts';

export interface SeenPlanet { x: number; y: number; size: number; field: number; hole: boolean; /** Places of those whom its field would hold, or holds */ near: number[] }
/** fill: 1 is dangerous for everybody but its owner. Less: it is on the way there, or on the way to be free. */
export interface SeenSphere { id: number; owner: number; x: number; y: number; grown: number; fill: number }
export interface SeenStar {
  place: number; x: number; y: number; grown: number; turn: number; dash: boolean;
  /** Where it flies to if nothing is pressed, or if it lets go. null: it is out. */
  aim: { x: number; y: number } | null;
  /** The circle it would get now */
  ghost: { x: number; y: number; radius: number; angle: number; spin: 1 | -1 } | null;
  /** 1: the next dash is ready */
  ready: number;
  trail: { x: number; y: number }[];
  /** A press that did nothing */
  shake: number;
}
export interface SeenRing { x: number; y: number; open: number }
export interface SeenWave { id: string; x: number; y: number; radius: number; owner: number; opacity: number }
export interface Puff { id: number; x: number; y: number; dx: number; dy: number; age: number; size: number; place: number }
export interface Picture { planets: SeenPlanet[]; spheres: SeenSphere[]; stars: SeenStar[]; rings: SeenRing[]; waves: SeenWave[]; puffs: Puff[]; ready: boolean; /** Seconds since the picture began, for what always moves */ time: number }

interface Spot { x: number; y: number }
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export class Scene {
  private world: World | null = null;
  private old = { planets: [] as Spot[], stars: [] as Spot[], spheres: new Map<number, Spot>(), waves: [] as number[] };
  private trails = new Map<number, Spot[]>();
  private young = new Map<number, number>();
  private born = new Map<number, number>();
  private shaken = new Map<number, number>();
  private puffs: Puff[] = [];
  private puffed = 0;
  private time = 0;

  /** Before every step: where everything was */
  before({ world }: Match): void {
    if (this.world !== world) {
      this.world = world;
      this.trails.clear(); this.young.clear(); this.born.clear(); this.shaken.clear();
      this.puffs = [];
    }
    this.old = {
      planets: world.planets.map(({ x, y }) => ({ x, y })), stars: world.stars.map(({ x, y }) => ({ x, y })),
      spheres: new Map(world.spheres.map(({ id, x, y }) => [id, { x, y }])), waves: world.waves.map((w) => w.radius),
    };
    for (const { id, x, y, out } of world.stars) {
      const trail = this.trails.get(id) ?? [];
      if (out === NOBODY && world.tick) trail.push({ x, y }); else trail.shift();
      if (trail.length > SIZES.trail) trail.shift();
      this.trails.set(id, trail);
    }
  }

  /** After every step */
  happened(events: readonly Happening[], { world }: Match): void {
    for (const e of events) {
      switch (e.type) {
        case 'refused': this.shaken.set(e.star, this.time); break;
        case 'take': this.young.set(e.sphere, world.spheres.find((s) => s.id === e.sphere)?.young ?? SPHERE.young); break;
        case 'more': this.born.set(e.sphere, this.time); break;
        case 'out': this.burst(e.x, e.y, e.star, 18, 26); break;
        case 'bounce': this.burst(e.x, e.y, e.star, 3, 9); break;
        case 'bump': this.burst(e.x, e.y, e.star, 4, 14); this.burst(e.x, e.y, e.other, 4, 14); break;
        default:
      }
    }
  }

  private burst(x: number, y: number, place: number, many: number, speed: number): void {
    for (let i = 0; i < many; i++) {
      const angle = ((i + Math.random()) * Math.PI * 2) / many, quick = speed * (0.4 + Math.random() * 0.6);
      this.puffs.push({ id: this.puffed++, x, y, dx: cos(angle) * quick, dy: sin(angle) * quick, age: 0, size: 0.5 + Math.random() * 0.6, place });
    }
  }

  /** part: how far it is from the last step but one to the last, 0 to 1. seconds: since the last picture. */
  picture({ world, phase }: Match, part: number, seconds: number): Picture {
    this.time += seconds;
    this.puffs = this.puffs.filter((p) => (p.age += seconds) < TIMES.puff);
    for (const p of this.puffs) { const slow = Math.exp(-3 * seconds); p.x += p.dx * seconds; p.y += p.dy * seconds; p.dx *= slow; p.dy *= slow; }
    const fresh = this.world === world, at = (old: Spot | undefined, now: Spot): Spot => (fresh && old ? { x: mix(old.x, now.x, part), y: mix(old.y, now.y, part) } : { x: now.x, y: now.y });
    const planets = world.planets.map((p, i): SeenPlanet => ({ ...at(this.old.planets[i], p), size: p.size, field: p.field, hole: p.pull > 0, near: [] }));
    const tick = fresh ? world.tick - 1 + part : world.tick;
    const stars = world.stars.map((s, i): SeenStar => {
      const spot = at(this.old.stars[i], s), gone = s.out === NOBODY ? 0 : (tick - s.out) / RATE / TIMES.gone, trail = this.trails.get(s.id) ?? [];
      const seen: SeenStar = {
        ...spot, place: s.id, grown: Math.max(0, 1 - Math.max(0, gone)), turn: (tick / RATE) * 1.5, dash: s.dash > 0, aim: null, ghost: null,
        ready: s.dash ? 0 : 1 - Math.max(0, s.rest - part) / DASH.rest, trail: trail.concat(spot), shake: Math.max(0, 1 - (this.time - (this.shaken.get(s.id) ?? -9)) / TIMES.shake),
      };
      if (s.out !== NOBODY) return seen;
      const held = s.hold, field = held === NOBODY ? fieldAt(world.planets, s.x, s.y) : held;
      if (field !== NOBODY) planets[field]!.near.push(s.id);
      if (held !== NOBODY) {
        const p = planets[held]!, way = wayOut({ angle: atan2(spot.y - p.y, spot.x - p.x), spin: s.spin }, world.planets[held]!);
        seen.aim = { x: way.dx, y: way.dy };
        return seen;
      }
      seen.aim = { x: s.dx, y: s.dy };
      if (field !== NOBODY) {
        const p = planets[field]!;
        seen.ghost = { x: p.x, y: p.y, radius: hypot(spot.x - p.x, spot.y - p.y), angle: atan2(spot.y - p.y, spot.x - p.x), spin: spinOf(s, world.planets[field]!) };
      }
      return seen;
    });
    return {
      planets, stars, puffs: this.puffs, ready: phase === 'ready', time: this.time,
      spheres: world.spheres.map((s): SeenSphere => ({
        id: s.id, owner: s.owner, ...at(this.old.spheres.get(s.id), s), grown: Math.min(1, (this.time - (this.born.get(s.id) ?? -9)) / TIMES.grow),
        fill: s.owner === NOBODY ? 0 : s.fade ? (0.8 * s.fade) / SPHERE.fade : 1 - s.young / (this.young.get(s.id) ?? SPHERE.young),
      })),
      rings: world.rings.map((r) => ({ x: r.x, y: r.y, open: 1 - r.rest / RING.rest })),
      waves: world.waves.map((w, i) => { const radius = fresh ? mix(this.old.waves[i] ?? w.radius, w.radius, part) : w.radius; return { id: `${w.ring}`, x: w.x, y: w.y, radius, owner: w.owner, opacity: Math.min(1, (RING.reach - radius) / 8) }; }),
    };
  }
}

/** For the line ahead: as far as SIZES.aim, and no farther than the edge of the sky or a planet */
export function aimLength(star: Spot, aim: Spot, planets: readonly SeenPlanet[]): number {
  let far = SIZES.gap + SIZES.aim;
  for (const p of planets) {
    const x = p.x - star.x, y = p.y - star.y, along = x * aim.x + y * aim.y, beside = x * x + y * y - along * along, least = (p.size + STAR.size) ** 2;
    if (along > 0 && beside < least) far = Math.min(far, along - Math.sqrt(least - beside));
  }
  return Math.max(SIZES.gap, far);
}
