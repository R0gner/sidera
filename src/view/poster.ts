/** Illustrated, as on a well made poster: flat areas in few shades, clear outlines, no light that fades */
import { MOUTH, RING } from '../sim/index.ts';
import { emblemOf, row, TURN, type Brush } from './brush.ts';
import { keep, pixels, show, type World } from './globe.ts';
import type { Festive, Look } from './looks.ts';
import { soft, type SeenMouth, type SeenPlanet, type SeenRing } from './scene.ts';
import { bodies, bodiesOf, clear, currents, guestsOf, half, lightAt, margin, moving, patch, ROLL, seenAt, stir, turnOf, unitOf, type Body, type Round, type Spot, type Ways } from './space.ts';
import { LANDS, RAD, SOUTH } from './surfaces.ts';

const FLAT = { hill: '#272033', hill2: '#2d253a', dark: '#17121f', cream: '#fbf1dc', sun: '#f4a63a', sun2: '#f9bd4f', sun3: '#fdd476', ember: '#dd7f2c', sea: '#2d78a8', sea2: '#3c8fbd', land: '#a9c27c', dry: '#dcc48a', ice: '#f2f0e4', moon: '#b9b4bd', moon2: '#a19ba8', moon3: '#cfcad0' } as const;
const TINT = { sun: '#f4b23a', planet: '#4a9fe0', moon: '#b9b4c4', neutron: '#9d83f2' } as const;

