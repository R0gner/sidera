/** What turns in a level: wheels of hostile spheres, bars that push, and beams of light. All of it goes by the step alone, only the hands of the clock get quicker with what one has done. */
import type { Laid, Wall } from './levels.ts';
import { cos, sin } from './math.ts';
import { RATE } from './numbers.ts';
import type { Planet, Trip } from './types.ts';

const TURN = Math.PI * 2;
type Spot = { x: number; y: number };
/** How far something has turned after so many steps, in turns */
const turned = (at: number, seconds: number, tick: number): number => at + tick / (seconds * RATE);

/** Where the spheres of all wheels are, wheel by wheel */
export const wheelsAt = ({ wheels }: Laid, tick: number): Spot[][] => wheels.map(({ x, y, radius, seconds, at }) => at.map((a) => { const way = turned(a, seconds, tick) * TURN; return { x: x + cos(way) * radius, y: y + sin(way) * radius }; }));
/** The bars of all turnstiles, one after the other */
export const barsAt = ({ turnstiles }: Laid, tick: number): Wall[][] => turnstiles.map(({ x, y, long, arms, seconds, at }) => Array.from({ length: arms }, (_, i) => { const way = (turned(at, seconds, tick) + i / arms) * TURN; return { x0: x, y0: y, x1: x + cos(way) * long, y1: y + sin(way) * long }; }));
/** How many turns in a second the hands of the clock make now */
export const handsNow = ({ level: { clock } }: Laid, { got }: Trip): number[] => (clock ? clock.hands.map((h) => (got.length < clock.marks.length ? 1 / h.seconds[got.length]! : 0)) : []);

/** How far a ray gets before it meets this wall, Infinity: it does not */
export function toWall(x: number, y: number, dx: number, dy: number, { x0, y0, x1, y1 }: Wall): number {
  const wx = x1 - x0, wy = y1 - y0, by = dx * wy - dy * wx;
  if (!by) return Infinity;
  const far = ((x0 - x) * wy - (y0 - y) * wx) / by, part = ((x0 - x) * dy - (y0 - y) * dx) / by;
  return far > 0 && part >= 0 && part <= 1 ? far : Infinity;
}
export function toPlanet(x: number, y: number, dx: number, dy: number, p: Planet): number {
  const px = p.x - x, py = p.y - y, along = px * dx + py * dy, side = px * dy - py * dx, deep = p.size * p.size - side * side;
  return along > 0 && deep > 0 ? along - Math.sqrt(deep) : Infinity;
}
/** All beams, each from where it begins to what it meets first: walls, bars and planets give shade */
export function beamsAt(laid: Laid, planets: readonly Planet[], walls: readonly Wall[], tick: number, hands: readonly number[]): Wall[] {
  const { beams, level: { clock } } = laid, all = [...walls, ...barsAt(laid, tick).flat()];
  const ray = ({ x, y }: Spot, from: number, turn: number, own: number): Wall => {
    const dx = cos(turn * TURN), dy = sin(turn * TURN), far = Math.min(300, ...all.map((w) => toWall(x, y, dx, dy, w)), ...planets.map((p, i) => (i === own ? Infinity : toPlanet(x, y, dx, dy, p))));
    return { x0: x + dx * from, y0: y + dy * from, x1: x + dx * Math.max(from, far), y1: y + dy * Math.max(from, far) };
  };
  return [
    ...beams.map(({ planet, seconds, at }) => ray(planets[planet]!, planets[planet]!.size, turned(at, seconds, tick), planet)),
    ...(clock ? hands.map((turn, i) => ray(laid.goal, 0, clock.hands[i]!.at + turn, -1)) : []),
  ];
}
/** Whether a beat holds now, and how much of this half of it is left, 1 to 0 */
export function beatAt({ on, off, at }: { on: number; off: number; at: number }, tick: number): { on: boolean; left: number } {
  const now = (((tick / RATE + at) % (on + off)) + on + off) % (on + off);
  return now < on ? { on: true, left: 1 - now / on } : { on: false, left: 1 - (now - on) / off };
}
