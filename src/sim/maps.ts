/**
 * The maps, as data: a new one is a few lines here and a name in src/i18n/. The sky is 160 wide and 90 high, 0, 0 is at the top left.
 * On a screen of another shape their places move apart or together (planIn), sizes and fields stay.
 * Fields stay inside of the sky, unless a map says `beyond`: there whoever circles turns round at the edge.
 */
import type { Mouth } from './types.ts';
import { levelOf } from './levels.ts';
import { cos, sin } from './math.ts';
import { MOUTH, RATE, SKY, type Sky } from './numbers.ts';

export interface PlanetPlan {
  x: number; y: number; size: number; field: number;
  /** What it is, where its field would say something else: small ones are moons, large ones suns (src/view/space.ts). Only for the picture, no rule asks. */
  kind?: 'sun' | 'planet' | 'moon' | 'neutron';
  /** Goes around x, y as far as this, once in so many seconds. Less than 0: the other way. at: where it begins, in turns. */
  path?: {
    x: number; y: number; seconds: number; at: number;
    /** A moon: it circles around what goes this way, as far from it as radius, and so many times while that goes around once */
    moon?: { radius: number; times: number; at: number };
  };
  /** A black hole: whoever holds on gets so much nearer every second, and whoever touches it is out */
  pull?: number;
  /** One circles so many times as quick around it */
  quick?: number;
  /** Which planet it makes an eight with. Both say so, neither moves, and they stay as far from each other in every sky. */
  eight?: number;
  /** Only in a voyage: its field is there for so many seconds and then gone for so many, and how far that is at the beginning */
  beat?: { on: number; off: number; at: number };
}
export interface MapPlan {
  id: string;
  planets: PlanetPlan[];
  /** How many rings there can be at the same time */
  rings: number;
  /** Spheres that circle around a planet from the beginning: which one, how many, how far from its middle */
  circling?: { planet: number; count: number; radius: number }[];
  /** So many go around along the edge */
  belt?: number;
  /** The two ends of a wormhole, no field gets there */
  mouths?: readonly [Mouth, Mouth];
  beyond?: true;
}

const circle = (x: number, y: number, radius: number, seconds: number, at: number) => ({ x, y, path: { x: radius, y: radius, seconds, at } });

const EARTH = { x: 45, y: 24.3, seconds: 48, at: 0 };

