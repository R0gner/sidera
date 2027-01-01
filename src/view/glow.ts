/** Almost only light: dark balls with a thin lit edge, towns on the night side of the Earth, fields like bubbles. The quietest of them. */
import { MOUTH, NOBODY, RING } from '../sim/index.ts';
import { emblemOf, row, TURN, type Brush } from './brush.ts';
import { isThere, keep, partOf, pixels, put, show, type World } from './globe.ts';
import type { Festive, Look } from './looks.ts';
import { soft, type SeenMouth, type SeenPlanet, type SeenRing, type SeenSphere } from './scene.ts';
import { added, bodies, bodiesOf, clear, currents, drawnIn, half, horizon, lightAt, lighthouse, lit, margin, moving, pale, pane, patch, ROLL, seenAt, shine, stir, turnOf, unitOf, type Body, type Round, type Spot, type Ways } from './space.ts';
import { ease, LANDS, REACH, within, type SurfaceName } from './surfaces.ts';

const TINT = { sun: '#ffbe4a', planet: '#3f8cff', moon: '#aab4c8', neutron: '#a08aff' } as const;
/** The light of each, as long as its surface is not there */
const EDGES: Partial<Record<World, string>> = { earth: '#8fbcff', mars: '#e08a62', jupiter: '#dcb48c', saturn: '#e4cb92', neptune: '#8fa8f2', moon: '#c4c9d3' };
/** Where people live, so many lights that one knows the lands by them */
const CITIES: readonly Spot[] = (() => {
  const all: Spot[] = [], next = row(3);
  for (const [lon, lat, w, h, n] of [[8, 49, 15, 6, 34], [13, 42, 3, 5, 8], [-4, 40, 5, 4, 8], [-2, 53, 2.5, 3, 8], [32, 51, 14, 7, 14], [31, 29, 1, 4, 10], [30, 31, 2, 1, 5], [37, 34, 3, 5, 6], [50, 27, 7, 5, 8], [4, 8, 9, 4, 10], [28, -27, 4, 4, 7], [18, -33.5, 1.5, 1, 2], [38, 0, 4, 8, 6], [-8, 32, 5, 3, 5], [78, 22, 9, 10, 34], [89, 23, 2, 2, 5], [116, 33, 8, 9, 34], [127, 37, 2, 2, 6], [137, 35.5, 5, 2.5, 12], [106, 14, 6, 7, 9], [110, -7, 5, 1, 7], [150, -33, 3, 4, 6], [-80, 39, 9, 6, 34], [-95, 36, 9, 7, 16], [-120, 37, 3, 7, 11], [-99, 20, 5, 3, 7], [-46, -23, 6, 5, 12], [-38, -9, 3, 6, 7], [-59, -34, 3, 3, 6], [-75, 5, 4, 5, 6], [-71, -33, 1, 4, 3]] as const) for (let i = 0; i < n * 1.8; i++) all.push([lon + (next() + next() - 1) * w, lat + (next() + next() - 1) * h]);
  return all;
})();

/** Dark bands over what is lit, where there are any */
const BANDS = [[-0.62, 0.16, 0.3], [-0.24, 0.2, 0.42], [0.2, 0.24, 0.42], [0.55, 0.1, 0.3]] as const;

