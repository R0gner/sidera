/** What there is only in a voyage: the walls of a level, the goal, and its spheres, which are hostile for everybody. The same in every design, in its colours. */
import { SPHERE, VOYAGE } from '../sim/index.ts';
import { TURN, type Brush } from './brush.ts';
import { SIZES } from './look.ts';
import { soft, type SeenSphere, type SeenVoyage } from './scene.ts';

/** Seconds that the wave takes from the goal over the whole sky, and how wide the ring of those who play lies around it */
const WAVE = 2.2, CREW = VOYAGE.goal + 1.5;

/** Nobody can take it: hollow where free ones are white and others have a colour, and with thorns. The disc is what touches, as always. */
export function foe(b: Brush, { id, x, y }: SeenSphere, time: number): void {
  const R = SPHERE.size, turn = id * 2.399 + time * 0.5 * (id % 2 ? 1 : -1);
  b.ticks(x, y, R + 0.55, 8, () => 0.55, b.ink.print, 0.2, turn);
  b.disc(x, y, R, b.ink.hole);
  b.ring(x, y, R - 0.14, b.ink.print, 0.28);
}

/** Like a beam: two lines and the night between them, and round at its ends, as one bounces off it */
export function walls(b: Brush, { walls: all }: SeenVoyage): void {
  const { ctx } = b;
  ctx.save(); ctx.lineCap = 'round';
  for (const [color, wide] of [[b.ink.print, VOYAGE.wall * 2], [b.ink.night, VOYAGE.wall * 2 - 0.4]] as const) for (const w of all) b.line([[w.x0, w.y0], [w.x1, w.y1]], color, wide);
  ctx.restore();
}

/** Gold is what one wants to reach. Around it everybody has a part of a ring: it is bright as long as they are on their way. */
export function goal(b: Brush, { goal: { x, y }, crew, reached }: SeenVoyage, time: number): void {
  const r = VOYAGE.goal, { gold, night } = b.ink, apart = crew.length > 1 ? 0.16 : 0;
  b.disc(x, y, r, night);
  b.faint(0.22, () => b.disc(x, y, r, gold));
  b.ring(x, y, r - 0.2, gold, 0.4);
  // It draws one in, slowly
  for (const i of [0, 1]) { const way = (time * 0.35 + i / 2) % 1; b.faint(Math.min(1, way * 4) * (1 - way), () => b.ring(x, y, r * (1 - way), gold, 0.25)); }
  b.star(x, y, time * 0.15, 4, 0.75, 2.3, gold, 0.2);
  crew.forEach(({ place, in: isIn }, i) => {
    const from = -TURN / 4 + (i * TURN) / crew.length + apart / 2, to = from + TURN / crew.length - apart, on = isIn || reached > 0;
    b.faint(on ? 1 : 0.3, () => b.ring(x, y, CREW, b.color(place), on ? 0.7 : SIZES.line, from, to));
  });
}
/** Somebody is through: gold goes over the whole sky, once */
export function arrival(b: Brush, { goal: { x, y }, reached }: SeenVoyage, width: number): void {
  const way = reached / WAVE;
  if (way <= 0 || way >= 1) return;
  const r = VOYAGE.goal + width * 1.1 * soft(way);
  b.faint(1 - way, () => { b.ring(x, y, r, b.ink.gold, 0.9); b.ring(x, y, Math.max(0, r - 2.5), b.ink.gold, 0.35); b.ring(x, y, Math.max(0, r - 6), b.ink.gold, 0.15); });
}
