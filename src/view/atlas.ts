/** A chart of the sky from the 17th century: white and gold, printed on deep blue paper and coloured by hand */
import { MOUTH, NOBODY } from '../sim/index.ts';
import { emblemOf, row, TURN, type Brush } from './brush.ts';
import type { Frame, Margin } from './draw.ts';
import type { Festive } from './looks.ts';
import { figure, wake } from './figure.ts';
import { INK } from './look.ts';
import { soft, type Picture, type SeenMouth, type SeenPlanet, type SeenRing, type SeenStar } from './scene.ts';
import { sphere, type SphereLook } from './spheres.ts';
import { end, stir } from './space.ts';
import type { Wall } from './wall.ts';

const { night: PAPER, field: FIELD, print: PRINT, gold: GOLD, dark: DEEP } = INK;

function chart(b: Brush, x: number, y: number, unit: number, far: number): void {
  const { ctx } = b;
  // Circles and hours of a pole above the picture
  for (let r = 1; r < 9; r++) b.ring(x, y, unit * r, PRINT, unit / 190);
  ctx.beginPath();
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TURN; ctx.moveTo(x + Math.cos(a) * unit * 0.5, y + Math.sin(a) * unit * 0.5); ctx.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); }
  ctx.stroke();
}
/** What a map says it is: a sun, a globe, one with craters. Otherwise by its size and its place in the map. */
const ENGRAVED = { sun: 0, planet: 3, moon: 2, neutron: 5 } as const;
function engraved(b: Brush, p: SeenPlanet, i: number): void {
  const { ctx } = b, { x, y, size } = p, thin = Math.max(0.1, size * 0.028), kind = p.kind ? ENGRAVED[p.kind] : size > 3.5 ? 0 : 1 + (i % 4);
  b.disc(x, y, size, PRINT);
  b.inside(x, y, size, () => {
    switch (kind) {
      // The sun as on old charts: straight and waving rays by turns
      case 0: {
        b.ring(x, y, size * 0.93, DEEP, thin);
        for (let n = 0; n < 24; n++) {
          const a = (n * TURN) / 24, at = (r: number, off: number): [number, number] => [x + Math.cos(a + off) * r * size, y + Math.sin(a + off) * r * size];
          ctx.beginPath();
          if (n % 2) { ctx.moveTo(...at(0.5, -0.1)); ctx.lineTo(...at(0.87, 0)); ctx.lineTo(...at(0.5, 0.1)); ctx.closePath(); ctx.fillStyle = DEEP; ctx.fill(); } else { ctx.moveTo(...at(0.5, 0)); ctx.bezierCurveTo(...at(0.62, 0.12), ...at(0.7, -0.1), ...at(0.82, 0)); ctx.strokeStyle = DEEP; ctx.lineWidth = thin * 1.3; ctx.stroke(); }
        }
        b.disc(x, y, size * 0.46, GOLD); b.ring(x, y, size * 0.46, DEEP, thin * 1.4); b.ring(x, y, size * 0.38, DEEP, thin);
        break;
      }
      // Bands
      case 1: for (const [at, width] of [[-0.62, 1], [-0.4, 3.4], [-0.16, 1], [0.08, 5], [0.34, 1], [0.52, 2.4], [0.74, 1]] as const) b.line(Array.from({ length: 21 }, (_, n) => [x + (n / 10 - 1) * size, y + at * size + Math.sin(n * 0.9 + at * 9) * size * 0.025] as const), DEEP, thin * width); break;
      // Seas and craters
      case 2: for (const [dx, dy, r] of [[-0.35, -0.3, 0.3], [0.32, -0.42, 0.16], [0.4, 0.22, 0.34], [-0.2, 0.42, 0.2], [-0.62, 0.3, 0.1], [0.02, 0, 0.09]] as const) { b.ring(x + dx * size, y + dy * size, r * size, DEEP, thin * 1.3); b.ring(x + dx * size, y + dy * size, r * size * 0.6, DEEP, thin); } break;
      // A globe with its net
      case 3: for (const part of [0.34, 0.72]) { ctx.strokeStyle = DEEP; ctx.lineWidth = thin * 1.2; ctx.beginPath(); ctx.ellipse(x, y, size * part, size, 0, 0, TURN); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y, size, size * part, 0, 0, TURN); ctx.stroke(); } b.line([[x - size, y], [x + size, y]], DEEP, thin * 1.2); b.line([[x, y - size], [x, y + size]], DEEP, thin * 1.2); break;
      // Too small for a picture: a dark star
      case 5: b.star(x, y, 0, 4, size * 0.24, size * 0.86, DEEP, 0.02); break;
      // Half of it in lines
      default: for (let n = -9; n < 10; n++) { const at = (n / 9) * size, half = Math.sqrt(Math.max(0, size * size - at * at)); b.line([[x + Math.abs(at) * 0.15, y + at], [x + half, y + at]], DEEP, thin * 1.6); } b.ring(x - size * 0.42, y, size * 0.2, DEEP, thin * 1.2);
    }
  });
  b.ring(x, y, size - thin, DEEP, thin);
  b.ring(x, y, size, PRINT, thin * 1.4);
}

