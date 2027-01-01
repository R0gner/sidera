/** What there is only in a voyage: the walls of a level, the goal, and its spheres, which are hostile for everybody. The same in every design, in its colours. */
import { BALLS, GOLD, HUNTER, MOUTH, SNAKE, SPHERE, VOYAGE, type Wall } from '../sim/index.ts';
import { TURN, type Brush } from './brush.ts';
import { SIZES } from './look.ts';
import { soft, type SeenSphere, type SeenVoyage } from './scene.ts';

/** Seconds that the wave takes from the goal over the whole sky, and how wide the ring of those who play lies around it */
const WAVE = 2.2, CREW = VOYAGE.goal + 1.5;

/** The snake: a head that looks where it goes, links with thorns to both sides, and the last one is what one wants */
function link(b: Brush, { id, x, y, owner, turn = 0 }: SeenSphere, time: number): void {
  const R = SPHERE.size, { print, hole, night, gold } = b.ink;
  if (owner === GOLD) {
    b.faint(0.3, () => b.disc(x, y, R + 1.5, gold));
    b.disc(x, y, R + 0.3, night); b.ring(x, y, R + 0.2, gold, 0.35); b.star(x, y, time * 0.4, 4, 0.5, 1.35, gold, 0.1);
    return;
  }
  if (id > SNAKE) {
    b.ticks(x, y, R + 0.35, 6, () => 0.6, print, 0.22, id * 0.6);
    b.disc(x, y, R, id % 2 ? hole : print); b.ring(x, y, R - 0.14, print, 0.28);
    return;
  }
  b.ticks(x, y, R + 0.9, 9, () => 0.9, print, 0.3, turn + TURN / 18);
  b.disc(x, y, R + 0.5, print);
  for (const side of [-0.62, 0.62]) b.disc(x + Math.cos(turn + side) * 1.05, y + Math.sin(turn + side) * 1.05, 0.42, hole);
}
/** Nobody can take it: hollow where free ones are white and others have a colour, and with thorns. The disc is what touches, as always. */
export function foe(b: Brush, s: SeenSphere, time: number): void {
  const { id, x, y } = s, R = SPHERE.size;
  if (id >= SNAKE && id < SNAKE + 100) { link(b, s, time); return; }
  const turn = id * 2.399 + time * 0.5 * (id % 2 ? 1 : -1);
  // Whoever hunts is not hollow, and has more thorns, in two rows
  if (id === HUNTER) {
    b.ticks(x, y, R + 1.5, 12, (i) => (i % 2 ? 0.8 : 1.5), b.ink.print, 0.3, time * 0.8);
    b.disc(x, y, R, b.ink.print); b.disc(x, y, R * 0.5, b.ink.hole);
    return;
  }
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

/** Light that puts out: white between two lines, with thorns along both sides as everything hostile has */
export function beams(b: Brush, { beams: all }: SeenVoyage): void {
  const { ctx } = b, { print } = b.ink, half = VOYAGE.beam;
  for (const { x0, y0, x1, y1, opacity } of all) b.faint(opacity, () => {
    const long = Math.hypot(x1 - x0, y1 - y0);
    ctx.save(); ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
    b.faint(0.45, () => { ctx.fillStyle = print; ctx.fillRect(0, -half, long, half * 2); });
    ctx.strokeStyle = print; ctx.lineWidth = 0.3; ctx.beginPath();
    for (const side of [-half, half]) { ctx.moveTo(0, side); ctx.lineTo(long, side); }
    for (let x = 1.5; x < long; x += 2.6) for (const side of [-1, 1]) { ctx.moveTo(x, side * half); ctx.lineTo(x + 0.35, side * (half + 0.75)); }
    ctx.stroke(); ctx.restore();
  });
}
/** They push and put nobody out, so they are as smooth as walls, and round in their middle */
export function bars(b: Brush, { bars: all }: SeenVoyage): void {
  const { ctx } = b, { print, night } = b.ink;
  ctx.save(); ctx.lineCap = 'round';
  for (const [color, wide] of [[print, VOYAGE.wall * 2], [night, VOYAGE.wall * 2 - 0.4]] as const) for (const w of all) b.faint(w.opacity, () => b.line([[w.x0, w.y0], [w.x1, w.y1]], color, wide));
  ctx.restore();
  for (const w of all) b.faint(w.opacity, () => { b.disc(w.x0, w.y0, 1.7, print); b.disc(w.x0, w.y0, 0.8, night); });
}
/** The way of the spheres of a wheel */
export function wheels(b: Brush, { wheels: all }: SeenVoyage): void { for (const { x, y, radius } of all) b.faint(0.25, () => b.ring(x, y, radius, b.ink.print, 0.25)); }
/** Around a field that goes a line runs out, and around one that comes it grows */
export function beats(b: Brush, { beats: all }: SeenVoyage): void {
  for (const { x, y, field, on, left } of all) { b.faint(0.35, () => b.broken(x, y, field, 24, 0.5, 0, b.ink.print, 0.2)); b.ring(x, y, field + 0.8, b.ink.print, 0.45, -TURN / 4, -TURN / 4 + TURN * (on ? left : 1 - left)); }
}
/** Round, smooth and springy: whoever comes against it makes it swing */
export function cushions(b: Brush, { cushions: all }: SeenVoyage): void {
  const { print, night } = b.ink;
  for (const { x, y, r, stirred } of all) { const out = r - 0.2 + stirred; b.disc(x, y, r, night); b.ring(x, y, out, print, 0.4); b.ring(x, y, out - 1.5 + stirred * 0.5, print, 0.9); b.faint(0.35, () => b.ring(x, y, r * 0.35 + stirred, print, 0.3)); }
}
/** A row of holes, each as large as a ball */
export function grates(b: Brush, { grates: all }: SeenVoyage): void {
  const { print, night } = b.ink, apart = SPHERE.size * 2 + 0.7;
  for (const { x0, y0, x1, y1 } of all) { const long = Math.hypot(x1 - x0, y1 - y0), many = Math.round(long / apart); for (let i = 0; i <= many; i++) { const x = x0 + ((x1 - x0) * i) / many, y = y0 + ((y1 - y0) * i) / many; b.disc(x, y, SPHERE.size + 0.2, night); b.ring(x, y, SPHERE.size + 0.1, print, 0.25); } }
}
/** Such a field lets everybody go again: a line for each of them runs out around it */
export function loose(b: Brush, { loose: all }: SeenVoyage): void {
  for (const { x, y, field, turns } of all) { b.faint(0.6, () => b.broken(x, y, field + 1.3, 20, 0.35, 0, b.ink.print, 0.35)); turns.forEach(({ place, left }, i) => b.ring(x, y, field + 1.3 + i * 0.7, b.color(place), 0.45, -TURN / 4, -TURN / 4 + TURN * left)); }
}
/** As large as nothing else, and hostile: thorns outside, a shell for each time it has to be hit, and what is left of one flies off */
export function colossus(b: Brush, { colossus: it }: SeenVoyage, time: number): void {
  if (!it || !it.grown) return;
  const { x, y, size, shells, broken, grown } = it, { print, night, hole } = b.ink, r = size * grown;
  if (broken < 1) b.faint(1 - broken, () => b.broken(x, y, size + 1.5 + 7 * soft(broken), 9, 0.45, time * 0.2, print, 0.8));
  b.faint(grown, () => {
    b.ticks(x, y, r + 1.6, 26, (i) => (i % 2 ? 0.9 : 1.6), print, 0.45, time * 0.12);
    b.disc(x, y, r, night); b.disc(x, y, r, hole);
    for (let i = 0; i < shells; i++) b.ring(x, y, Math.max(0, r - 0.35 - i * 1.5), print, 0.7);
    b.disc(x, y, r * 0.32, print); b.disc(x, y, r * 0.16, hole);
  });
}
/** Gold grows around whatever somebody goes round, and stays when they are once around */
export function marks(b: Brush, { marks: all }: SeenVoyage, time: number): void {
  const { gold, asleep } = b.ink;
  for (const { x, y, size, wound, lit } of all) {
    const r = size + 1.4;
    b.ring(x, y, r, asleep, 0.3); b.ticks(x, y, r + 1.5, 12, () => 0.7, asleep, 0.25);
    b.ring(x, y, r, gold, 0.7, -TURN / 4, -TURN / 4 + TURN * Math.max(wound, lit ? 1 : 0));
    b.faint(lit, () => { b.faint(0.2, () => b.disc(x, y, r + 1.6, gold)); b.ticks(x, y, r + 1.6, 12, (i) => (i % 2 ? 0.8 : 1.4), gold, 0.4, time * 0.12); });
  }
}

/** Part of a line, from one place on it to another, 0 to 1 */
const partOf = ({ x0, y0, x1, y1 }: Wall, from: number, to: number): [number, number][] => [from, to].map((p) => [x0 + (x1 - x0) * p, y0 + (y1 - y0) * p]);
/** Gold and with dashes: it can be opened. It goes back into both of its ends, and a dotted line leads to the planet that does it. */
export function barrier(b: Brush, { barrier: it }: SeenVoyage): void {
  if (!it) return;
  const { ctx } = b, { wall, x, y, size, open } = it, { gold, night } = b.ink, half = (1 - open) / 2, mx = (wall.x0 + wall.x1) / 2, my = (wall.y0 + wall.y1) / 2, far = Math.hypot(mx - x, my - y), near = (size + 2.6) / far;
  ctx.save(); ctx.lineCap = 'round';
  ctx.setLineDash([0.01, 2.4]);
  b.faint(0.4 + 0.4 * open, () => b.line([[x + (mx - x) * near, y + (my - y) * near], [mx, my]], gold, 0.5));
  ctx.setLineDash([]);
  for (const ends of half > 0.01 ? [partOf(wall, 0, half), partOf(wall, 1 - half, 1)] : []) b.faint(open ? 0.55 : 1, () => { b.line(ends, gold, VOYAGE.wall * 2); b.line(ends, night, VOYAGE.wall * 2 - 0.5); ctx.setLineDash([0.6, 1.8]); b.line(ends, gold, 0.5); ctx.setLineDash([]); });
  ctx.restore();
  lever(b, x, y, size, open > 0);
}
/** Gold as all that can be opened: a place as large as a ball, and dotted from there to the wall. What is left of its time runs out around it. */
export function lock(b: Brush, { lock: it }: SeenVoyage): void {
  if (!it) return;
  const { ctx } = b, { wall, switches, open } = it, { gold, night } = b.ink, half = (1 - open) / 2, r = BALLS.pocket - SPHERE.size - 1;
  ctx.save(); ctx.lineCap = 'round';
  for (const { x, y, left } of switches) {
    const mx = (wall.x0 + wall.x1) / 2, my = Math.min(Math.max(y, Math.min(wall.y0, wall.y1) + 8), Math.max(wall.y0, wall.y1) - 8), far = Math.hypot(mx - x, my - y), near = (r + 2) / far;
    ctx.setLineDash([0.01, 2.4]); b.faint(left ? 0.8 : 0.4, () => b.line([[x + (mx - x) * near, y + (my - y) * near], [mx, my]], gold, 0.5)); ctx.setLineDash([]);
    b.faint(0.2, () => b.disc(x, y, r, gold)); b.ring(x, y, r, gold, 0.35); b.broken(x, y, SPHERE.size, 8, 0.5, 0, gold, 0.25);
    if (left) b.ring(x, y, r + 0.9, gold, 0.6, -TURN / 4, -TURN / 4 + TURN * left);
  }
  for (const ends of half > 0.01 ? [partOf(wall, 0, half), partOf(wall, 1 - half, 1)] : []) b.faint(open ? 0.55 : 1, () => { b.line(ends, gold, VOYAGE.wall * 2); b.line(ends, night, VOYAGE.wall * 2 - 0.5); ctx.setLineDash([0.6, 1.8]); b.line(ends, gold, 0.5); ctx.setLineDash([]); });
  ctx.restore();
}
/** The planet that opens something */
function lever(b: Brush, x: number, y: number, size: number, open: boolean): void { const { gold } = b.ink; b.ring(x, y, size + 1.1, gold, 0.3); b.ring(x, y, size + 1.8, gold, open ? 0.6 : 0.2); }
/** Dotted to where the end of the wormhole goes, and a ring there that runs out as its time does */
export function door(b: Brush, { door: it }: SeenVoyage, time: number): void {
  if (!it) return;
  const { ctx } = b, { x, y, size, to, left } = it, { gold } = b.ink, r = MOUTH.size + 1.5, far = Math.hypot(to.x - x, to.y - y), near = (size + 2.6) / far, end = 1 - (r + 1) / far;
  ctx.save(); ctx.lineCap = 'round'; ctx.setLineDash([0.01, 2.4]);
  b.faint(left ? 0.8 : 0.4, () => b.line([[x + (to.x - x) * near, y + (to.y - y) * near], [x + (to.x - x) * end, y + (to.y - y) * end]], gold, 0.5));
  ctx.restore();
  b.broken(to.x, to.y, r, 12, 0.4, time * 0.1, gold, 0.3);
  if (left) b.ring(to.x, to.y, r, gold, 0.6, -TURN / 4, -TURN / 4 + TURN * left);
  lever(b, x, y, size, left > 0);
}
/** Rays around a planet: without colour until somebody is there, then gold */
export function beacon(b: Brush, { beacon: it }: SeenVoyage, time: number): void {
  if (!it) return;
  const { x, y, size, lit } = it, { gold, asleep } = b.ink, from = size + 1, rays = (long: number, color: string): void => b.ticks(x, y, from + long, 12, (i) => (i % 2 ? long * 0.55 : long), color, 0.4, time * 0.12);
  b.faint(1 - lit, () => { rays(1.6, asleep); b.ring(x, y, from, asleep, 0.25); });
  b.faint(lit, () => { b.faint(0.18, () => b.disc(x, y, from + 2.6, gold)); rays(1.6 + 1.2 * soft(lit), gold); b.ring(x, y, from, gold, 0.4); });
  if (lit > 0 && lit < 1) b.faint(1 - lit, () => b.ring(x, y, from + 24 * soft(lit), gold, 0.5));
}
/** A small piece of what shines in the goal. Found, it opens and is gone. */
export function fragments(b: Brush, { fragments: all }: SeenVoyage, time: number): void {
  for (const { x, y, got } of all) if (got < 1) b.faint(1 - got, () => { const out = soft(got) * 5; b.ring(x, y, VOYAGE.fragment - 0.9 + out, b.ink.gold, 0.2); b.star(x, y, time * 0.3, 4, 0.55, 1.7, b.ink.gold, 0.2); });
}

function shining(b: Brush, x: number, y: number, time: number): void {
  const r = VOYAGE.goal, { gold } = b.ink;
  b.faint(0.22, () => b.disc(x, y, r, gold));
  b.ring(x, y, r - 0.2, gold, 0.4);
  // It draws one in, slowly
  for (const i of [0, 1]) { const way = (time * 0.35 + i / 2) % 1; b.faint(Math.min(1, way * 4) * (1 - way), () => b.ring(x, y, r * (1 - way), gold, 0.25)); }
  b.star(x, y, time * 0.15, 4, 0.75, 2.3, gold, 0.2);
}
/** Gold is what one wants to reach. Around it everybody has a part of a ring: it is bright as long as they are on their way. */
export function goal(b: Brush, { goal: { x, y }, crew, reached, pieces }: SeenVoyage, time: number): void {
  const r = VOYAGE.goal, { gold, night, asleep } = b.ink, apart = crew.length > 1 ? 0.16 : 0, open = Math.min(1, ...pieces);
  b.disc(x, y, r, night);
  // Shut: it has a place for each piece that is missing
  if (open < 1) b.faint(1 - open, () => {
    b.ring(x, y, r - 0.2, asleep, 0.4);
    pieces.forEach((got, i) => { const a = -TURN / 4 + (i * TURN) / pieces.length, px = x + Math.cos(a) * r * 0.5, py = y + Math.sin(a) * r * 0.5; b.ring(px, py, 1.3, asleep, 0.2); b.faint(got, () => b.star(px, py, 0, 4, 0.5, 1.4, gold, 0.2)); });
  });
  b.faint(open, () => shining(b, x, y, time));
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
