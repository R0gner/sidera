/**
 * Somebody has won the match: the one place where the chart is not calm. Large, bright and festive, but nothing shakes and the picture as
 * a whole never flashes. A fixed number of plain shapes, all of them only from the time, so an old phone keeps up.
 */
import { GLORY, RATE } from '../sim/index.ts';
import { row, TURN, type Brush } from './brush.ts';
import { figure, wake } from './figure.ts';
import { COMET, INK, SIZES } from './look.ts';
import { soft, type SeenStar } from './scene.ts';

/** seconds: since the match was won. In pixels of the page. */
export interface Triumph { width: number; height: number; seconds: number; winner: number; others: number[] }
const PARTICLES = 96;
const dice = row(5), LOTS = Array.from({ length: PARTICLES }, () => [dice(), dice(), dice(), dice()] as const);

/** Where the winner is, and the middle of the line with their name. First in the middle, and higher once the table comes. */
export function gloryAt(width: number, height: number, seconds: number): { x: number; y: number; r: number; name: number; size: number } {
  const up = soft(Math.min(1, Math.max(0, (seconds - GLORY.table / RATE) / 0.9))), to = (a: number, b: number): number => a + (b - a) * up;
  const y = height * to(0.38, 0.2), r = Math.min(height * to(0.12, 0.07), width * 0.13), size = Math.max(22, Math.min(height * 0.075, width * 0.07));
  return { x: width / 2, y, r, name: y + r * 1.75 + size * 0.6, size };
}
const seen = (place: number, seconds: number, trail: SeenStar['trail']): SeenStar => ({ place, x: 0, y: 0, grown: 1, time: seconds, dash: false, in: true, ready: 1, trail, won: 0, sunk: false, heard: 0, dashed: 0, told: 1 });

export function triumph(b: Brush, { width, height, seconds, winner, others }: Triumph): void {
  const { ctx } = b, { x, y, r } = gloryAt(width, height, seconds), open = soft(Math.min(1, seconds / 1.4)), far = Math.hypot(width, height) * open, color = b.color(winner);
  b.faint(0.9 * soft(Math.min(1, seconds / 0.6)), () => { ctx.fillStyle = INK.night; ctx.fillRect(0, 0, width, height); });
  // The rays of the sun over the whole window, straight and waving by turns
  const at = (a: number, way: number): [number, number] => [x + Math.cos(a) * way, y + Math.sin(a) * way];
  // Really gold at first. Once there is something to read they step back.
  const later = Math.min(1, Math.max(0, (seconds - GLORY.table / RATE) / 1.5));
  b.faint(0.85 - 0.3 * later, () => {
    ctx.fillStyle = INK.gold; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i * TURN) / 16 + seconds * 0.05; ctx.moveTo(x, y); ctx.lineTo(...at(a - 0.04, far)); ctx.lineTo(...at(a + 0.04, far)); ctx.closePath(); }
    ctx.fill();
  });
  b.faint(0.7 - 0.25 * later, () => {
    ctx.strokeStyle = INK.gold; ctx.lineWidth = Math.max(1.5, height * 0.003); ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = ((i + 0.5) * TURN) / 16 + seconds * 0.05; ctx.moveTo(...at(a, r)); ctx.bezierCurveTo(...at(a + 0.16, far * 0.3), ...at(a - 0.16, far * 0.45), ...at(a, far * 0.75)); }
    ctx.stroke();
  });
  // Two of three rain down, the others fly up from below. After a while only a part of them goes on.
  LOTS.forEach(([a, c, d, e], i) => {
    const late = d * 2.6, since = seconds - 0.3 - late, time = 3 + 2 * c, way = (since % time) / time, calm = i % 3 ? Math.min(1, Math.max(0, GLORY.calm / RATE + 2 * e - seconds)) : 1;
    if (since < 0 || !calm) return;
    const rises = i % 3 === 1, px = rises ? width * (0.5 + (a - 0.5) * (0.3 + 0.9 * way)) : width * a + Math.sin(since * 1.3 + e * 9) * height * 0.02, py = rises ? height * (1.03 - 4 * way * (1 - way) * (0.45 + 0.5 * e)) : height * (1.06 * way - 0.03);
    const size = height * (0.008 + 0.01 * e) * Math.min(1, way * 8, (1 - way) * 5) * calm, ink = [color, INK.gold, color, INK.print][i % 4]!;
    if (size > 0.3) b.star(px, py, since * (1 + c) * (i % 2 ? 1 : -1), i % 5 ? 4 : 6, size * 0.4, size, ink, 0.5, INK.night, 1);
  });
  // A sun of its own for the figure, and everybody else around it
  const big = r * open;
  b.disc(x, y, big * 1.62, INK.field);
  b.ring(x, y, big * 1.62, INK.gold, Math.max(1.5, r * 0.04)); b.ring(x, y, big * 1.5, INK.gold, Math.max(1, r * 0.015));
  b.ticks(x, y, big * 1.62, 72, (i) => big * (i % 6 ? 0.12 : 0.22), INK.gold, Math.max(1, r * 0.015), seconds * 0.05);
  others.forEach((place, i) => {
    const small = (r * 0.23) / COMET.head, round = (r * 2.5) / small, angle = (i * TURN) / others.length + seconds * 0.6;
    const spot = (a: number) => ({ x: Math.cos(a) * round, y: Math.sin(a) * round }), here = spot(angle), trail = Array.from({ length: SIZES.trail }, (_, k) => ({ ...spot(angle - (1 - k / (SIZES.trail - 1)) * 0.45) }));
    ctx.save(); ctx.translate(x, y); ctx.scale(small * open, small * open);
    const star = { ...seen(place, seconds, trail), ...here };
    wake(b, star); figure(b, star);
    ctx.restore();
  });
  const large = (big * 0.62) / COMET.head, trail = Array.from({ length: SIZES.trail }, (_, k) => { const back = 1 - k / (SIZES.trail - 1); return { x: -8 * back, y: 5 * back + Math.sin(seconds * 2 - back * 3) * 0.7 * back }; });
  ctx.save(); ctx.translate(x, y); ctx.scale(large, large);
  const star = seen(winner, seconds, trail);
  wake(b, star); figure(b, star);
  ctx.restore();
}