/** Everything behind the sky, in pixels of the page. sky: where it is, null on the first page. It stays as it is as long as the window does. */
export function ground(b: Brush, width: number, height: number, sky: Frame | null): void {
  const { ctx } = b;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, width, height);
  if (!sky) {
    // The first page: the sun with its degrees, as on the title of a book, and its rays over the whole sheet
    const at = emblemOf(width, height), x = width / 2, y = at?.y ?? height / 2, r = at?.r ?? height * 0.3, far = Math.hypot(width, height);
    b.faint(0.06, () => b.ticks(x, y, far, 48, () => far - r * 1.75, PRINT, 1.4));
    b.faint(0.12, () => { for (const part of [3.2, 5.2, 7.2, 9.2]) b.ring(x, y, r * part, PRINT, 1.3); });
    if (!at) return;
    b.disc(x, y, r * 1.62, FIELD);
    b.faint(0.75, () => { b.ring(x, y, r * 1.62, PRINT, 2); b.ring(x, y, r * 1.5, PRINT, 1); b.ticks(x, y, r * 1.62, 180, (i) => r * (i % 15 ? 0.12 : 0.24), PRINT, 1.2); });
    engraved(b, { x, y, size: r, field: 0, hole: false, near: [], dents: [] }, 0);
    return;
  }
  ctx.save(); ctx.translate(sky.left, sky.top); ctx.scale(sky.scale, sky.scale);
  ctx.beginPath(); ctx.rect(0, 0, sky.width, sky.height); ctx.clip();
  const wide = sky.width / 160, high = sky.height / 90;
  b.faint(0.1, () => chart(b, sky.width / 2, -62, 24, 280));
  // Small fixed stars, a few of them joined into figures
  const next = row(11);
  b.faint(0.34, () => {
    for (let i = 0; i < 46; i++) { const r = 0.16 + 0.2 * next() ** 2; b.disc(3 + next() * (sky.width - 6), 3 + next() * (sky.height - 6), r, PRINT); }
    for (const figure of [[[57, 8], [63, 13.5], [70, 12], [75, 17], [70, 22], [63, 13.500]], [[96, 76], [103, 80], [109, 76.500], [117, 82]], [[7, 41], [12, 46], [10, 52], [16, 55]], [[146, 39], [151, 44], [145, 49], [152, 53]]] as [number, number][][]) { for (const spot of figure) { spot[0] *= wide; spot[1] *= high; } b.line(figure, PRINT, 0.13); for (const [x, y] of figure) b.star(x, y, -Math.PI / 2, 6, 0.28, 0.75, PRINT, 0.05); }
  });
  ctx.restore();
}

