/**
 * What is to be seen right now, as plain data: everything between two steps is blended here, so that src/view/draw.ts only paints and
 * tests/unit/steady.test.ts can look at the same things without a browser.
 */
import { DASH, fieldAt, HEIR, hypot, NOBODY, PAUSE, RATE, RING, SPHERE, STAR, SUPPLY, type Happening, type Match, type World } from '../sim/index.ts';
import { SIZES, TIMES } from './look.ts';

export interface SeenPlanet { x: number; y: number; size: number; field: number; hole: boolean; /** Places of those whom its field would hold, or holds */ near: number[] }
/** fill: 1 is dangerous for everybody but its owner, anything less does nothing yet. coming: how far its announcement at the edge is, 1: it is there. */
export interface SeenSphere { id: number; owner: number; x: number; y: number; coming: number; fill: number; /** It has just become somebody's: 0 to 1, and stays 1 */ taken: number }
export interface SeenStar {
  place: number; x: number; y: number; grown: number; turn: number; dash: boolean;
  /** It is still in the round */
  in: boolean;
  /** 1: the next dash is ready */
  ready: number;
  /** lit: it was dashing there */
  trail: { x: number; y: number; lit: number }[];
  /** How far it has won the round, 0 to 1 */
  won: number;
  /** It is out because of a black hole, and sinks into it */
  sunk: boolean;
  /** A press that did nothing was heard, 1 to 0 */
  heard: number;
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
export interface Picture { planets: SeenPlanet[]; spheres: SeenSphere[]; stars: SeenStar[]; rings: SeenRing[]; waves: SeenWave[]; ready: boolean; /** Seconds since the picture began, for what always moves */ time: number }

interface Spot { x: number; y: number }
interface Passed extends Spot { lit: number }
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Begins quickly and arrives slowly */
export const soft = (t: number): number => 1 - (1 - t) ** 3;

export class Scene {
  private world: World | null = null;
  private old = { planets: [] as Spot[], stars: [] as Spot[], spheres: new Map<number, Spot>(), waves: new Map<number, number>() };
  private trails = new Map<number, Passed[]>();
  private young = new Map<number, number>();
  /** When spheres were taken, in steps */
  private taken = new Map<number, number>();
  /** Rings that were used, and in which step. The rules do not know them any more. */
  private used: { id: number; x: number; y: number; at: number }[] = [];
  private running = new Map<number, SeenWave>();
  private ebbing: (SeenWave & { at: number })[] = [];
  private heard = new Map<number, number>();
  private time = 0;

  /** Before every step: where everything was */
  before({ world }: Match): void {
    if (this.world !== world) {
      this.world = world;
      this.trails.clear(); this.young.clear(); this.taken.clear(); this.used = []; this.running.clear(); this.ebbing = []; this.heard.clear();
    }
    this.old = {
      planets: world.planets.map(({ x, y }) => ({ x, y })), stars: world.stars.map(({ x, y }) => ({ x, y })),
      spheres: new Map(world.spheres.map(({ id, x, y }) => [id, { x, y }])), waves: new Map(world.waves.map((w) => [w.id, w.radius])),
    };
    for (const { id, x, y, out, dash } of world.stars) {
      const trail = this.trails.get(id) ?? [];
      if (out === NOBODY && world.tick) trail.push({ x, y, lit: dash ? 1 : 0 }); else trail.shift();
      if (trail.length > SIZES.trail) trail.shift();
      this.trails.set(id, trail);
    }
  }

  /** After every step */
  happened(events: readonly Happening[], { world }: Match): void {
    for (const e of events) {
      switch (e.type) {
        case 'ring': this.used.push({ id: e.ring, x: e.x, y: e.y, at: world.tick }); break;
        case 'refused': this.heard.set(e.star, this.time); break;
        case 'take': this.taken.set(e.sphere, world.tick); this.young.set(e.sphere, world.spheres.find((s) => s.id === e.sphere)?.young || SPHERE.young); break;
        default:
      }
    }
  }

  /** A wave that has reached all it had to runs on a little and fades */
  private ebb(waves: readonly SeenWave[], tick: number): SeenWave[] {
    for (const [id, wave] of this.running) if (!waves.some((w) => w.id === id)) { this.ebbing.push({ ...wave, at: tick }); this.running.delete(id); }
    for (const w of waves) this.running.set(w.id, w);
    this.ebbing = this.ebbing.filter((w) => tick - w.at < TIMES.ebbs * RATE);
    return this.ebbing.map(({ at, ...w }) => ({ ...w, radius: w.radius + (HEIR.speed * (tick - at)) / RATE, opacity: w.opacity * (1 - (tick - at) / RATE / TIMES.ebbs) }));
  }

