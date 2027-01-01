/** Seen out of a spaceship: bodies as they are, with seas, clouds, craters and a night side, in a very dark sky */
import { MOUTH, RING } from '../sim/index.ts';
import { emblemOf, row, TURN, type Brush } from './brush.ts';
import { globe, put, type World } from './globe.ts';
import type { Festive, Look } from './looks.ts';
import { soft, type SeenMouth, type SeenPlanet, type SeenRing } from './scene.ts';
import { added, bodies, bodiesOf, clear, currents, drawnIn, half, horizon, lightAt, lighthouse, lit, margin, moving, pale, pane, ROLL, shine, stir, turnOf, unitOf, type Body, type Ways } from './space.ts';
import { REACH } from './surfaces.ts';

const TINT = { sun: '#ffc838', planet: '#4f9dff', moon: '#c3c9d4', neutron: '#9f8cff' } as const, EDGE = 'rgba(255,190,140,.42)';
/** How much one sees of each from above */
const PITCH: Partial<Record<World, number>> = { earth: 0.32, mars: 0.15, saturn: 0.3 };

/** As black as it gets, with what falls into it. Light from behind is bent around it. Black is exactly what one may not touch. */
function hole(b: Brush, { x, y, size }: SeenPlanet, time: number): void {
  const tilt = -0.2, around = (below: boolean): void => half(b, x, y, tilt, below, () => put(b, 'disk', 0, 0, size * REACH.disk, time * 0.35, 0.24));
  around(false);
  put(b, 'bent', x, y, size * REACH.bent, tilt);
  b.disc(x, y, size, b.ink.hole);
  b.ring(x, y, size * 1.035, '#ffe3b8', size * 0.03);
  around(true);
}
function sun(b: Brush, { x, y, size }: SeenPlanet, i: number, time: number, scale: number, lx: number, ly: number): void {
  // The more there is of it, the less far its light reaches
  const far = size * REACH.corona * (size > 12 ? 0.8 : 1), turn = turnOf('sun', i, time);
  added(b, () => { b.disc(x, y, size * 1.5, shine(b, x, y, size * 0.95, size * 1.5, [[0, 'rgba(255,170,70,.4)'], [0.3, 'rgba(255,140,50,.14)'], [1, 'rgba(255,120,40,0)']])); put(b, 'corona1', x, y, far, time * 0.012); put(b, 'corona8', x, y, far, -time * 0.017 + 2); });
  globe(b, 'sun', `${i}`, x, y, size, { turn, over: 40 - turn * 0.7, lx, ly, roll: 0.12, pitch: 0, scale });
}
function planet(b: Brush, { x, y, size }: { x: number; y: number; size: number }, world: World, i: number, time: number, scale: number, lx: number, ly: number): void {
  const roll = ROLL[world] ?? 0.1 + i * 0.25, turn = turnOf(world, i, time);
  if (world === 'earth' || world === 'neptune') { const ax = x + lx * size * 0.06, ay = y + ly * size * 0.06; added(b, () => b.disc(ax, ay, size * 1.3, shine(b, ax, ay, size * 0.93, size * 1.3, [[0, 'rgba(96,164,255,.5)'], [0.25, 'rgba(70,140,255,.2)'], [1, 'rgba(50,110,255,0)']]))); }
  const rings = (below: boolean): void => half(b, x, y, roll, below, () => put(b, 'hoops', 0, 0, size * REACH.hoops, 0, 0.3));
  if (world === 'saturn') rings(false);
  globe(b, world, `${i}`, x, y, size, { turn, over: turn * 1.18 + 30, lx, ly, roll, pitch: PITCH[world] ?? 0, scale });
  if (world !== 'saturn') return;
  // The shadow of its rings
  b.inside(x, y, size, () => b.faint(0.45, () => { b.ctx.strokeStyle = '#120c06'; b.ctx.lineWidth = size * 0.1; b.ctx.beginPath(); b.ctx.ellipse(x, y - size * 0.06, size * 1.72, size * 0.47, roll, 0, TURN / 2); b.ctx.stroke(); }));
  rings(true);
}
function body(b: Brush, { p, i, kind, world, lx, ly }: Body, time: number, scale: number): void {
  switch (kind) {
    case 'hole': hole(b, p, time); break;
    case 'sun': sun(b, p, i, time, scale, lx, ly); break;
    // So hot that it is blue
    case 'neutron': { const { x, y, size } = p; lighthouse(b, p, time, '#a99aff', 0.75); b.disc(x, y, size, shine(b, x, y, 0, size, [[0, '#f1ecff'], [0.5, '#b9aaff'], [1, '#7a63e8']])); break; }
    default: planet(b, p, world, i, time, scale, lx, ly);
  }
}