/** Everything here leads inwards: circles that get smaller, and lines that bend into the middle */
function hole(b: Brush, { x, y, size, field }: SeenPlanet, time: number): void {
  for (let i = 0; i < 5; i++) { const way = (time * 0.12 + i / 5) % 1; b.faint(0.45 * Math.min(1, way * 4), () => b.ring(x, y, size + (1 - way) * (field - 1 - size), PRINT, 0.15)); }
  b.faint(0.3, () => {
    for (let arm = 0; arm < 12; arm++) b.line(Array.from({ length: 15 }, (_, i) => { const r = size + (field - 1 - size) * (1 - i / 14), a = (arm * TURN) / 12 + time * 0.08 + 1.5 * (i / 14) ** 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const; }), PRINT, 0.13);
  });
  // Large and black, with no more than a thin edge of gold: otherwise it looks like a planet
  b.disc(x, y, size + 0.9, INK.hole);
  b.ticks(x, y, size + 0.9, 36, () => 0.6, GOLD, 0.16, time * 0.08);
  b.ring(x, y, size + 0.9, GOLD, 0.3); b.ring(x, y, size, GOLD, 0.16);
}
/** It turns like a lighthouse, and in its field everything goes round quicker: broken circles, the inner ones sooner */
function lighthouse(b: Brush, { x, y, size, field }: SeenPlanet, time: number): void {
  b.faint(0.4, () => { for (const [part, count, quick] of [[0.28, 2, 1.1], [0.52, 3, 0.62], [0.78, 4, 0.4]] as const) { b.broken(x, y, field * part, count, 0.42, time * quick, PRINT, 0.16); b.broken(x, y, field * part - 0.5, count, 0.42, time * quick, PRINT, 0.1); } });
  // Fans of fine lines to both sides
  for (const side of [0, TURN / 2]) for (let i = -4; i <= 4; i++) { const a = time * 0.55 + side + i * 0.05, long = 9 - Math.abs(i) * 0.9; b.line([[x + Math.cos(a) * (size + 0.5), y + Math.sin(a) * (size + 0.5)], [x + Math.cos(a) * long, y + Math.sin(a) * long]], GOLD, 0.13); }
}
/** One end of a wormhole, coloured by hand: lines that wind into it, and two circles with degrees that turn against each other */
function mouth(b: Brush, m: SeenMouth, time: number): void {
  const { x, y, second } = m, color = second ? INK.orange : INK.green, way = second ? -1 : 1, r = MOUTH.size;
  b.disc(x, y, r, DEEP);
  b.whirl(x, y, 0.5, r - 1.3, 6, 0.45 * way, 0.07, -time * 0.9 * way, color);
  b.broken(x, y, r - 0.15, 3, 0.74, time * 0.45 * way, color, 0.34); b.ticks(x, y, r, 36, () => 0.7, color, 0.14, time * 0.45 * way);
  b.broken(x, y, r - 1, 4, 0.6, -time * 0.6 * way, color, 0.2);
  b.disc(x, y, 0.9, INK.hole); b.ring(x, y, 0.9, color, 0.12);
  stir(b, m, color);
}
/** Whoever is out fades, and six sparks leave them slowly. A small fixed star of the chart stays where it was, until the next round. */
function gone(b: Brush, star: SeenStar): void {
  if (star.in || star.sunk) return;
  const { x, y, place } = star, away = 1 - star.grown, color = b.color(place);
  b.faint(0.7 * soft(away), () => b.star(x, y, -TURN / 4, 6, 0.22, 1, color, 0.05));
  if (away < 1) b.faint(0.8 * star.grown, () => { for (let i = 0; i < 6; i++) { const a = (i * TURN) / 6 + TURN / 12, r = 1.6 + 3 * soft(away); b.star(x + Math.cos(a) * r, y + Math.sin(a) * r, a, 4, 0.12, 0.55 * (1 - away * 0.5), color, 0.05); } });
}
/** The last one gets the rays of the sun, straight and waving by turns */
function crown(b: Brush, { x, y, won }: SeenStar, time: number): void {
  const { ctx } = b, long = 2 * soft(won);
  b.faint(Math.min(1, won * 2), () => {
    b.ring(x, y, 3, GOLD, 0.2);
    ctx.fillStyle = GOLD; ctx.strokeStyle = GOLD; ctx.lineWidth = 0.18; ctx.lineCap = 'round';
    for (let i = 0; i < 24; i++) {
      const a = (i * TURN) / 24 + time * 0.1, at = (part: number, off: number): [number, number] => { const r = 3.35 + long * part; return [x + Math.cos(a + off) * r, y + Math.sin(a + off) * r]; };
      ctx.beginPath();
      if (i % 2) { ctx.moveTo(...at(0, 0)); ctx.bezierCurveTo(...at(0.35, 0.07), ...at(0.5, -0.07), ...at(0.8, 0)); ctx.stroke(); } else { ctx.moveTo(...at(0, -0.06)); ctx.lineTo(...at(1, 0)); ctx.lineTo(...at(0, 0.06)); ctx.fill(); }
    }
  });
}

