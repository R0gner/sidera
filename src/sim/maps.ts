/**
 * The maps, as data: a new one is a few lines here and a name in src/i18n/. The sky is 160 wide and 90 high, 0, 0 is at the top left.
 * On a screen of another shape their places move apart or together (planIn), sizes and fields stay.
 * Fields stay inside of the sky, unless a map says `beyond`: there whoever circles turns round at the edge.
 */
import { cos, sin } from './math.ts';
import { RATE, SKY, type Sky } from './numbers.ts';

export interface PlanetPlan {
  x: number; y: number; size: number; field: number;
  /** Goes around x, y as far as this, once in so many seconds. Less than 0: the other way. at: where it begins, in turns. */
  path?: { x: number; y: number; seconds: number; at: number };
  /** A black hole: whoever holds on gets so much nearer every second, and whoever touches it is out */
  pull?: number;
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
  beyond?: true;
}

const circle = (x: number, y: number, radius: number, seconds: number, at: number) => ({ x, y, path: { x: radius, y: radius, seconds, at } });

export const MAPS: readonly MapPlan[] = [
  // One large planet in the middle, four small ones around it
  {
    id: 'crown',
    planets: [{ x: 80, y: 45, size: 4.5, field: 22 }, { x: 31, y: 21, size: 2, field: 14 }, { x: 129, y: 21, size: 2, field: 14 }, { x: 31, y: 69, size: 2, field: 14 }, { x: 129, y: 69, size: 2, field: 14 }],
    rings: 1,
    circling: [{ planet: 0, count: 3, radius: 16 }],
  },
  // Two equal ones close together, whose fields overlap: one can change over
  {
    id: 'twins',
    planets: [{ x: 61, y: 45, size: 3, field: 25 }, { x: 99, y: 45, size: 3, field: 25 }, { x: 18, y: 18, size: 1.5, field: 11 }, { x: 142, y: 72, size: 1.5, field: 11 }],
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
    planets: [{ x: 80, y: 45, size: 2.5, field: 37, pull: 5 }, { x: 20, y: 20, size: 2, field: 13 }, { x: 140, y: 20, size: 2, field: 13 }, { x: 20, y: 70, size: 2, field: 13 }, { x: 140, y: 70, size: 2, field: 13 }],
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
    belt: 10,
  },
  // A tiny planet with a large field next to a giant with a small one
  {
    id: 'unequal',
    planets: [{ x: 41, y: 45, size: 1.25, field: 29 }, { x: 112, y: 45, size: 10.5, field: 29 }],
    rings: 1,
    circling: [{ planet: 1, count: 2, radius: 25.5 }],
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
];

export const planOf = (id: string): MapPlan => MAPS.find((m) => m.id === id) ?? MAPS[0]!;
let last: { id: string; width: number; height: number; planets: PlanetPlan[] } | null = null;
/** The planets of a map in a sky of this shape: where they are is stretched, but fields stay inside of the sky */
export function planIn(id: string, { width, height }: Sky): readonly PlanetPlan[] {
  if (last?.id === id && last.width === width && last.height === height) return last.planets;
  const plan = planOf(id), wide = width / SKY.width, high = height / SKY.height;
  const inside = (at: number, field: number, length: number): number => (plan.beyond ? at : Math.min(length - field, Math.max(field, at)));
  const planets = plan.planets.map((p): PlanetPlan => {
    if (!p.path) return { ...p, x: inside(p.x * wide, p.field, width), y: inside(p.y * high, p.field, height) };
    const x = p.x * wide, y = p.y * high;
    return { ...p, x, y, path: { ...p.path, x: Math.min(p.path.x * wide, x - p.field, width - x - p.field), y: Math.min(p.path.y * high, y - p.field, height - y - p.field) } };
  });
  last = { id, width, height, planets };
  return planets;
}
/** Where a planet is after so many steps, and how it moves: lengths in a second */
export function placeOf({ x, y, path }: PlanetPlan, tick: number): { x: number; y: number; vx: number; vy: number } {
  if (!path) return { x, y, vx: 0, vy: 0 };
  const speed = (Math.PI * 2) / path.seconds, angle = path.at * Math.PI * 2 + (tick / RATE) * speed;
  return { x: x + path.x * cos(angle), y: y + path.y * sin(angle), vx: -path.x * sin(angle) * speed, vy: path.y * cos(angle) * speed };
}