  /** part: how far it is from the last step but one to the last, 0 to 1. seconds: since the last picture. */
  picture({ world, phase, left: still }: Match, part: number, seconds: number): Picture {
    this.time += seconds;
    const fresh = this.world === world, at = (old: Spot | undefined, now: Spot): Spot => (fresh && old ? { x: mix(old.x, now.x, part), y: mix(old.y, now.y, part) } : { x: now.x, y: now.y });
    const planets = world.planets.map((p, i): SeenPlanet => ({ ...at(this.old.planets[i], p), size: p.size, field: p.field, hole: p.pull > 0, near: [] }));
    const tick = fresh ? world.tick - 1 + part : world.tick;
    const over = phase === 'over' || phase === 'done', won = over ? Math.min(1, (PAUSE.over - still - 1 + part) / RATE / TIMES.won) : 0;
    const stars = world.stars.map((s, i): SeenStar => {
      const spot = at(this.old.stars[i], s), hole = s.out === NOBODY ? undefined : planets.find((p) => p.hole && hypot(p.x - s.x, p.y - s.y) < p.size + STAR.size + 1), gone = s.out === NOBODY ? 0 : (tick - s.out) / RATE / TIMES.gone, trail = this.trails.get(s.id) ?? [];
      const seen: SeenStar = {
        ...spot, place: s.id, grown: Math.max(0, 1 - Math.max(0, gone)), turn: (tick / RATE) * 1.5, dash: s.dash > 0, in: s.out === NOBODY,
        ready: s.dash ? 0 : 1 - Math.max(0, s.rest - part) / DASH.rest, trail: trail.concat({ ...spot, lit: s.dash ? 1 : 0 }), won: s.out === NOBODY ? Math.max(0, won) : 0, sunk: !!hole, heard: Math.max(0, 1 - (this.time - (this.heard.get(s.id) ?? -9)) / TIMES.heard),
      };
      if (hole) { const into = soft(Math.min(1, Math.max(0, gone))); seen.x = mix(spot.x, hole.x, into); seen.y = mix(spot.y, hole.y, into); }
      if (s.out !== NOBODY) return seen;
      const held = s.hold, field = held === NOBODY ? fieldAt(world.planets, s.x, s.y) : held;
      if (field !== NOBODY) planets[field]!.near.push(s.id);
      return seen;
    });
    const left = new Map(world.stars.filter((s) => s.out !== NOBODY).map((s) => [s.id, Math.min(0.5, Math.max(0, tick - s.out) / RATE)]));
    const waves = world.waves.map((w): SeenWave => { const radius = fresh ? mix(this.old.waves.get(w.id) ?? w.radius, w.radius, part) : w.radius; return { id: w.id, x: w.x, y: w.y, radius, owner: w.owner, opacity: w.from === NOBODY ? Math.min(1, (radius - RING.size) / 4, (RING.reach - radius) / 8) : Math.min(radius / 5, Math.max(0.25, 0.9 - radius / 120)) }; });
    return {
      planets, stars, ready: phase === 'ready', time: this.time,
      spheres: world.spheres.map((s): SeenSphere => ({
        id: s.id, owner: s.owner, ...at(this.old.spheres.get(s.id), s), coming: s.coming ? 1 - Math.max(0, s.coming - part) / SUPPLY.warning : 1,
        fill: s.owner === NOBODY ? 0 : 1 - Math.min(1, Math.max(left.get(s.owner) ?? 0, (s.young - part) / (this.young.get(s.id) ?? SPHERE.young))),
        taken: Math.min(1, Math.max(0, tick - (this.taken.get(s.id) ?? -1e9)) / RATE / TIMES.taken),
      })),
      rings: [
        ...world.rings.map(({ id, x, y, draw, stay }): SeenRing => ({ id, x, y, drawn: draw ? 1 - Math.max(0, draw + 1 - part) / (RING.draw + 1) : 1, opacity: Math.min(1, (stay + 1 - part) / RATE / TIMES.fades), used: 0 })),
        ...this.used.map(({ at, ...ring }): SeenRing => ({ ...ring, drawn: 1, opacity: 1, used: Math.max(0, tick - at) / RATE / TIMES.used })).filter((r) => r.used < 1),
      ],
      waves: [...waves, ...this.ebb(waves, tick)],
    };
  }
}
