/** Where a direction leads on a page: to what really lies there, whatever the order in which it was written down */
export interface Spot { x: number; y: number; width: number; height: number }
export type Way = 'up' | 'down' | 'left' | 'right';

/** Whether they lie in the same column */
const shares = (a: Spot, b: Spot): boolean => a.x < b.x + b.width - 1 && a.x + a.width > b.x + 1;
const middle = (s: Spot): number => s.y + s.height / 2;

/** Once round the whole page: down each column, two that lie side by side below the same one after each other, and then what lies beside. Everything comes once, so nobody gets stuck. */
function tour(spots: readonly Spot[]): number[] {
  const left = spots.map((_, i) => i).sort((a, b) => middle(spots[a]!) - middle(spots[b]!) || spots[a]!.x - spots[b]!.x), upwards = [...left].reverse(), way: number[] = [];
  const next = (i: number): number | undefined => {
    const s = spots[i]!, under = (o: Spot, all: number[]): number | undefined => all.find((k) => middle(spots[k]!) - middle(o) > 1 && shares(spots[k]!, o)), over = (o: Spot): number | undefined => upwards.find((k) => middle(o) - middle(spots[k]!) > 1 && shares(spots[k]!, o));
    const below = under(s, left), twin = left.find((k) => Math.abs(middle(spots[k]!) - middle(s)) <= 1 && over(s) !== undefined && over(spots[k]!) === over(s) && (below === undefined || shares(spots[below]!, spots[k]!)));
    return twin ?? below ?? left[0];
  };
  for (let at = left[0]; at !== undefined; at = next(at)) { left.splice(left.indexOf(at), 1); way.push(at); }
  return way;
}

/** The next one from there. Left and right end at the sides, up and down go round: up is the way down backwards, so that each of them alone leads everywhere. */
export function toward(spots: readonly Spot[], from: number, way: Way): number {
  const here = spots[from], by = way === 'up' || way === 'left' ? -1 : 1;
  if (!here) return 0;
  if (way === 'up' || way === 'down') { const round = tour(spots); return round[(round.indexOf(from) + by + round.length) % round.length]!; }
  const own = here.x + here.width / 2, beside = spots.map((s, i) => ({ i, far: by * (s.x + s.width / 2 - own), s })).filter(({ i, far, s }) => i !== from && far > 1 && s.y < here.y + here.height - 1 && s.y + s.height > here.y + 1).sort((a, b) => a.far - b.far);
  return beside[0]?.i ?? from;
}