const WAYS: Ways = {
  flat: false,
  /** Space that is wound up like water that runs off, with a rim of light in pieces */
  mouth(b, m: SeenMouth, time) {
    const { x, y, second } = m, color = second ? b.ink.orange : b.ink.green, way = second ? -1 : 1, r = MOUTH.size;
    added(b, () => b.disc(x, y, r * 1.7, shine(b, x, y, r * 0.5, r * 1.7, [[0, clear(color, 0.3)], [0.55, clear(color, 0.2)], [1, clear(color, 0)]])));
    b.disc(x, y, r, shine(b, x, y, 0, r, [[0, clear(b.ink.hole, 0.95)], [0.3, clear(b.ink.hole, 0.8)], [1, clear(color, 0.28)]]));
    b.whirl(x, y, 0.7, r - 0.5, 5, 0.5 * way, 0.07, -time * 0.9 * way, shine(b, x, y, 0.6, r, [[0, clear(color, 0.95)], [0.6, clear(color, 0.75)], [1, clear(color, 0.25)]]));
    b.broken(x, y, r - 0.1, 3, 0.74, time * 0.45 * way, color, 0.36);
    b.broken(x, y, r - 0.95, 4, 0.6, -time * 0.6 * way, color, 0.2);
    b.disc(x, y, 0.95, b.ink.hole);
    stir(b, m, color);
  },
  /** A gate that somebody has built: dark metal, whose lamps go on one after the other while it is not ready */
  ring(b, { x, y, drawn, used, opacity }: SeenRing, time) {
    const r = RING.size, from = time * 0.12 + 1.6 * soft(used) - TURN / 4, to = from + TURN * drawn, whole = drawn === 1, { gold, asleep } = b.ink;
    b.faint(opacity * (1 - used), () => {
      if (whole) added(b, () => b.disc(x, y, r * 1.9, shine(b, x, y, 0, r * 1.9, [[0, clear(gold, 0.24)], [0.5, clear(gold, 0.16)], [1, clear(gold, 0)]])));
      b.ring(x, y, r - 0.35, '#333b4a', 0.9, from, to); b.ring(x, y, r - 0.02, whole ? gold : asleep, 0.2, from, to); b.ring(x, y, r - 0.78, whole ? gold : asleep, 0.14, from, to);
      for (let i = 0; i < 12; i++) { if ((i + 0.5) / 12 > drawn) break; const a = from + ((i + 0.5) * TURN) / 12; b.disc(x + Math.cos(a) * (r - 0.38), y + Math.sin(a) * (r - 0.38), i % 3 ? 0.2 : 0.32, whole ? '#ffe2a6' : asleep); }
    });
  },
};