const round = (lon: number, lat: number, w: number, h = w, wild = 0): Spot[] => Array.from({ length: 14 }, (_, i) => { const a = (i * TURN) / 14, r = 1 + wild * (Math.sin(a * 2 + lon) + 0.7 * Math.sin(a * 3 + lat)); return [lon + (Math.cos(a) * w * r) / Math.max(0.3, Math.cos(lat * RAD)), lat + Math.sin(a) * h * r] as const; });
/** A line along a degree of latitude, with round ends */
function strip(b: Brush, { x, y, size }: Round, lon: number, lat: number, long: number, width: number, turn: number, roll: number, pitch: number): void {
  const { ctx } = b; let on = false; ctx.lineWidth = width * size; ctx.beginPath();
  for (let i = 0; i <= 12; i++) { const p = seenAt(lon + (i / 12 - 0.5) * long, lat, turn, roll, pitch); if (p[2] < 0) { on = false; continue; } if (on) ctx.lineTo(x + p[0] * size, y + p[1] * size); else ctx.moveTo(x + p[0] * size, y + p[1] * size); on = true; }
  ctx.stroke();
}
/** Away from the light in two flat steps */
function shade(b: Brush, { x, y, size }: Round, light: number): void {
  const { ctx } = b;
  for (const [off, opacity] of [[0.34, 0.3], [0.72, 0.3]] as const) { ctx.fillStyle = clear(FLAT.dark, opacity); ctx.beginPath(); ctx.rect(x - size * 2, y - size * 2, size * 4, size * 4); ctx.moveTo(x + Math.cos(light) * size * off + size * 1.06, y + Math.sin(light) * size * off); ctx.arc(x + Math.cos(light) * size * off, y + Math.sin(light) * size * off, size * 1.06, 0, TURN); ctx.fill('evenodd'); }
}
const NEAR_LANDS = [...LANDS, SOUTH.concat([[180, -89], [-180, -89]])];
const DESERTS: readonly Spot[][] = [[[-15, 29], [0, 32], [20, 30], [32, 29], [35, 20], [30, 15], [10, 15], [-15, 17]], [[38, 30], [47, 30], [56, 22], [50, 15], [43, 16]], [[55, 45], [75, 47], [105, 46], [108, 39], [85, 37], [62, 36]], [[118, -21], [136, -19], [143, -25], [138, -31], [122, -29]], [[-116, 40], [-104, 38], [-103, 26], [-112, 30]]];
const CLOUDS = [[-30, 8, 46, 0.1], [-16, 2, 24, 0.09], [-48, -28, 52, 0.11], [-28, -34, 30, 0.1], [14, -42, 50, 0.1], [22, 52, 30, 0.1], [-28, 47, 38, 0.1], [62, 6, 40, 0.1], [74, -1, 22, 0.08], [95, -30, 50, 0.11], [130, 24, 46, 0.1], [142, 17, 26, 0.09], [170, -8, 40, 0.1], [-120, 12, 50, 0.1], [-100, 46, 34, 0.1], [-150, -32, 50, 0.11], [-165, 38, 44, 0.1]] as const;
const CRATERS = [[-32, 26, 19, 1], [22, 30, 12, 1], [34, 4, 15, 1], [-22, -22, 13, 1], [-56, -2, 11, 1], [6, -46, 8, 0], [48, -30, 7, 0], [-4, 6, 5, 0], [-48, -42, 6, 0], [60, 32, 6, 0], [-8, 60, 7, 0], [18, -18, 4.5, 0], [70, -6, 6, 0]] as const;
/** Its tongues lean and breathe, two flat layers of them. The disc is exactly what one bounces off. */
function tongues(b: Brush, { x, y, size }: Round, time: number): void {
  const { ctx } = b, many = size > 12 ? 30 : 22;
  const layer = (out: number, count: number, turn: number, color: string): void => {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < count; i++) { const a = turn + (i * TURN) / count, w = TURN / count, l = 1 + out * (0.72 + 0.28 * Math.sin(i * 2.4 + time * 0.7)), at = (r: number, o: number): Spot => [x + Math.cos(a + o * w) * r * size, y + Math.sin(a + o * w) * r * size]; if (!i) ctx.moveTo(...at(1, 0)); ctx.bezierCurveTo(...at(1.01, 0.34), ...at(l, 0.45), ...at(l, 0.82)); ctx.bezierCurveTo(...at(1 + (l - 1) * 0.55, 0.68), ...at(1.01, 0.72), ...at(1, 1)); }
    ctx.fill();
  };
  const reach = size > 12 ? 0.6 : 1;
  layer(0.42 * reach, many * 0.5 | 0, -time * 0.02, clear(FLAT.ember, 0.34)); layer(0.24 * reach, many, time * 0.03, FLAT.ember);
}
function sunny(b: Brush, p: Round, turn: number): void {
  const { ctx } = b, { x, y, size } = p;
  b.disc(x, y, size, FLAT.sun);
  b.inside(x, y, size, () => {
    const mx = x - size * 0.1, my = y - size * 0.1; b.disc(mx, my, size * 0.84, FLAT.sun2); b.disc(mx - size * 0.05, my - size * 0.05, size * 0.56, FLAT.sun3);
    ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const lon = ((i * 47) % 180) * 2 - 180, lat = ((i * 29) % 110) - 55; ctx.strokeStyle = clear(FLAT.ember, 0.42); strip(b, p, lon, lat, 14 + (i % 4) * 7, 0.022 + 0.012 * (i % 3), turn * 1.5, 0.2, 0); }
    ctx.fillStyle = clear('#b35a1c', 0.75); for (const [lon, lat, r] of [[-30, 20, 6], [-19, 15, 3.4], [44, -24, 5.5], [150, 18, 6], [-130, -20, 6]] as const) patch(b, p, round(lon, lat, r * 1.3, r, 0.08), turn * 1.5, 0.2, 0);
  });
}
function hole(b: Brush, { x, y, size }: SeenPlanet, time: number): void {
  const { ctx } = b;
  // Sickles that wind into it, each layer its own shade
  for (const [far, color, arms, turn] of [[2.3, '#4b2f4a', 3, 0.16], [1.85, '#a8503f', 3, 0.24], [1.45, '#f0a44a', 2, 0.34]] as const) {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < arms; i++) { const a = -time * turn - (i * TURN) / arms, n = 48, w = TURN * 0.62; for (let k = 0; k <= n; k++) { const t = k / n, r = size * (0.9 + (far - 0.9) * t ** 1.5), o = a + t * w; const px = x + Math.cos(o) * r, py = y + Math.sin(o) * r; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); } for (let k = n; k >= 0; k--) { const t = k / n, r = size * (0.7 + (far - 0.7) * t ** 2.6), o = a + t * w; ctx.lineTo(x + Math.cos(o) * r, y + Math.sin(o) * r); } ctx.closePath(); }
    ctx.fill();
  }
  b.disc(x, y, size, b.ink.hole); b.ring(x, y, size * 1.02, FLAT.cream, size * 0.045);
}
/** Tiny, and it turns like a lighthouse. What goes round in its field does so quicker than elsewhere. */
function neutron(b: Brush, { x, y, size }: SeenPlanet, time: number): void {
  const { ctx } = b, turn = time * 0.55;
  for (const [long, wide, opacity] of [[9, 0.3, 0.26], [6, 0.17, 0.5]] as const) for (const a of [turn, turn + TURN / 2]) { ctx.fillStyle = clear('#c9b8ff', opacity); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, long, a - wide / 2, a + wide / 2); ctx.fill(); }
  b.disc(x, y, size + 0.75, '#5b3fb0'); b.disc(x, y, size, '#bba6ff'); b.disc(x - size * 0.2, y - size * 0.2, size * 0.5, '#efe8ff');
}
/** The moon: large flat seas, and craters with a light bottom */
function moon(b: Brush, p: Round, turn: number, roll: number): void {
  const { ctx } = b;
  b.disc(p.x, p.y, p.size, FLAT.moon);
  for (const [lon, lat, r, sea] of CRATERS) { ctx.fillStyle = FLAT.moon2; patch(b, p, round(lon, lat, r, r, sea ? 0.05 : 0), turn, roll, 0); if (!sea) { ctx.fillStyle = FLAT.moon3; patch(b, p, round(lon + r * 0.25, lat - r * 0.22, r * 0.72), turn, roll, 0); } }
}
const SEAS: Partial<Record<World, string>> = { earth: FLAT.sea, mars: '#c9633f', jupiter: '#ecd5b4', saturn: '#e6c88c', neptune: '#3f7fc4' };
function planet(b: Brush, p: Round, world: World, turn: number, roll: number, light: number): void {
  const { ctx } = b, { x, y, size } = p;
  b.disc(x, y, size, SEAS[world]!);
  const band = (lat0: number, lat1: number, color: string): void => { ctx.fillStyle = color; ctx.save(); ctx.translate(x, y); ctx.rotate(roll); ctx.fillRect(-size * 1.1, -Math.sin(lat1 * RAD) * size, size * 2.2, (Math.sin(lat1 * RAD) - Math.sin(lat0 * RAD)) * size); ctx.restore(); };
  const strips = (color: string, list: readonly (readonly [number, number, number, number])[], shift = 1): void => { ctx.strokeStyle = color; ctx.lineCap = 'round'; for (const [lon, lat, long, w] of list) strip(b, p, lon, lat, long, w, turn * shift, roll, 0); };
    switch (world) {
      case 'earth':
        b.disc(x + Math.cos(light) * size * 0.3, y + Math.sin(light) * size * 0.3, size * 0.92, FLAT.sea2);
        ctx.fillStyle = FLAT.land; NEAR_LANDS.forEach((land, n) => { if (n === 5 || n === NEAR_LANDS.length - 1) ctx.fillStyle = FLAT.ice; patch(b, p, land, turn, roll, 0.32); ctx.fillStyle = FLAT.land; });
        ctx.fillStyle = FLAT.dry; for (const land of DESERTS) patch(b, p, land, turn, roll, 0.32);
        ctx.fillStyle = FLAT.ice; patch(b, p, round(0, 90, 2).map((_, k) => [k * 25.7, 78 + 3 * Math.sin(k * 2)] as const), turn, roll, 0.32);
        ctx.strokeStyle = clear(FLAT.cream, 0.86); ctx.lineCap = 'round'; for (const [lon, lat, long, w] of CLOUDS) strip(b, p, lon, lat, long * 0.72, w * 0.8, turn * 1.2, roll, 0.32);
        break;
      case 'mars':
        ctx.fillStyle = '#a84c34'; for (const [lon, lat, w, h] of [[-60, -28, 44, 12], [20, -24, 34, 11], [70, 14, 16, 22], [-30, 46, 30, 9], [140, -30, 50, 12], [-130, 20, 16, 13]] as const) patch(b, p, round(lon, lat, w, h, 0.17), turn, roll, 0.15);
        ctx.strokeStyle = '#83382a'; ctx.lineCap = 'round'; strip(b, p, -66, -8, 52, 0.055, turn, roll, 0.15); ctx.fillStyle = FLAT.ice; patch(b, p, round(0, 0, 1).map((_, k) => [k * 25.7, 74 + 3 * Math.sin(k * 2.3)] as const), turn, roll, 0.15);
        break;
      case 'jupiter':
        for (const [a, c, color] of [[-90, -58, '#a98a7b'], [-46, -34, '#c9a180'], [-24, -8, '#b9694a'], [6, 20, '#b0603f'], [30, 38, '#cfa27e'], [56, 90, '#a98a7b']] as const) band(a, c, color);
        strips('#e9cfa9', [[10, -14, 46, 0.045], [120, -17, 60, 0.04], [-90, -12, 50, 0.045], [50, 14, 60, 0.045], [-60, 11, 44, 0.04], [170, 15, 50, 0.045]]); strips('#b9694a', [[30, -3, 30, 0.03], [150, 2, 34, 0.03], [-100, 0, 40, 0.03]]);
        ctx.fillStyle = '#ecd5b4'; patch(b, p, round(12, -24, 17, 10), turn, roll, 0); ctx.fillStyle = '#9c3f2d'; patch(b, p, round(12, -24, 12, 6.5), turn, roll, 0);
        break;
      case 'saturn': for (const [a, c, color] of [[-90, -50, '#b99a6a'], [-30, -18, '#d1ad72'], [8, 20, '#d1ad72'], [34, 50, '#cba669'], [62, 90, '#b99a6a']] as const) band(a, c, color); break;
      default: strips('#77b3e2', [[0, 20, 80, 0.05], [90, -10, 60, 0.05], [-100, -30, 70, 0.05]]);
    }
}
/** What does not change until it has turned a little is kept as a picture: the same as globe() does for real surfaces */
function ball(b: Brush, world: World, id: string, p: Round, time: number, i: number, lx: number, ly: number, scale: number): void {
  const r = pixels(p.size * scale), turn = turnOf(world, i, time), roll = ROLL[world] ?? 0.1 * i, light = Math.atan2(ly, lx);
  const canvas = keep(`flat ${world} ${id}`, r, turn, lx, ly, (ctx, n) => {
    const on = b.on(ctx), one = { x: 0, y: 0, size: 1 };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, n, n); ctx.setTransform(r, 0, 0, r, n / 2, n / 2);
    on.inside(0, 0, 1, () => {
      switch (world) {
        case 'sun': sunny(on, one, turn); return;
        case 'moon': moon(on, one, turn, roll); break;
        default: planet(on, one, world, turn, roll, light);
      }
      shade(on, one, light);
    });
  });
  show(b, canvas, r, p.x, p.y, p.size);
}
function body(b: Brush, { p, i, kind, world, lx, ly }: Body, time: number, scale: number): void {
  const { x, y, size } = p, { ctx } = b, paint = (): void => ball(b, world, `${i}`, p, time, i, lx, ly, scale);
  if (kind === 'hole') { hole(b, p, time); return; }
  if (kind === 'neutron') { neutron(b, p, time); return; }
  switch (world) {
    case 'sun': tongues(b, p, time); paint(); break;
    case 'earth': b.disc(x, y, size * 1.1, clear('#8fd0f2', 0.2)); paint(); break;
    case 'saturn': {
      const ring = (below: boolean): void => half(b, x, y, ROLL.saturn!, below, () => { ctx.scale(1, 0.3); b.ring(0, 0, size * 1.48, '#a88a62', size * 0.22); b.ring(0, 0, size * 1.78, '#ead09a', size * 0.3); b.ring(0, 0, size * 2.1, '#c9a873', size * 0.2); });
      ring(false); paint(); ring(true); break;
    }
    default: paint();
  }
}