/** A planet that somebody has bounced off: pressed in there, and what is opposite stays where it is */
function pressed(b: Brush, { x, y, size, dents }: SeenPlanet, paint: () => void): void {
  const { ctx } = b;
  ctx.save();
  for (const { angle, deep } of dents) { ctx.translate(x, y); ctx.rotate(angle); ctx.translate(-deep / 2, 0); ctx.scale(1 - deep / size / 2, 1 + deep / size / 3); ctx.rotate(-angle); ctx.translate(-x, -y); }
  paint();
  ctx.restore();
}
/** The ring to fly through: a small compass. It draws itself, is gold when it can be used, and goes with its wave. */
function compass(b: Brush, { x, y, drawn, used, opacity }: SeenRing, time: number): void {
  const color = drawn < 1 ? INK.asleep : GOLD, from = -TURN / 4, to = from + TURN * drawn;
  b.faint(opacity * (1 - used), () => {
    b.ring(x, y, 4, color, 0.3, from, to);
    b.ring(x, y, 3.2, color, 0.15, from, to);
    // Its needle swings half round when somebody flies through
    b.star(x, y, time * 0.2 + (TURN / 2) * soft(used), 4, 0.5 * drawn, 2.7 * drawn, color, 0.05);
    b.ticks(x, y, 5, 8, (i) => (((i + 2) % 8) / 8 < drawn ? 0.9 : 0), color, 0.25);
  });
}
/** The frame of the sheet: the line that one bounces off, its degrees around it, and a second line */
export function wall(b: Brush, edge: Wall): void {
  const { ctx } = b;
  b.faint(0.75, () => {
    edge.stroke(ctx, PRINT, 0.2);
    edge.stroke(ctx, PRINT, 0.1, 0.7);
    ctx.lineWidth = 0.3; ctx.beginPath();
    for (let side = 0; side < 4; side++) {
      const length = edge.lengthOf(side), count = Math.round(length / 10) * 2, one = length / count;
      for (let i = side === 0 || side === 3 ? 0 : 1; i < count; i += 2) edge.along(side, i * one, (i + 1) * one, 0.4).forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    }
    ctx.stroke();
  });
}

/** Under everything else */
export function fields(b: Brush, { planets }: Picture): void { for (const p of planets) b.disc(p.x, p.y, p.field, FIELD); }
/** In pixels of the page: the sign of the menu, and before a round the places of those who tap. Everything that moves goes over them. */
export function margin(b: Brush, { menu, taps, size }: Margin): void {
  b.faint(0.55, () => {
    if (menu) for (const line of [-1, 0, 1]) b.line([[menu.x - size / 2, menu.y + line * size * 0.32], [menu.x + size / 2, menu.y + line * size * 0.32]], INK.ink, size * 0.1);
    for (const { x, y, place } of taps) { b.ring(x, y, size * 1.15, b.color(place), size * 0.09); b.disc(x, y, size * 0.5, b.color(place)); }
  });
}

