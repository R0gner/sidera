/** How far a voyage is, for every music: it grows from level to level and begins anew in every world, and within each one from planet to planet */
import { laidIn, NOBODY, WORLD, type Match } from '../sim/index.ts';

/** What the first level begins with, what the levels of a world add, and what the way within one adds */
const WAY = { from: 0.05, levels: 0.4, planets: 0.4 } as const;
/** 0 to 1, or null: this is no voyage. A boss goes nowhere, there it is how far one has got with it. */
export function wayOf({ world, round }: Match): number | null {
  const { trip, planets } = world;
  if (!trip) return null;
  const part = trip.snake === NOBODY ? trip.far / (planets.length - 1) : trip.got.length / laidIn(world.map, world.sky).needs;
  return WAY.from + (WAY.levels * ((round - 1) % WORLD)) / (WORLD - 1) + WAY.planets * part;
}