export const MAPS: readonly MapPlan[] = [
  // One large planet in the middle, and four small ones that go around it on a wide ring
  {
    id: 'crown',
    planets: [{ x: 80, y: 45, size: 4.5, field: 19, kind: 'sun' }, ...[1, 3, 5, 7].map((at) => ({ x: 80, y: 45, size: 2, field: 10, path: { x: 58, y: 34, seconds: 40, at: at / 8 } }))],
    rings: 1,
    circling: [{ planet: 0, count: 3, radius: 16 }],
  },
  // Two equal ones that circle around the middle between them. Their fields always overlap: one can change over.
  {
    id: 'twins',
    planets: [{ ...circle(80, 45, 18, 32, 0), size: 3, field: 24, kind: 'sun' }, { ...circle(80, 45, 18, 32, 0.5), size: 3, field: 24, kind: 'sun' }, { x: 18, y: 18, size: 1.5, field: 11 }, { x: 142, y: 72, size: 1.5, field: 11 }],
    rings: 1,
  },
  // A planet with moons that have fields of their own
  {
    id: 'moons',
    planets: [{ x: 80, y: 45, size: 4, field: 19 }, { ...circle(80, 45, 34, 26, 0), size: 1.25, field: 10 }, { ...circle(80, 45, 34, 26, 1 / 3), size: 1.25, field: 10 }, { ...circle(80, 45, 34, 26, 2 / 3), size: 1.25, field: 10 }, { x: 17, y: 45, size: 2, field: 13 }, { x: 143, y: 45, size: 2, field: 13 }],
    rings: 1,
  },
  // Many small ones like stepping stones, nowhere much room for a dash
  {
    id: 'stones',
    planets: [[22, 20], [51, 16], [80, 20], [109, 16], [138, 20], [36, 45], [65, 45], [95, 45], [124, 45], [22, 70], [51, 74], [80, 70], [109, 74], [138, 70]].map(([x, y]) => ({ x: x!, y: y!, size: 1.25, field: 11 })),
    rings: 1,
  },
  // Hardly any planets, much empty sky, and three rings at once
  {
    id: 'rings',
    planets: [{ x: 48, y: 45, size: 2.5, field: 19 }, { x: 112, y: 45, size: 2.5, field: 19 }],
    rings: 3,
  },
  // A black hole in the middle: whoever holds on is drawn inwards and has to let go in time
  {
    id: 'hole',
    planets: [{ x: 80, y: 45, size: 5, field: 37, pull: 5 }, { x: 20, y: 20, size: 2, field: 13 }, { x: 140, y: 20, size: 2, field: 13 }, { x: 20, y: 70, size: 2, field: 13 }, { x: 140, y: 70, size: 2, field: 13 }],
    rings: 1,
  },
  // Two halves with a gate between them: two giants, whose bodies reach the edge and whose fields nearly meet
  {
    id: 'gate',
    planets: [{ x: 80, y: 11.5, size: 16.5, field: 29 }, { x: 80, y: 78.5, size: 16.5, field: 29 }, { x: 28, y: 26, size: 2, field: 15 }, { x: 28, y: 66, size: 2, field: 15 }, { x: 132, y: 26, size: 2, field: 15 }, { x: 132, y: 66, size: 2, field: 15 }],
    rings: 1,
    beyond: true,
  },
  // Planets that wander, so that no way is the same twice
  {
    id: 'wanderers',
    planets: [
      { x: 32, y: 45, size: 2, field: 14, path: { x: 12, y: 28, seconds: 31, at: 0 } }, { x: 128, y: 45, size: 2, field: 14, path: { x: 12, y: 28, seconds: -29, at: 0.5 } },
      { x: 80, y: 22.5, size: 2.5, field: 15, path: { x: 22, y: 5, seconds: 23, at: 0.25 } }, { x: 80, y: 67.5, size: 2.5, field: 15, path: { x: 22, y: 5, seconds: -25, at: 0.75 } },
    ],
    rings: 1,
  },
  // A belt of spheres that goes around along the edge
  {
    id: 'belt',
    planets: [{ x: 45, y: 45, size: 3, field: 21 }, { x: 80, y: 30, size: 1.5, field: 13 }, { x: 80, y: 60, size: 1.5, field: 13 }, { x: 115, y: 45, size: 3, field: 21 }],
    rings: 1,
    belt: 5,
  },
  // A tiny planet with a large field goes around a giant with a small one
  {
    id: 'unequal',
    planets: [{ x: 80, y: 45, size: 1.25, field: 16, kind: 'planet', path: { x: 46, y: 27, seconds: 36, at: 0.5 } }, { x: 80, y: 45, size: 7.5, field: 15.5, kind: 'sun' }],
    rings: 1,
    circling: [{ planet: 1, count: 1, radius: 12 }],
  },
  // A chain from one side to the other: whoever changes over in time never has to be outside
  {
    id: 'chain',
    planets: [[21, 60], [51, 32], [80, 57], [109, 32], [139, 60]].map(([x, y]) => ({ x: x!, y: y!, size: 2.25, field: 21 })),
    rings: 1,
  },
  // Four planets go around the middle together
  {
    id: 'carousel',
    planets: [0, 0.25, 0.5, 0.75].map((at) => ({ x: 80, y: 45, size: 2, field: 14, path: { x: 48, y: 26, seconds: 28, at } })),
    rings: 1,
    circling: [{ planet: 0, count: 1, radius: 9 }, { planet: 2, count: 1, radius: 9 }],
  },
  // A large one, a medium one around it, and a small one around that: three turns of the small one are one of the medium one, so it never gets between the two where the sky is low
  {
    id: 'earth',
    planets: [{ x: 80, y: 45, size: 5, field: 17, kind: 'sun' }, { x: 80, y: 45, size: 2.25, field: 10.5, kind: 'planet', path: EARTH }, { x: 80, y: 45, size: 1.25, field: 7, kind: 'moon', path: { ...EARTH, moon: { radius: 13.5, times: 3, at: 0.25 } } }],
    rings: 1,
  },
  // Out on the left and in again on the right: a wormhole with an end at each side
  {
    id: 'wormhole',
    planets: [{ x: 41, y: 45, size: 3, field: 17, kind: 'planet' }, { x: 119, y: 45, size: 3, field: 17, kind: 'planet' }, { x: 80, y: 20, size: 1.5, field: 13 }, { x: 80, y: 70, size: 1.5, field: 13 }],
    rings: 1,
    mouths: [{ x: 11, y: 45 }, { x: 149, y: 45 }],
  },
  // From one corner to the one farthest away
  {
    id: 'shortcut',
    planets: [{ x: 80, y: 45, size: 5, field: 20, kind: 'sun' }, { x: 42, y: 62, size: 2, field: 13 }, { x: 118, y: 28, size: 2, field: 13 }, { x: 52, y: 17, size: 1.5, field: 11 }, { x: 108, y: 73, size: 1.5, field: 11 }],
    rings: 1,
    mouths: [{ x: 17, y: 20 }, { x: 143, y: 70 }],
  },
  // A tiny star that holds half of the sky, and one circles quicker in it than anywhere else
  {
    id: 'neutron',
    planets: [{ x: 80, y: 45, size: 1.1, field: 35, quick: 1.5, kind: 'neutron' }, { x: 20, y: 20, size: 2, field: 13 }, { x: 140, y: 20, size: 2, field: 13 }, { x: 20, y: 70, size: 2, field: 13 }, { x: 140, y: 70, size: 2, field: 13 }],
    rings: 1,
  },
  // Two of them, whose fields overlap
  {
    id: 'lighthouses',
    planets: [{ x: 51, y: 45, size: 1.1, field: 30, quick: 1.5, kind: 'neutron' }, { x: 109, y: 45, size: 1.1, field: 30, quick: 1.5, kind: 'neutron' }, { x: 80, y: 14, size: 2, field: 11 }, { x: 80, y: 76, size: 2, field: 11 }],
    rings: 1,
  },
  // Two whose fields are one: whoever holds on flies an eight around both
  {
    id: 'eight',
    planets: [{ x: 66, y: 45, size: 3, field: 19, kind: 'planet', eight: 1 }, { x: 94, y: 45, size: 3, field: 19, kind: 'planet', eight: 0 }, { x: 20, y: 20, size: 2, field: 13 }, { x: 140, y: 20, size: 2, field: 13 }, { x: 20, y: 70, size: 2, field: 13 }, { x: 140, y: 70, size: 2, field: 13 }],
    rings: 1,
  },
  // An eight on each side, upright
  {
    id: 'eights',
    planets: [{ x: 42, y: 33, size: 2.5, field: 16, kind: 'planet', eight: 1 }, { x: 42, y: 57, size: 2.5, field: 16, kind: 'planet', eight: 0 }, { x: 118, y: 33, size: 2.5, field: 16, kind: 'planet', eight: 3 }, { x: 118, y: 57, size: 2.5, field: 16, kind: 'planet', eight: 2 }, { x: 80, y: 45, size: 2, field: 15 }],
    rings: 1,
  },
];