/** The night side of the Earth: lands that one hardly sees, and lights where people live */
function towns(b: Brush, p: Round, i: number, time: number, lx: number, ly: number, scale: number): void {
  const r = pixels(p.size * scale), turn = turnOf('earth', i, time), roll = ROLL.earth!;
  const canvas = keep(`towns ${i}`, r, turn, lx, ly, (ctx, n) => {
    const on = b.on(ctx), one = { x: 0, y: 0, size: 1 };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, n, n); ctx.setTransform(r, 0, 0, r, n / 2, n / 2);
    on.inside(0, 0, 0.995, () => { ctx.fillStyle = 'rgba(150,196,236,.1)'; for (const land of LANDS) patch(on, one, land, turn, roll, 0.32); });
    for (const [lon, lat] of CITIES) { const [x, y, z] = seenAt(lon, lat, turn, roll, 0.32); if (z > 0.08) on.faint(within(z * 3) * (1 - ease(0.05, 0.4, x * lx + y * ly)) * 0.85, () => on.disc(x, y, 0.011, '#ffcf87')); }
  });
  show(b, canvas, r, p.x, p.y, p.size);
}
function ringsOf(b: Brush, { x, y, size }: Round, below: boolean, light: number): void {
  const { ctx } = b, roll = ROLL.saturn!, side = Math.cos(light - roll) * size * 2;
  half(b, x, y, roll, below, () => {
    ctx.scale(1, 0.3);
    for (const [r, w, o] of [[1.5, 0.06, 0.34], [1.72, 0.2, 0.4], [2.08, 0.1, 0.6]] as const) { const g = ctx.createLinearGradient(side, 0, -side, 0); g.addColorStop(0, `rgba(255,236,198,${o})`); g.addColorStop(0.55, `rgba(220,176,110,${o * 0.5})`); g.addColorStop(1, `rgba(190,140,80,${o * 0.16})`); b.ring(0, 0, r * size, g, w * size); }
  });
}
function planet(b: Brush, p: Round, world: World, i: number, time: number, lx: number, ly: number, scale: number): void {
  const { ctx } = b, { x, y, size } = p, name = `night_${world}` as SurfaceName, light = Math.atan2(ly, lx), edge = EDGES[world]!;
  if (world === 'saturn') ringsOf(b, p, false, light);
  if (partOf(name) < 1) { const g = ctx.createLinearGradient(x + Math.cos(light) * size, y + Math.sin(light) * size, x - Math.cos(light) * size, y - Math.sin(light) * size); g.addColorStop(0, edge); g.addColorStop(0.5, '#0c1219'); g.addColorStop(1, '#0a0f16'); b.disc(x, y, size, g); }
  put(b, name, x, y, size * REACH.sickle, light + TURN / 2);
  switch (world) {
    case 'earth': towns(b, p, i, time, lx, ly, scale); break;
    case 'jupiter': b.inside(x, y, size * 0.998, () => { ctx.translate(x, y); ctx.rotate(ROLL.jupiter!); for (const [at, w, o] of BANDS) { ctx.fillStyle = `rgba(20,8,2,${o})`; ctx.fillRect(-size, (at - w / 2) * size, size * 2, w * size); } }); break;
    case 'mars': { const c = seenAt(0, 84, 0, ROLL.mars!, 0.15); b.inside(x, y, size * 0.995, () => { ctx.fillStyle = 'rgba(255,238,224,.6)'; ctx.beginPath(); ctx.ellipse(x + c[0] * size, y + c[1] * size, size * 0.28, size * 0.1, ROLL.mars!, 0, TURN); ctx.fill(); }); break; }
    case 'saturn': ringsOf(b, p, true, light); break;
    default:
  }
}
/** No light but a thread around it. That is stronger on one side, which wanders round slowly. */
function hole(b: Brush, { x, y, size }: SeenPlanet, time: number): void {
  if (!isThere('thread')) b.ring(x, y, size * 1.03, 'rgba(255,226,190,.6)', size * 0.05);
  put(b, 'thread', x, y, size * REACH.thread, time * 0.12);
  b.disc(x, y, size, b.ink.hole);
}
function body(b: Brush, { p, i, kind, world, lx, ly }: Body, time: number, scale: number): void {
  const { x, y, size } = p;
  switch (kind) {
    case 'hole': hole(b, p, time); break;
    case 'sun':
      if (partOf('ember') < 1) b.disc(x, y, size, shine(b, x, y, 0, size, [[0, '#a45312'], [0.6, '#bd6a1c'], [1, '#ffc866']]));
      put(b, 'ember', x, y, size * REACH.ember, time * 0.02); break;
    case 'neutron': lighthouse(b, p, time, '#a594ff', 0.6); b.disc(x, y, size, '#8d76f0'); b.ring(x, y, size - 0.1, '#e2dbff', 0.2); break;
    default: planet(b, p, world, i, time, lx, ly, scale);
  }
}
function halo(b: Brush, { x, y, owner, fill }: SeenSphere): void {
  const color = owner === NOBODY || fill < 0.5 ? b.ink.print : b.color(owner);
  // One small picture for each colour: there are many spheres
  const r = 24, canvas = keep(`halo ${color}`, r, 0, 0, 0, (ctx) => { const on = b.on(ctx), m = r + 2; on.disc(m, m, r, shine(on, m, m, r * 0.32, r, [[0, clear(color, 0.3)], [0.4, clear(color, 0.11)], [1, clear(color, 0)]])); });
  show(b, canvas, r, x, y, 3.1);
}

