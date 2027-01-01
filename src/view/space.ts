/**
 * What the designs with suns, planets and moons share: what each body is, where its light comes from, whom its field holds, and everything
 * that is the same in ship.ts, poster.ts and glow.ts but for its colours. By the size of its field one sees what one gets: a small grey one is
 * that of a moon, a blue one of a planet, a large yellow one of a sun. Its edge is a thin line, exactly where it ends.
 */
import { MOUTH, NOBODY, type PlanetPlan } from '../sim/index.ts';
import { TURN, type Brush } from './brush.ts';
import type { Frame, Margin } from './draw.ts';
import { figure, wake } from './figure.ts';
import type { World } from './globe.ts';
import { soft, type Picture, type SeenMouth, type SeenPlanet, type SeenRing, type SeenStar, type SeenWave } from './scene.ts';
import { sphere, type SphereLook } from './spheres.ts';
import { RAD, within } from './surfaces.ts';

/** Where its map says nothing else, a field smaller than `planet` is that of a moon, from `sun` on that of a sun. No map has such a one near to these: tests/unit/space.test.ts. */
export const BORDERS = { planet: 17, sun: 27 } as const;
export type Kind = 'moon' | 'planet' | 'sun' | 'neutron' | 'hole';
export const kindOf = ({ hole, field, kind }: { hole: boolean; field: number; kind?: PlanetPlan['kind'] }): Kind => (hole ? 'hole' : kind ?? (field >= BORDERS.sun ? 'sun' : field >= BORDERS.planet ? 'planet' : 'moon'));
/** The first planet of a map is the Earth, and so on */
const WORLDS: readonly World[] = ['earth', 'jupiter', 'saturn', 'mars', 'neptune'];

export interface Body { p: SeenPlanet; i: number; kind: Kind; world: World; /** Towards its light. Shorter than 1 where two suns pull at it from both sides. */ lx: number; ly: number }
const ABOVE = -TURN * 0.38;
/** Towards the suns, the nearer the more: so light wanders over and never jumps from one to another. Without a sun it comes from above on the left. */
export function lightAt(x: number, y: number, suns: readonly { x: number; y: number }[]): { lx: number; ly: number } {
  let lx = 0, ly = 0, all = 0;
  for (const s of suns) { const far = Math.max(1, Math.hypot(s.x - x, s.y - y)), much = far ** -4; lx += ((s.x - x) / far) * much; ly += ((s.y - y) / far) * much; all += much; }
  return all ? { lx: lx / all, ly: ly / all } : { lx: Math.cos(ABOVE), ly: Math.sin(ABOVE) };
}
export function bodiesOf({ planets }: Picture): Body[] {
  let count = 0;
  // Two that one circles in an eight are of the same kind, so that one sees that they belong together
  const worlds: World[] = [], next = (p: SeenPlanet, i: number): World => { const pair = planets.findIndex((q, k) => k < i && p.eight && q.x === p.eight.x && q.y === p.eight.y); return worlds[pair] ?? WORLDS[count++ % WORLDS.length]!; };
  const kinds = planets.map(kindOf), suns = planets.filter((_, i) => kinds[i] === 'sun' || kinds[i] === 'neutron');
  return planets.map((p, i) => { const kind = kinds[i]!, world = kind === 'planet' ? next(p, i) : kind === 'sun' ? 'sun' : 'moon'; worlds[i] = world; return { p, i, kind, world, ...lightAt(p.x, p.y, kind === 'sun' || kind === 'neutron' ? [] : suns) }; });
}