export const planOf = (id: string): MapPlan => MAPS.find((m) => m.id === id) ?? levelOf(id) ?? MAPS[0]!;
let last: { id: string; width: number; height: number; planets: PlanetPlan[] } | null = null;
/** The planets of a map in a sky of this shape: where they are is stretched, but fields stay inside of the sky */
export function planIn(id: string, { width, height }: Sky): readonly PlanetPlan[] {
  if (last?.id === id && last.width === width && last.height === height) return last.planets;
  const plan = planOf(id), wide = width / SKY.width, high = height / SKY.height;
  const inside = (at: number, field: number, length: number): number => (plan.beyond ? at : Math.min(length - field, Math.max(field, at)));
  const planets = plan.planets.map((p): PlanetPlan => {
    if (p.eight !== undefined) {
      // Both go to the same side, so the circles between them always touch
      const q = plan.planets[p.eight]!, mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, ox = Math.abs(p.x - mx), oy = Math.abs(p.y - my);
      return { ...p, x: inside(mx * wide, p.field + ox, width) + p.x - mx, y: inside(my * high, p.field + oy, height) + p.y - my };
    }
    if (!p.path) return { ...p, x: inside(p.x * wide, p.field, width), y: inside(p.y * high, p.field, height) };
    const x = p.x * wide, y = p.y * high;
    // A moon has to have the way of what it circles around, so its map leaves room for it in every sky
    if (p.path.moon) return { ...p, x, y, path: { ...p.path, x: p.path.x * wide, y: p.path.y * high } };
    return { ...p, x, y, path: { ...p.path, x: Math.min(p.path.x * wide, x - p.field, width - x - p.field), y: Math.min(p.path.y * high, y - p.field, height - y - p.field) } };
  });
  last = { id, width, height, planets };
  return planets;
}
export function mouthsIn(id: string, { width, height }: Sky): readonly Mouth[] | undefined {
  const inside = (at: number, length: number): number => Math.min(length - MOUTH.edge, Math.max(MOUTH.edge, at));
  return planOf(id).mouths?.map(({ x, y }) => ({ x: inside((x * width) / SKY.width, width), y: inside((y * height) / SKY.height, height) }));
}
/** Where a planet is after so many steps, and how it moves: lengths in a second */
export function placeOf({ x, y, path }: PlanetPlan, tick: number): { x: number; y: number; vx: number; vy: number } {
  if (!path) return { x, y, vx: 0, vy: 0 };
  const speed = (Math.PI * 2) / path.seconds, angle = path.at * Math.PI * 2 + (tick / RATE) * speed, at = { x: x + path.x * cos(angle), y: y + path.y * sin(angle), vx: -path.x * sin(angle) * speed, vy: path.y * cos(angle) * speed };
  if (!path.moon) return at;
  const { radius, times } = path.moon, turned = (path.moon.at + times * path.at) * Math.PI * 2 + (tick / RATE) * speed * times, quick = radius * speed * times;
  return { x: at.x + radius * cos(turned), y: at.y + radius * sin(turned), vx: at.vx - quick * sin(turned), vy: at.vy + quick * cos(turned) };
}
/** Where all planets are so many steps from now. Whatever looks ahead reckons with the way they go, not only with how they move now. */
export const ahead = <P extends { x: number; y: number }>(plans: readonly PlanetPlan[], planets: readonly P[], tick: number): readonly { x: number; y: number }[] => (plans.some((p) => p.path) ? planets.map((p, i) => (plans[i]!.path ? placeOf(plans[i]!, tick) : p)) : planets);
