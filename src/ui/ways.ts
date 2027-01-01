/** Where a direction leads on a page: to what really lies there, whatever the order in which it was written down */
export interface Spot { x: number; y: number; width: number; height: number }
export type Way = 'up' | 'down' | 'left' | 'right';

/** Its middle and its size along this way, and across it */
const along = (s: Spot, upright: boolean): { at: number; from: number; to: number } => (upright ? { at: s.y + s.height / 2, from: s.x, to: s.x + s.width } : { at: s.x + s.width / 2, from: s.y, to: s.y + s.height });

/** The next one from there. Up and down go round at the ends. What lies beside all that is reached there, so that they alone lead everywhere. */
export function toward(spots: readonly Spot[], from: number, way: Way): number {
  const here = spots[from], upright = way === 'up' || way === 'down', by = way === 'up' || way === 'left' ? -1 : 1;
  if (!here) return 0;
  const own = along(here, upright), others = spots.map((s, i) => ({ i, ...along(s, upright) })).filter((o) => o.i !== from && o.from < own.to - 1 && o.to > own.from + 1).sort((a, b) => by * (a.at - b.at));
  const next = others.find((o) => by * (o.at - own.at) > 1);
  if (next) return next.i;
  if (!upright) return from;
  const beside = spots.map((s, i) => ({ i, ...along(s, true) })).filter((o) => o.i !== from && !others.some((p) => p.i === o.i)).sort((a, b) => by * (a.at - b.at || a.i - b.i));
  return (beside[0] ?? others[0])?.i ?? from;
}