/** How each of them leans, where it begins and how many degrees it turns in a second */
export const ROLL: Partial<Record<World, number>> = { earth: 0.3, mars: 0.4, jupiter: 0.06, saturn: -0.38, neptune: 0.45 };
const TURNS: Partial<Record<World, readonly [number, number]>> = { earth: [2, -4.2], mars: [-62, -4.5], jupiter: [12, -7], saturn: [0, -6], neptune: [0, -5], sun: [-8, -1.6] };
/** A moon sways as the real one does, and always shows the same side */
export function turnOf(world: World, i: number, time: number): number { const t = TURNS[world]; return t ? t[0] + (world === 'sun' ? i * 77 : 0) + t[1] * time : 9 * Math.sin(time * 0.12 + i); }

export function clear(color: string, opacity: number): string { return `${color}${Math.round(255 * within(opacity)).toString(16).padStart(2, '0')}`; }
/** Half way to white, for the line around a field */
export const pale = (color: string): string => { const n = parseInt(color.slice(1), 16), up = (v: number): string => Math.round(v + (255 - v) * 0.45).toString(16).padStart(2, '0'); return `#${up(n >> 16)}${up((n >> 8) & 255)}${up(n & 255)}`; };
export function shine(b: Brush, x: number, y: number, from: number, to: number, stops: readonly (readonly [number, string])[]): CanvasGradient { const g = b.ctx.createRadialGradient(x, y, from, x, y, to); for (const [at, color] of stops) g.addColorStop(at, color); return g; }
/** Light upon what is there already */
export function added(b: Brush, paint: () => void): void { const { ctx } = b, before = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; paint(); ctx.globalCompositeOperation = before; }
/** Only what lies above or below a line through x, y: what goes around something is painted in two halves. x, y is 0, 0 then, and the line goes straight. */
export function half(b: Brush, x: number, y: number, tilt: number, below: boolean, paint: () => void): void { const { ctx } = b; ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.beginPath(); ctx.rect(-99, below ? -0.03 : -99, 198, 99); ctx.clip(); paint(); ctx.restore(); }

/** A body that somebody has bounced off: pressed in there, and what is opposite stays where it is */
function pressed(b: Brush, { x, y, size, dents }: SeenPlanet, paint: () => void): void {
  const { ctx } = b;
  if (!dents.length) { paint(); return; }
  ctx.save();
  for (const { angle, deep } of dents) { ctx.translate(x, y); ctx.rotate(angle); ctx.translate(-deep / 2, 0); ctx.scale(1 - deep / size / 2, 1 + deep / size / 3); ctx.rotate(-angle); ctx.translate(-x, -y); }
  paint();
  ctx.restore();
}
/** scale: pixels for 1, as it is without anything that is pressed in */
export function bodies(b: Brush, all: readonly Body[], paint: (body: Body, scale: number) => void): void {
  const { a, b: c } = b.ctx.getTransform(), scale = Math.hypot(a, c);
  for (const body of all) pressed(b, body.p, () => paint(body, scale));
}

