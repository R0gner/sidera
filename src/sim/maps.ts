/**
 * The maps, as data: a new one is a few lines here and a name in src/i18n/. The sky is 160 wide and 90 high, 0, 0 is at the top left.
 * Fields stay inside of the sky, unless a map says `beyond`: there whoever circles turns round at the edge.
 */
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
  rings: { x: number; y: number }[];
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
    planets: [{ x: 80, y: 45, size: 9, field: 22 }, { x: 31, y: 21, size: 4, field: 14 }, { x: 129, y: 21, size: 4, field: 14 }, { x: 31, y: 69, size: 4, field: 14 }, { x: 129, y: 69, size: 4, field: 14 }],
    rings: [{ x: 80, y: 11 }, { x: 80, y: 79 }],
    circling: [{ planet: 0, count: 3, radius: 16 }],
  },
  // Two equal ones close together, whose fields overlap: one can change over
  {
    id: 'twins',
    planets: [{ x: 61, y: 45, size: 6, field: 25 }, { x: 99, y: 45, size: 6, field: 25 }, { x: 18, y: 18, size: 3, field: 11 }, { x: 142, y: 72, size: 3, field: 11 }],
    rings: [{ x: 18, y: 70 }, { x: 142, y: 20 }],
  },
  // A planet with moons that have fields of their own
  {
    id: 'moons',
    planets: [{ x: 80, y: 45, size: 8, field: 19 }, { ...circle(80, 45, 33, 26, 0), size: 2.5, field: 10 }, { ...circle(80, 45, 33, 26, 1 / 3), size: 2.5, field: 10 }, { ...circle(80, 45, 33, 26, 2 / 3), size: 2.5, field: 10 }, { x: 17, y: 45, size: 4, field: 13 }, { x: 143, y: 45, size: 4, field: 13 }],
    rings: [{ x: 18, y: 78 }, { x: 142, y: 12 }],
  },
  // Many small ones like stepping stones, nowhere much room for a dash
  {
    id: 'stones',
    planets: [[22, 20], [51, 16], [80, 20], [109, 16], [138, 20], [36, 45], [65, 45], [95, 45], [124, 45], [22, 70], [51, 74], [80, 70], [109, 74], [138, 70]].map(([x, y]) => ({ x: x!, y: y!, size: 2.5, field: 11 })),
    rings: [{ x: 10, y: 45 }, { x: 150, y: 45 }],
  },
  // Hardly any planets, much empty sky and many rings
  {
    id: 'rings',
    planets: [{ x: 48, y: 45, size: 5, field: 19 }, { x: 112, y: 45, size: 5, field: 19 }],
    rings: [{ x: 80, y: 45 }, { x: 80, y: 12 }, { x: 80, y: 78 }, { x: 17, y: 45 }, { x: 143, y: 45 }],
  },
  // A black hole in the middle: whoever holds on is drawn inwards and has to let go in time
  {
    id: 'hole',
    planets: [{ x: 80, y: 45, size: 5, field: 37, pull: 5 }, { x: 20, y: 20, size: 4, field: 13 }, { x: 140, y: 20, size: 4, field: 13 }, { x: 20, y: 70, size: 4, field: 13 }, { x: 140, y: 70, size: 4, field: 13 }],
    rings: [{ x: 20, y: 45 }, { x: 140, y: 45 }],
  },
  // Two halves with a narrow gate between them
  {
    id: 'gate',
    planets: [{ x: 80, y: -2, size: 33, field: 43 }, { x: 80, y: 92, size: 33, field: 43 }, { x: 28, y: 26, size: 4, field: 15 }, { x: 28, y: 66, size: 4, field: 15 }, { x: 132, y: 26, size: 4, field: 15 }, { x: 132, y: 66, size: 4, field: 15 }],
    rings: [{ x: 80, y: 45 }],
    beyond: true,
  },
  // Planets that wander, so that no way is the same twice
  {
    id: 'wanderers',
    planets: [
      { x: 32, y: 45, size: 4, field: 14, path: { x: 12, y: 28, seconds: 31, at: 0 } }, { x: 128, y: 45, size: 4, field: 14, path: { x: 12, y: 28, seconds: -29, at: 0.5 } },
      { x: 80, y: 23, size: 5, field: 15, path: { x: 22, y: 5, seconds: 23, at: 0.25 } }, { x: 80, y: 67, size: 5, field: 15, path: { x: 22, y: 5, seconds: -25, at: 0.75 } },
    ],
    rings: [{ x: 80, y: 45 }],
  },
  // A belt of spheres that goes around along the edge
  {
    id: 'belt',
    planets: [{ x: 45, y: 45, size: 6, field: 21 }, { x: 80, y: 30, size: 3, field: 13 }, { x: 80, y: 60, size: 3, field: 13 }, { x: 115, y: 45, size: 6, field: 21 }],
    rings: [{ x: 80, y: 45 }],
    belt: 10,
  },
  // A tiny planet with a large field next to a giant with a small one
  {
    id: 'unequal',
    planets: [{ x: 41, y: 45, size: 2.5, field: 29 }, { x: 112, y: 45, size: 21, field: 29 }],
    rings: [{ x: 76, y: 13 }, { x: 76, y: 77 }],
    circling: [{ planet: 1, count: 2, radius: 25.5 }],
  },
  // A chain from one side to the other: whoever changes over in time never has to be outside
  {
    id: 'chain',
    planets: [[21, 60], [51, 32], [80, 57], [109, 32], [139, 60]].map(([x, y]) => ({ x: x!, y: y!, size: 4.5, field: 21 })),
    rings: [{ x: 22, y: 14 }, { x: 138, y: 14 }],
  },
  // Four planets go around a ring together
  {
    id: 'carousel',
    planets: [0, 0.25, 0.5, 0.75].map((at) => ({ x: 80, y: 45, size: 4, field: 14, path: { x: 48, y: 26, seconds: 28, at } })),
    rings: [{ x: 80, y: 45 }],
    circling: [{ planet: 0, count: 1, radius: 9 }, { planet: 2, count: 1, radius: 9 }],
  },
];
