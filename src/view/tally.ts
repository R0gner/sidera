/** How the points arrive after a round: what the table shows at every moment, as plain data. It counts steps of the match, so it waits in a pause. */
import { landing, TALLY, type Match } from '../sim/index.ts';

export interface Row {
  place: number;
  /** Points that have arrived, and those that are still to come */
  shown: number; coming: number;
  /** Of the way to the goal, 0 to 1 */
  part: number;
  /** Where it stood before, as the number of a row, and how far it has glided to its new one */
  from: number; glide: number;
  /** Points on their way, each 0 to 1 */
  flying: number[];
  /** Could win the match with the next round: 0 to 1, how far its mark is there */
  near: number;
  /** It has reached the goal and won: 0 not yet, up to 1 */
  burst: number;
}
const soft = (t: number): number => t * t * (3 - 2 * t), within = (at: number, from: number, to: number): number => Math.min(1, Math.max(0, (at - from) / (to - from)));

/** In the order after the round. past: steps since it was over, also parts of one. leader: whoever has won the match, less than 0: nobody yet. */
export function rowsOf({ players, goal }: Pick<Match, 'players' | 'goal'>, past: number, leader: number): Row[] {
  const most = Math.max(0, ...players.map((p) => p.won)), by = (points: (p: Match['players'][number]) => number) => players.slice().sort((a, b) => points(b) - points(a) || a.place - b.place);
  const before = by((p) => p.points - p.won), all = landing(Math.max(0, most - 1), most);
  return by((p) => p.points).map((p): Row => {
    const ways = Array.from({ length: p.won }, (_, i) => (past - landing(i, most)) / TALLY.fly + 1), here = ways.filter((w) => w >= 1).length, shown = p.points - p.won + here;
    return {
      place: p.place, shown, coming: p.won - ways.filter((w) => w > 0).length, part: Math.min(1, shown / goal), from: before.indexOf(p), glide: soft(within(past, ...TALLY.glide)), flying: ways.filter((w) => w > 0 && w < 1).map(soft),
      near: leader < 0 && p.points + players.length >= goal ? soft(within(past, TALLY.glide[1], TALLY.glide[1] + 20)) : 0, burst: p.place === leader ? within(past, all, all + 45) : 0,
    };
  });
}