/** Whom a field holds, or would hold: where they are seen from its middle. much: more the further they are inside, so that nothing is there at once. */
export const guestsOf = ({ p }: Body, { stars }: Picture): { place: number; angle: number; much: number }[] => p.near.flatMap((place) => { const s = stars.find((o) => o.place === place); return s ? [{ place, angle: Math.atan2(s.y - p.y, s.x - p.x), much: within((p.field - Math.hypot(s.x - p.x, s.y - p.y)) / 2.5) }] : []; });
/** Their light lies softly on the edge next to them, and runs out along it */
export function lit(b: Brush, body: Body, picture: Picture, inwards: number): void {
  const { p } = body, { ctx } = b;
  for (const { place, angle, much } of guestsOf(body, picture)) {
    const x = p.x + Math.cos(angle) * p.field, y = p.y + Math.sin(angle) * p.field, ink = b.color(place), reach = Math.min(15, p.field * 0.8);
    // In the middle of an eight there is no edge: the light goes out towards it, and what is left of it lies in both halves alike
    b.faint(much * (p.eight ? within(1 + (Math.hypot(x - p.eight.x, y - p.eight.y) - p.field) / 4) : 1), () => {
      b.joined(p.x, p.y, p.field, p.eight, () => b.disc(x, y, reach, shine(b, x, y, 0, reach, [[0, clear(ink, inwards)], [0.35, clear(ink, inwards * 0.4)], [1, clear(ink, 0)]])));
      b.side(p.x, p.y, p.eight, () => { ctx.strokeStyle = shine(b, x, y, 0, reach, [[0, clear(ink, 0.95)], [0.45, clear(ink, 0.57)], [1, clear(ink, 0)]]); ctx.lineWidth = 0.24; ctx.beginPath(); ctx.arc(p.x, p.y, p.field - 0.1, angle - 1.3, angle + 1.3); ctx.stroke(); });
    });
  }
}
/** The field of a black hole: dark towards the middle, and fine circles that get smaller, as whoever holds on does */
export function drawnIn(b: Brush, { x, y, size, field }: SeenPlanet, time: number, light: string): void {
  const dark = b.ink.hole;
  b.disc(x, y, field, shine(b, x, y, size, field, [[0, clear(dark, 0.95)], [0.6, clear(dark, 0.62)], [1, clear(dark, 0.3)]]));
  for (let i = 0; i < 4; i++) { const way = (time * 0.07 + i / 4) % 1; b.faint(0.28 * Math.min(1, way * 4, (1 - way) * 3), () => b.ring(x, y, size * 1.5 + (1 - way) ** 1.3 * (field - size * 1.5), light, 0.1)); }
}
/** Light along the edge of the sky, so far inwards. It does not move, so it belongs to the ground. */
export function pane(b: Brush, { left, top, scale, width, height }: Frame, deep: number, light: string, much: number): void {
  const { ctx } = b;
  ctx.save(); ctx.translate(left, top); ctx.scale(scale, scale);
  for (const [x0, y0, x1, y1] of [[0, 0, deep, 0], [width, 0, width - deep, 0], [0, 0, 0, deep], [0, height, 0, height - deep]] as const) { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, clear(light, much)); g.addColorStop(0.35, clear(light, much * 0.35)); g.addColorStop(1, clear(light, 0)); ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), x0 === x1 ? width : deep, y0 === y1 ? height : deep); }
  ctx.restore();
}
/** How many of something there are in a window, if so many are in a sky of 160 x 90 */
export const unitOf = (width: number, height: number): number => Math.sqrt((width * height) / (160 * 90));