export const SHIP: Look = {
  needs: ['moon', 'earth', 'dust', 'jupiter', 'corona1', 'sun', 'saturn', 'hoops', 'disk', 'bent', 'corona8', 'mars', 'neptune'],
  ground(b, width, height, sky) {
    const { ctx } = b, next = row(23), unit = sky?.scale ?? unitOf(width, height), many = Math.round((190 * width * height) / (160 * 90 * unit * unit));
    ctx.fillStyle = b.ink.night; ctx.fillRect(0, 0, width, height);
    // A breath of the Milky Way
    ctx.save(); ctx.translate(width / 2, height / 2); ctx.scale(width / height, 1); put(b, 'dust', 0, 0, height / 2); ctx.restore();
    for (let i = 0; i < many; i++) { const big = next() ** 7, x = next() * width, y = next() * height; b.faint(0.16 + 0.34 * big + 0.14 * next(), () => b.disc(x, y, (0.07 + 0.13 * big) * unit, next() < 0.25 ? '#ffdcb8' : '#cfdcff')); }
    if (sky) pane(b, sky, 2.6, '#96beff', 0.14);
  },
  home(b, width, height, time) {
    const at = emblemOf(width, height), { lx, ly } = lightAt(0, 0, []);
    if (!at) { horizon(b, width, height, '#4f9dff', 0.34); return; }
    planet(b, { x: at.x, y: at.y, size: at.r * 1.35 }, 'earth', 0, time * 0.7, Math.hypot(b.ctx.getTransform().a), lx, ly);
  },
  fields(b, picture) {
    for (const { p, kind } of bodiesOf(picture)) {
      if (kind === 'hole') { drawnIn(b, p, picture.time, '#ffb27a'); continue; }
      const tint = TINT[kind], much = kind === 'planet' ? 1.15 : kind === 'moon' ? 0.85 : 1;
      b.side(p.x, p.y, p.eight, () => b.disc(p.x, p.y, p.field, shine(b, p.x, p.y, p.size, p.field, [[0, clear(tint, 0.2 * much)], [0.45, clear(tint, 0.125 * much)], [1, clear(tint, 0.1 * much)]])));
      if (kind === 'neutron') currents(b, p, picture.time, pale(tint), 0.16);
    }
  },
  margin,
  wall: ({ ctx }, edge) => edge.stroke(ctx, 'rgba(200,220,255,.62)', 0.2),
  sky(b, picture, { width }, spheres) {
    const all = bodiesOf(picture);
    for (const it of all) { b.side(it.p.x, it.p.y, it.p.eight, () => b.ring(it.p.x, it.p.y, it.p.field - 0.06, it.kind === 'hole' ? EDGE : clear(pale(TINT[it.kind]), 0.46), 0.12)); lit(b, it, picture, 0.3); }
    bodies(b, all, (it, scale) => body(b, it, picture.time, scale));
    moving(b, picture, width, spheres, WAYS);
  },
  rays(b, { x, y, r, far, open, later, seconds }: Festive) {
    const { ctx } = b, { gold } = b.ink;
    added(b, () => {
      b.faint(0.9 - 0.35 * later, () => {
        ctx.fillStyle = shine(b, x, y, r, Math.max(r + 1, far * 0.8), [[0, clear(gold, 0.5)], [0.35, clear(gold, 0.2)], [1, clear(gold, 0)]]); ctx.beginPath();
        for (let i = 0; i < 14; i++) { const a = (i * TURN) / 14 + seconds * 0.05, w = i % 2 ? 0.11 : 0.06; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a - w) * far, y + Math.sin(a - w) * far); ctx.lineTo(x + Math.cos(a + w) * far, y + Math.sin(a + w) * far); ctx.closePath(); }
        ctx.fill();
        b.disc(x, y, r * 5 * open, shine(b, x, y, 0, Math.max(1, r * 5 * open), [[0, 'rgba(255,170,80,.75)'], [0.33, 'rgba(255,150,60,.42)'], [1, 'rgba(255,120,40,0)']]));
      });
      const half1 = r * open * 1.5 * REACH.corona; put(b, 'corona1', x, y, half1, seconds * 0.05); put(b, 'corona8', x, y, half1, -seconds * 0.04);
    });
  },
  medal(b, { x, y, r, open }: Festive) {
    const big = r * open * 1.55;
    b.disc(x, y, big, b.ink.field); b.disc(x, y, big, shine(b, x, y, big * 0.6, Math.max(0.1, big), [[0, 'rgba(255,190,90,0)'], [1, 'rgba(255,190,90,.4)']]));
    b.ring(x, y, big, b.ink.gold, Math.max(1.5, r * 0.03));
  },
};
