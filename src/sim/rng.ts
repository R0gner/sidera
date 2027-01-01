/** Chance that is the same for the same seed (mulberry32). The state is plain data and belongs to whoever draws from it. */
export interface Rng { state: number }

export const createRng = (seed: number): Rng => ({ state: seed >>> 0 });

/** 0 up to, but not, 1 */
export function random(rng: Rng): number {
  rng.state = (rng.state + 0x6d2b79f5) >>> 0;
  let t = rng.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const between = (rng: Rng, from: number, to: number): number => from + random(rng) * (to - from);
/** A whole number, 0 up to, but not, count */
export const whole = (rng: Rng, count: number): number => Math.floor(random(rng) * count);
export const side = (rng: Rng): 1 | -1 => (random(rng) < 0.5 ? 1 : -1);
/** A new list, the old one stays as it is */
export function shuffled<T>(rng: Rng, list: readonly T[]): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = whole(rng, i + 1), a = out[i]!;
    out[i] = out[j]!;
    out[j] = a;
  }
  return out;
}
/** A seed for a chance of its own, for example of a round */
export const seedOf = (rng: Rng): number => whole(rng, 4294967296);