/** Everything in the sky. spheres: how they look. */
export function sky(b: Brush, picture: Picture, { width }: Frame, spheres: SphereLook): void {
  for (const p of picture.planets) {
    b.side(p.x, p.y, p.eight, () => {
      b.faint(0.6, () => {
        b.ring(p.x, p.y, p.field, PRINT, 0.2);
        b.ring(p.x, p.y, p.field - 1, PRINT, 0.1);
        b.ticks(p.x, p.y, p.field, p.field > 18 ? 180 : 72, (i) => (i % (p.field > 18 ? 15 : 6) ? 1 : 1.9), PRINT, 0.13);
      });
      if (p.near.length) p.near.forEach((place, i) => b.ring(p.x, p.y, p.field + 0.35 - i * 0.75, b.color(place), 0.6));
    });
    if (p.kind === 'neutron') lighthouse(b, p, picture.time);
    if (p.hole) pressed(b, p, () => hole(b, p, picture.time));
  }
  picture.planets.forEach((p, i) => { if (!p.hole) pressed(b, p, () => engraved(b, p, i)); });
  for (const m of picture.mouths) end(b, m, () => mouth(b, m, picture.time));
  for (const r of picture.rings) compass(b, r, picture.time);
  for (const w of picture.waves) b.faint(w.opacity, () => { const color = w.owner === NOBODY ? PRINT : b.color(w.owner); b.ring(w.x, w.y, w.radius, color, 0.6); b.ring(w.x, w.y, w.radius - 1.2, color, 0.2); b.ticks(w.x, w.y, w.radius, w.radius < 14 ? 36 : 72, () => 1.2, color, 0.2); });
  for (const star of picture.stars) gone(b, star);
  for (const star of picture.leaving) { wake(b, star); figure(b, star); }
  for (const star of picture.stars) wake(b, star);
  for (const s of picture.spheres) sphere(b, spheres, s, picture.time);
  for (const star of picture.stars) {
    if (!star.grown) continue;
    if (star.won) crown(b, star, picture.time);
    figure(b, star);
  }
  if (picture.ready) for (const star of picture.stars) b.label(star, width, INK.ink, PAPER, picture.voyage && picture.planets[0]);
}

/** The rays of the sun over the whole window, straight and waving by turns, in real gold */
export function rays(b: Brush, { x, y, r, far, height, later, seconds }: Festive): void {
  const { ctx } = b, at = (a: number, way: number): [number, number] => [x + Math.cos(a) * way, y + Math.sin(a) * way];
  b.faint(0.85 - 0.3 * later, () => {
    ctx.fillStyle = GOLD; ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i * TURN) / 16 + seconds * 0.05; ctx.moveTo(x, y); ctx.lineTo(...at(a - 0.04, far)); ctx.lineTo(...at(a + 0.04, far)); ctx.closePath(); }
    ctx.fill();
  });
  b.faint(0.7 - 0.25 * later, () => {
    ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(1.5, height * 0.003); ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = ((i + 0.5) * TURN) / 16 + seconds * 0.05; ctx.moveTo(...at(a, r)); ctx.bezierCurveTo(...at(a + 0.16, far * 0.3), ...at(a - 0.16, far * 0.45), ...at(a, far * 0.75)); }
    ctx.stroke();
  });
}
/** A sun of its own */
export function medal(b: Brush, { x, y, r, open, seconds }: Festive): void {
  const big = r * open;
  b.disc(x, y, big * 1.62, FIELD);
  b.ring(x, y, big * 1.62, GOLD, Math.max(1.5, r * 0.04)); b.ring(x, y, big * 1.5, GOLD, Math.max(1, r * 0.015));
  b.ticks(x, y, big * 1.62, 72, (i) => big * (i % 6 ? 0.12 : 0.22), GOLD, Math.max(1, r * 0.015), seconds * 0.05);
}