/** What is flat has no light around it */
export interface Ways { flat: boolean; ring: (b: Brush, r: SeenRing, time: number) => void; mouth: (b: Brush, m: SeenMouth, time: number) => void; halo?: (b: Brush, s: Picture['spheres'][number]) => void }
/** Whoever is out fades. Six motes of them drift away, and a small one stays until the next round. */
function gone(b: Brush, { in: isIn, sunk, grown, x, y, place }: SeenStar): void {
  if (isIn || sunk) return;
  const away = 1 - grown, color = b.color(place);
  b.faint(0.6 * soft(away), () => { b.disc(x, y, 0.34, color); b.ring(x, y, 0.95, color, 0.1); });
  if (away < 1) b.faint(0.8 * grown, () => { for (let i = 0; i < 6; i++) { const a = (i * TURN) / 6 + TURN / 12, r = 1.6 + 3.4 * soft(away); b.disc(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.42 * (1 - away * 0.5), color); } });
}
function wave(b: Brush, { x, y, radius, owner, opacity }: SeenWave, flat: boolean): void {
  const color = owner === NOBODY ? b.ink.print : b.color(owner);
  b.faint(opacity, () => {
    b.ring(x, y, radius, color, 0.35);
    if (flat) { b.faint(0.3, () => b.ring(x, y, radius - 0.95, color, 1.5)); return; }
    b.ring(x, y, Math.max(0.1, radius - 2.5), shine(b, x, y, Math.max(0, radius - 5), radius, [[0, clear(color, 0)], [1, clear(color, 0.32)]]), 5);
  });
}
/** The last one stands in the light */
function winner(b: Brush, { x, y, won }: SeenStar, time: number, flat: boolean): void {
  const { ctx } = b, { gold } = b.ink, out = soft(won);
  b.faint(Math.min(1, won * 2), () => {
    if (!flat) { added(b, () => b.disc(x, y, 9 * out, shine(b, x, y, 0, 9 * out, [[0, clear(gold, 0.6)], [0.4, clear(gold, 0.22)], [1, clear(gold, 0)]]))); b.ring(x, y, 2.9, gold, 0.16); return; }
    ctx.fillStyle = gold; ctx.beginPath();
    for (let i = 0; i < 12; i++) { const a = (i * TURN) / 12 + time * 0.1, at = (r: number, o: number): void => ctx.lineTo(x + Math.cos(a + o) * r, y + Math.sin(a + o) * r); ctx.moveTo(x + Math.cos(a - 0.12) * 2.9, y + Math.sin(a - 0.12) * 2.9); at(3.2 + 2.2 * out * (i % 2 ? 1 : 0.6), 0); at(2.9, 0.12); ctx.closePath(); }
    ctx.fill();
  });
}
/** Something quick goes round in the field of a neutron star: three broken circles, the inner ones sooner */
export function currents(b: Brush, { x, y, field }: SeenPlanet, time: number, color: string, width: number): void { for (const [part, count, quick] of [[0.28, 2, 1.1], [0.52, 3, 0.62], [0.78, 4, 0.4]] as const) b.faint(0.32, () => b.broken(x, y, field * part, count, 0.42, time * quick, color, width)); }
/** A neutron star is tiny and turns like a lighthouse: light to both sides, that wanders round slowly */
export function lighthouse(b: Brush, { x, y, size }: SeenPlanet, time: number, color: string, much: number): void {
  const { ctx } = b;
  added(b, () => {
    b.disc(x, y, size * 5, shine(b, x, y, size * 0.6, size * 5, [[0, clear(color, much)], [0.3, clear(color, much * 0.35)], [1, clear(color, 0)]]));
    for (const a of [time * 0.55, time * 0.55 + TURN / 2]) for (const [long, wide] of [[15, 0.2], [11, 0.09]] as const) { ctx.fillStyle = shine(b, x, y, 0, long, [[0, clear(color, much)], [0.4, clear(color, much * 0.4)], [1, clear(color, 0)]]); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, long, a - wide, a + wide); ctx.fill(); }
  });
}
/** What goes into an end of a wormhole or comes out of it is felt at both: a circle goes out, as from a drop */
export function stir(b: Brush, { x, y, stirred }: SeenMouth, color: string): void { if (stirred < 1) b.faint(0.7 * (1 - stirred), () => b.ring(x, y, MOUTH.size + 4 * soft(stirred), color, 0.25)); }
/** One end, as much of it as is there. The second wormhole of a level has one more ring around it, with pearls on it: whoever does not see its colour knows it by that. */
export function end(b: Brush, m: SeenMouth, paint: () => void): void {
  const { x, y, second, there = 1 } = m, { ctx } = b, color = second ? b.ink.orange : b.ink.green;
  if (there <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(there, there); ctx.translate(-x, -y);
  b.faint(there, () => {
    paint();
    if (!second) return;
    const r = MOUTH.size + 0.9;
    b.ring(x, y, r, color, 0.2);
    for (let i = 0; i < 6; i++) { const a = (i * TURN) / 6; b.disc(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.42, color); }
  });
  ctx.restore();
}
/** Everything that moves, in the order in which it lies above each other */
export function moving(b: Brush, picture: Picture, width: number, spheres: SphereLook, ways: Ways): void {
  const { time } = picture;
  for (const m of picture.mouths) end(b, m, () => ways.mouth(b, m, time));
  for (const r of picture.rings) ways.ring(b, r, time);
  for (const w of picture.waves) if (w.radius > 0) wave(b, w, ways.flat);
  for (const star of picture.stars) gone(b, star);
  for (const star of picture.leaving) { wake(b, star); figure(b, star); }
  for (const star of picture.stars) wake(b, star);
  if (ways.halo) for (const s of picture.spheres) if (s.owner >= NOBODY) ways.halo(b, s);
  for (const s of picture.spheres) sphere(b, spheres, s, time);
  for (const star of picture.stars) {
    if (!star.grown) continue;
    if (star.won) winner(b, star, time, ways.flat);
    figure(b, star);
  }
  if (picture.ready) for (const star of picture.stars) b.label(star, width, b.ink.ink, b.ink.night, picture.voyage && picture.planets[0]);
}
/** In pixels of the page: the sign of the menu, and before a round the places of those who tap */
export function margin(b: Brush, { menu, taps, size }: Margin): void {
  const { ctx } = b;
  b.faint(0.6, () => {
    ctx.lineCap = 'round';
    if (menu) for (const line of [-1, 0, 1]) b.line([[menu.x - size * 0.45, menu.y + line * size * 0.32], [menu.x + size * 0.45, menu.y + line * size * 0.32]], b.ink.ink, size * 0.1);
    for (const { x, y, place } of taps) { b.ring(x, y, size * 1.15, b.color(place), size * 0.07); b.disc(x, y, size * 0.5, b.color(place)); }
    ctx.lineCap = 'butt';
  });
}
/** On windows without room for a picture above the title: the edge of something large, far below */
export function horizon(b: Brush, width: number, height: number, light: string, much: number): void {
  const r = Math.max(width, height) * 1.1, x = width / 2, y = height * 0.9 + r, air = height * 0.16;
  b.ring(x, y, r + air / 2, shine(b, x, y, r, r + air, [[0, clear(light, much)], [0.2, clear(light, much * 0.35)], [1, clear(light, 0)]]), air);
}

/** A place on a ball, seen from in front: x, y from -1 to 1, and z less than 0 behind */
export function seenAt(lon: number, lat: number, turn: number, roll: number, pitch: number): [number, number, number] {
  const a = (lon - turn) * RAD, c = Math.cos(lat * RAD), x = c * Math.sin(a), y0 = Math.sin(lat * RAD), z0 = c * Math.cos(a), y = y0 * Math.cos(pitch) - z0 * Math.sin(pitch), z = z0 * Math.cos(pitch) + y0 * Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  return [x * cr + y * sr, x * sr - y * cr, z];
}
export type Spot = readonly [number, number];
export interface Round { x: number; y: number; size: number }
/** An area on a ball. What is behind it lies along its edge. */
export function patch(b: Brush, { x, y, size }: Round, points: readonly Spot[], turn: number, roll: number, pitch: number): void {
  const { ctx } = b; let front = false;
  const all = points.map(([lon, lat]) => { const p = seenAt(lon, lat, turn, roll, pitch); if (p[2] > 0) front = true; else { const l = Math.hypot(p[0], p[1]) || 1; p[0] /= l; p[1] /= l; } return p; });
  if (!front) return;
  ctx.beginPath();
  // Rounded corners: from the middle of each side to the next
  all.forEach((p, i) => { const q = all[(i + 1) % all.length]!, mx = x + ((p[0] + q[0]) / 2) * size, my = y + ((p[1] + q[1]) / 2) * size; if (i) ctx.quadraticCurveTo(x + p[0] * size, y + p[1] * size, mx, my); else ctx.moveTo(mx, my); });
  const p = all[0]!, q = all[1]!; ctx.quadraticCurveTo(x + p[0] * size, y + p[1] * size, x + ((p[0] + q[0]) / 2) * size, y + ((p[1] + q[1]) / 2) * size); ctx.fill();
}