const WAYS: Ways = {
  flat: true,
  /** A whirl in two broken rings that turn against each other */
  mouth(b, m: SeenMouth, time) {
    const { x, y, second } = m, color = second ? b.ink.orange : b.ink.green, way = second ? -1 : 1, r = MOUTH.size;
    b.disc(x, y, r, clear(color, 0.18));
    b.broken(x, y, r - 0.3, 3, 0.72, time * 0.45 * way, color, 0.6);
    b.broken(x, y, r - 1.15, 4, 0.6, -time * 0.6 * way, color, 0.38);
    b.whirl(x, y, 0.5, r - 1.6, 4, 0.42 * way, 0.115, -time * 0.9 * way, color);
    b.disc(x, y, 0.95, b.ink.hole);
    stir(b, m, color);
  },
  /** Four wedges point to where one flies through */
  ring(b, { x, y, drawn, used, opacity }: SeenRing, time) {
    const { ctx } = b, r = RING.size, from = -TURN / 4, color = drawn < 1 ? b.ink.asleep : b.ink.gold, turn = time * 0.25 + 1.6 * soft(used);
    b.faint(opacity * (1 - used), () => {
      if (drawn === 1) b.disc(x, y, r, clear(b.ink.gold, 0.12));
      b.ring(x, y, r - 0.35, color, 0.7, from, from + TURN * drawn);
      ctx.fillStyle = color; ctx.beginPath();
      for (let i = 0; i < 4; i++) { if ((i + 0.5) / 4 > drawn) break; const a = turn + (i * TURN) / 4, at = (q: number, o: number): Spot => [x + Math.cos(a + o) * q, y + Math.sin(a + o) * q]; ctx.moveTo(...at(r - 0.6, -0.26)); ctx.lineTo(...at(r - 1.9, 0)); ctx.lineTo(...at(r - 0.6, 0.26)); }
      ctx.fill();
    });
  },
};

