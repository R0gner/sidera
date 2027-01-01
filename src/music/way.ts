/** How far a voyage is, for every music: it grows from level to level and begins anew in every world, and within each one from planet to planet */
import { WORLD, type Match } from '../sim/index.ts';

/** What the first level begins with, what the levels of a world add, and what the way within one adds */
const WAY = { from: 0.05, levels: 0.4, planets: 0.4 } as const;
/** 0 to 1, or null: this is no voyage */
export function wayOf({ world, round }: Match): number | null {
  return world.trip ? WAY.from + (WAY.levels * ((round - 1) % WORLD)) / (WORLD - 1) + (WAY.planets * world.trip.far) / (world.planets.length - 1) : null;
}