const WAYS: Ways = {
  flat: false, halo,
  /** Threads of light that wind into it, in two hoops that turn against each other */
  mouth(b, m: SeenMouth, time) {
    const { ctx } = b, { x, y, second } = m, color = second ? b.ink.orange : b.ink.green, way = second ? -1 : 1, r = MOUTH.size - 0.2;
    b.ring(x, y, r, shine(b, x, y, r - 2, r + 2, [[0, clear(color, 0)], [0.5, clear(color, 0.4)], [1, clear(color, 0)]]), 4);
    ctx.strokeStyle = color; ctx.lineWidth = 0.22; ctx.beginPath();
    for (let i = 0; i < 7; i++) for (let k = 0; k <= 12; k++) { const t = k / 12, q = 0.9 + (r - 1.7) * t, a = -time * 0.9 * way + (i * TURN) / 7 + way * 2.4 * t; if (k) ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.stroke();
    b.broken(x, y, r, 3, 0.74, time * 0.45 * way, color, 0.34); b.broken(x, y, r - 0.8, 4, 0.6, -time * 0.6 * way, color, 0.2);
    b.disc(x, y, 0.9, b.ink.hole);
    stir(b, m, color);
  },
  /** A hoop of light */
  ring(b, { x, y, drawn, used, opacity }: SeenRing, time) {
    const r = RING.size - 0.3, from = -TURN / 4 + time * 0.1, to = from + TURN * drawn, { gold, asleep } = b.ink, out = r * (1 + 0.5 * soft(used));
    b.faint(opacity * (1 - used), () => {
      if (drawn === 1) b.faint(0.85 + 0.15 * Math.sin(time * 1.1), () => b.ring(x, y, out, shine(b, x, y, out - 2.2, out + 2.2, [[0, clear(gold, 0)], [0.5, clear(gold, 0.42)], [1, clear(gold, 0)]]), 4.4));
      b.ring(x, y, out, drawn < 1 ? asleep : gold, 0.36, from, to);
      if (drawn === 1) b.ring(x, y, out, '#fff6e0', 0.14);
    });
  },
};

export const GLOW: Look = {
  needs: ['night_moon', 'night_earth', 'night_jupiter', 'ember', 'thread', 'night_saturn', 'night_mars', 'night_neptune'],
  ground(b, width, height, sky) {
    const { ctx } = b, next = row(41), unit = sky?.scale ?? unitOf(width, height), many = Math.round((34 * width * height) / (160 * 90 * unit * unit));
    ctx.fillStyle = shine(b, width / 2, height / 2, 0, Math.hypot(width, height) * 0.55, [[0, '#0a1620'], [1, b.ink.night]]); ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < many; i++) { const x = next() * width, y = next() * height; b.faint(0.2 + 0.2 * next(), () => b.disc(x, y, 0.1 * unit, '#cfe2ee')); }
    if (sky) pane(b, sky, 7, '#82bed6', 0.17);
  },
  home(b, width, height, time) {
    const at = emblemOf(width, height), { lx, ly } = lightAt(0, 0, []);
    if (!at) { horizon(b, width, height, '#8fbcff', 0.3); return; }
    planet(b, { x: at.x, y: at.y, size: at.r * 1.35 }, 'earth', 0, time * 0.7, lx, ly, Math.hypot(b.ctx.getTransform().a));
  },
  fields(b, picture) {
    for (const { p, kind } of bodiesOf(picture)) {
      if (kind === 'hole') { drawnIn(b, p, picture.time, '#ffcf9a'); continue; }
      // As a bubble: hardly anything in the middle, and light towards its edge
      const tint = TINT[kind], much = kind === 'moon' ? 0.9 : 1;
      b.side(p.x, p.y, p.eight, () => b.disc(p.x, p.y, p.field, shine(b, p.x, p.y, 0, p.field, [[0, clear(tint, 0.05 * much)], [0.55, clear(tint, 0.07 * much)], [0.85, clear(tint, 0.13 * much)], [1, clear(tint, 0.23 * much)]])));
      if (kind === 'neutron') currents(b, p, picture.time, pale(tint), 0.14);
    }
  },
  margin, halo,
  wall: ({ ctx }, edge) => edge.stroke(ctx, 'rgba(190,226,240,.6)', 0.2),
  sky(b, picture, { width }, spheres) {
    const all = bodiesOf(picture);
    for (const it of all) { b.side(it.p.x, it.p.y, it.p.eight, () => b.ring(it.p.x, it.p.y, it.p.field - 0.05, it.kind === 'hole' ? 'rgba(255,207,154,.4)' : clear(pale(TINT[it.kind]), 0.5), 0.1)); lit(b, it, picture, 0.42); }
    bodies(b, all, (it, scale) => body(b, it, picture.time, scale));
    moving(b, picture, width, spheres, WAYS);
  },
  rays(b, { x, y, r, far, later, seconds }: Festive) {
    const { gold } = b.ink;
    added(b, () => b.faint(0.95 - 0.35 * later, () => {
      b.disc(x, y, far, shine(b, x, y, 0, Math.max(1, far * 0.75), [[0, clear(gold, 0.62)], [0.25, clear(gold, 0.28)], [0.6, clear(gold, 0.08)], [1, clear(gold, 0)]]));
      // Hoops of light that go out from the middle one after the other, slowly
      for (let i = 0; i < 4; i++) { const way = (seconds * 0.09 + i / 4) % 1, at = r * 1.5 + way * far * 0.7, wide = r * 0.5; b.faint(Math.min(1, way * 5, (1 - way) * 2) * 0.6, () => b.ring(x, y, at, shine(b, x, y, Math.max(0, at - wide), at + wide, [[0, clear(gold, 0)], [0.5, clear(gold, 0.55)], [1, clear(gold, 0)]]), wide * 2)); }
    }));
  },
  medal(b, { x, y, r, open }: Festive) {
    const big = r * open * 1.55;
    b.disc(x, y, big, b.ink.night); b.ring(x, y, big, b.ink.gold, Math.max(1.5, r * 0.035)); b.ring(x, y, big, '#fff6e0', Math.max(0.8, r * 0.012));
  },
};