export const POSTER: Look = {
  ground(b, width, height, sky) {
    const { ctx } = b, next = row(8), unit = sky?.scale ?? unitOf(width, height), many = Math.round((64 * width * height) / (160 * 90 * unit * unit));
    ctx.fillStyle = b.ink.night; ctx.fillRect(0, 0, width, height);
    // Large quiet shapes in shades that hardly differ
    for (const [from, high, color, shift] of [[0.66, 0.16, FLAT.hill, 0.6], [0.84, 0.13, FLAT.hill2, 2.9]] as const) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, height); for (let i = 0; i <= 60; i++) { const u = i / 60; ctx.lineTo(u * width, height * (from + high * Math.sin(u * 5.2 + shift) + high * 0.4 * Math.sin(u * 11 + shift))); } ctx.lineTo(width, height); ctx.fill(); }
    for (let i = 0; i < many; i++) { const x = next() * width, y = next() * height, big = i % 8 === 0; b.faint(big ? 0.34 : 0.28, () => { if (big) b.star(x, y, 0, 4, 0.13 * unit, 0.7 * unit, FLAT.cream, 0.02 * unit); else b.disc(x, y, (0.13 + 0.1 * next()) * unit, FLAT.cream); }); }
  },
  home(b, width, height, time) {
    const at = emblemOf(width, height), { lx, ly } = lightAt(0, 0, []);
    if (!at) return;
    const p = { x: at.x, y: at.y, size: at.r * 1.2 };
    tongues(b, p, time); ball(b, 'sun', 'home', p, time, 0, lx, ly, Math.hypot(b.ctx.getTransform().a));
  },
  fields(b, picture) {
    for (const { p, kind } of bodiesOf(picture)) {
      if (kind === 'hole') { b.disc(p.x, p.y, p.field, clear('#0b0710', 0.45)); for (let i = 0; i < 3; i++) { const way = (picture.time * 0.06 + i / 3) % 1; b.faint(Math.min(1, way * 3) * 0.34, () => b.disc(p.x, p.y, p.size + (1 - way) * (p.field - p.size), '#0b0710')); } continue; }
      // Two flat steps: the whole field, and nearer to the body a little more
      b.side(p.x, p.y, p.eight, () => b.disc(p.x, p.y, p.field, clear(TINT[kind], kind === 'moon' ? 0.13 : 0.15))); b.disc(p.x, p.y, p.size + (p.field - p.size) * 0.5, clear(TINT[kind], 0.06));
      if (kind === 'neutron') currents(b, p, picture.time, TINT.neutron, 0.34);
    }
  },
  margin,
  wall: (b, edge) => b.faint(0.8, () => edge.stroke(b.ctx, FLAT.cream, 0.5)),
  sky(b, picture, { width }, spheres) {
    const all = bodiesOf(picture), { ctx } = b;
    for (const it of all) {
      const { p, kind } = it;
      b.side(p.x, p.y, p.eight, () => {
        b.ring(p.x, p.y, p.field - 0.07, kind === 'hole' ? 'rgba(240,164,74,.5)' : clear(TINT[kind], 0.62), 0.14);
        // Whom it holds: a flat sickle along the edge, next to them
        for (const { place, angle, much } of guestsOf(it, picture)) { const w = (7 / p.field) * (0.3 + 0.7 * much), n = 16; ctx.fillStyle = b.color(place); ctx.beginPath(); ctx.arc(p.x, p.y, p.field, angle - w, angle + w); for (let k = n; k >= 0; k--) { const t = (k / n) * 2 - 1, r = p.field - 0.62 * much * (1 - t * t); ctx.lineTo(p.x + Math.cos(angle + t * w) * r, p.y + Math.sin(angle + t * w) * r); } ctx.fill(); }
      });
    }
    bodies(b, all, (it, scale) => body(b, it, picture.time, scale));
    moving(b, picture, width, spheres, WAYS);
  },
  rays(b, { x, y, far, later, seconds }: Festive) {
    const { ctx } = b;
    for (const [color, shift, wide] of [[FLAT.ember, 0, 0.17], [FLAT.sun2, 0.5, 0.11]] as const) b.faint(0.75 - 0.4 * later, () => {
      ctx.fillStyle = color; ctx.beginPath();
      for (let i = 0; i < 12; i++) { const a = ((i + shift) * TURN) / 12 + seconds * 0.05; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a - wide / 2) * far, y + Math.sin(a - wide / 2) * far); ctx.lineTo(x + Math.cos(a + wide / 2) * far, y + Math.sin(a + wide / 2) * far); ctx.closePath(); }
      ctx.fill();
    });
  },
  medal(b, { x, y, r, open, seconds }: Festive) {
    const size = r * open * 1.5; if (size < 1) return;
    tongues(b, { x, y, size }, seconds); b.disc(x, y, size, FLAT.sun2); b.disc(x, y, size * 0.9, b.ink.field);
  },
};
