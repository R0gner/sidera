/** A chart of the sky from the 17th century: white and gold, printed on deep blue paper and coloured by hand */
import { NOBODY, RATE, RING, SPHERE } from '../sim/index.ts';
import { emblemOf, row, TURN, type Brush } from './brush.ts';
import type { Frame, Margin } from './draw.ts';
import { figure, wake } from './figure.ts';
import { INK, SIZES, TIMES } from './look.ts';
import { soft, type Picture, type SeenEdge, type SeenPlanet, type SeenRing, type SeenSphere, type SeenStar } from './scene.ts';

const OUTLINE = SIZES.outline;
const { night: PAPER, field: FIELD, print: PRINT, gold: GOLD, dark: DEEP } = INK;

function chart(b: Brush, x: number, y: number, unit: number, far: number): void {
  const { ctx } = b;
  // Circles and hours of a pole above the picture
  for (let r = 1; r < 9; r++) b.ring(x, y, unit * r, PRINT, unit / 190);
  ctx.beginPath();
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TURN; ctx.moveTo(x + Math.cos(a) * unit * 0.5, y + Math.sin(a) * unit * 0.5); ctx.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); }
  ctx.stroke();
}
function engraved(b: Brush, p: SeenPlanet, i: number): void {
  const { ctx } = b, { x, y, size } = p, thin = Math.max(0.1, size * 0.028), kind = size > 3.5 ? 0 : 1 + (i % 4);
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
  b.faint(0.04, () => chart(b, sky.width / 2, -62, 24, 280));
  // Small fixed stars, a few of them joined into open figures. All of it is paper: so faint that nobody takes it for something to fly to.
  const next = row(11);
  b.faint(0.13, () => {
    for (let i = 0; i < 46; i++) { const r = 0.16 + 0.2 * next() ** 2; b.disc(3 + next() * (sky.width - 6), 3 + next() * (sky.height - 6), r, PRINT); }
    for (const figure of [[[57, 8], [63, 13.5], [70, 12], [75, 17], [70, 22]], [[96, 76], [103, 80], [109, 76.500], [117, 82]], [[7, 41], [12, 46], [10, 52], [16, 55]], [[146, 39], [151, 44], [145, 49], [152, 53]]] as [number, number][][]) { for (const spot of figure) { spot[0] *= wide; spot[1] *= high; } b.line(figure, PRINT, 0.13); for (const [x, y] of figure) b.disc(x, y, 0.36, PRINT); }
  });
  ctx.restore();
}

/** Everything here leads inwards: circles that get smaller, and lines that bend into the middle */
function hole(b: Brush, { x, y, size, field }: SeenPlanet, time: number): void {
  for (let i = 0; i < 5; i++) { const way = (time * 0.12 + i / 5) % 1; b.faint(0.45 * Math.min(1, way * 4), () => b.ring(x, y, size + (1 - way) * (field - 1 - size), PRINT, 0.15)); }
  b.faint(0.3, () => {
    for (let arm = 0; arm < 12; arm++) b.line(Array.from({ length: 15 }, (_, i) => { const r = size + (field - 1 - size) * (1 - i / 14), a = (arm * TURN) / 12 + time * 0.08 + 1.5 * (i / 14) ** 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const; }), PRINT, 0.13);
  });
  b.disc(x, y, size + 0.5, INK.hole);
  b.ticks(x, y, size + 0.5, 30, () => 0.4, GOLD, 0.12, time * 0.08);
  b.ring(x, y, size + 0.5, GOLD, 0.25); b.ring(x, y, size - 0.1, GOLD, 0.12);
}
/** Whoever is out fades, and six sparks leave them slowly. A small fixed star of the chart stays where it was, until the next round. */
function gone(b: Brush, star: SeenStar): void {
  if (star.in || star.sunk) return;
  const { x, y, place } = star, away = 1 - star.grown, color = b.color(place);
  b.faint(0.4 * soft(away), () => { b.star(x, y, -TURN / 4, 6, 0.22, 1, color, 0.05); b.sign(place, x, y + 2.1, 1.5, color); });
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
  for (const { angle, deep } of dents) { ctx.translate(x, y); ctx.rotate(angle); ctx.translate((-deep * size) / 2, 0); ctx.scale(1 - deep / 2, 1 + deep / 3); ctx.rotate(-angle); ctx.translate(-x, -y); }
  paint();
  ctx.restore();
}
/** The ring to fly through is what everybody wants: a small compass of gold on a dark disc. It draws itself, breathes, calls every two seconds, and goes with its wave. */
function compass(b: Brush, { x, y, drawn, used, opacity, age }: SeenRing, time: number): void {
  const whole = drawn >= 1, color = whole ? GOLD : INK.asleep, from = -TURN / 4, to = from + TURN * drawn, size = 1 + 0.035 * Math.sin((age * TURN) / 2), there = opacity * (1 - used);
  b.faint(there, () => {
    b.disc(x, y, 5.5 * size * soft(Math.min(1, drawn * 3)), INK.hole);
    b.ring(x, y, 4.5 * size, color, 0.75, from, to);
    b.ring(x, y, 3.5 * size, color, 0.16, from, to);
    // Its needle swings half round when somebody flies through
    b.star(x, y, time * 0.2 + (TURN / 2) * soft(used), 4, 0.6 * drawn, 3 * drawn, color, 0.05);
  });
  // Once, when it turns up: a circle that closes around it
  if (age < RING.draw / RATE) { const way = (age * RATE) / RING.draw; b.faint(there * 0.75 * Math.min(1, way * 4), () => b.ring(x, y, 5 + 13 * (1 - soft(way)), GOLD, 0.35)); return; }
  if (used) return;
  const call = ((age - RING.draw / RATE) % TIMES.pulse) / TIMES.pulse;
  b.faint(there * 0.7 * Math.min(1, call * 8) * (1 - call), () => b.ring(x, y, 5 + 5 * soft(call), GOLD, 0.4));
}
/** Nobody's: a light ball with a strong edge, but never the full colour of one that is dangerous */
function loose(b: Brush, { x, y }: SeenSphere, r: number): void { b.disc(x, y, r, PRINT); b.disc(x, y, r - 0.42, INK.loose); }
/** A sphere is about to come in from the edge: where, and which way */
function announced(b: Brush, s: SeenSphere, r: number): void {
  const { x, y, dx, dy, coming } = s, there = Math.min(1, coming * 4);
  b.faint(there, () => {
    const wide = r * (3 - 2 * coming);
    b.ring(x, y, wide, DEEP, 1.1); b.ring(x, y, wide, PRINT, 0.45);
    b.disc(x, y, r * coming + OUTLINE, DEEP); loose(b, s, r * coming);
  });
  b.faint(there * Math.min(1, (1 - coming) * 5), () => {
    b.ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const at = 4.6 + i * 1.7 + 1.5 * coming, tip: [number, number] = [x + dx * at, y + dy * at], wing = (side: number): [number, number] => [tip[0] - dx * 0.95 - dy * side, tip[1] - dy * 0.95 + dx * side], points = [wing(1.15), tip, wing(-1.15)];
      b.line(points, DEEP, 1.2); b.line(points, PRINT, 0.5);
    }
    b.ctx.lineCap = 'butt';
  });
}
/** The edge of the window is not drawn, so it says itself that somebody has hit it: a light line gives way there, and runs out along it */
function answer(b: Brush, { x, y, nx, ny, far }: SeenEdge): void {
  const { ctx } = b, half = 4 + 6 * soft(far), deep = 1.9 * (1 - far) ** 2, side = (thick: number): [number, number][] => Array.from({ length: 25 }, (_, i) => { const s = i / 12 - 1, off = (deep + thick) * (1 - s * s) ** 2; return [x + nx * off - ny * s * half, y + ny * off + nx * s * half]; });
  b.faint(0.85 * Math.min(1, far * 12) * (1 - far), () => { ctx.fillStyle = PRINT; ctx.beginPath(); for (const [px, py] of [...side(0.75), ...side(0).reverse()]) ctx.lineTo(px, py); ctx.fill(); });
}

/** Under everything else */
export function fields(b: Brush, { planets }: Picture): void { for (const p of planets) b.disc(p.x, p.y, p.field, FIELD); }
/** In pixels of the page: the sign of the menu, and before a round the places of those who tap. Everything that moves goes over them. */
export function margin(b: Brush, { menu, taps, size }: Margin): void {
  b.faint(0.55, () => {
    if (menu) for (const line of [-1, 0, 1]) b.line([[menu.x - size / 2, menu.y + line * size * 0.32], [menu.x + size / 2, menu.y + line * size * 0.32]], INK.ink, size * 0.1);
    for (const { x, y, place } of taps) { b.ring(x, y, size * 1.15, b.color(place), size * 0.09); b.sign(place, x, y, size * 1.25, b.color(place)); }
  });
}

/** Everything in the sky */
export function sky(b: Brush, picture: Picture, { left, top, width, height }: Frame): void {
  for (const p of picture.planets) {
    b.faint(0.55, () => b.ring(p.x, p.y, p.field, PRINT, 0.22));
    b.faint(0.22, () => b.ticks(p.x, p.y, p.field, p.field > 18 ? 180 : 72, (i) => (i % (p.field > 18 ? 15 : 6) ? 1 : 1.9), PRINT, 0.13));
    if (p.near.length) p.near.forEach((place, i) => b.ring(p.x, p.y, p.field + 0.35 - i * 0.75, b.color(place), 0.6));
    if (p.hole) pressed(b, p, () => hole(b, p, picture.time));
  }
  picture.planets.forEach((p, i) => { if (!p.hole) pressed(b, p, () => { b.disc(p.x, p.y, p.size + OUTLINE, DEEP); engraved(b, p, i); }); });
  for (const r of picture.rings) compass(b, r, picture.time);
  for (const w of picture.waves) b.faint(w.opacity, () => { const color = w.owner === NOBODY ? PRINT : b.color(w.owner); b.ring(w.x, w.y, w.radius, color, 0.6); b.ring(w.x, w.y, w.radius - 1.2, color, 0.2); b.ticks(w.x, w.y, w.radius, w.radius < 14 ? 36 : 72, () => 1.2, color, 0.2); });
  for (const e of picture.edges) answer(b, e);
  for (const star of picture.stars) gone(b, star);
  for (const star of picture.stars) wake(b, star);
  for (const s of picture.spheres) {
    const r = SPHERE.size + SIZES.more;
    if (s.coming < 1) { announced(b, s, r); continue; }
    b.disc(s.x, s.y, r + OUTLINE, DEEP);
    if (s.owner === NOBODY) { loose(b, s, r); continue; }
    const color = b.color(s.owner);
    // Whoever gets it: a circle goes out from it, as from a drop
    if (s.taken < 1) { const wide = r + 2.1 * soft(s.taken); b.faint(0.8 * (1 - s.taken), () => { b.ring(s.x, s.y, wide, color, 0.3); b.ticks(s.x, s.y, wide + 0.9, 8, () => 0.6, color, 0.25, TURN / 16); }); }
    b.disc(s.x, s.y, r, s.fill === 1 ? color : PAPER);
    if (s.fill < 1) { b.disc(s.x, s.y, r * s.fill, color); b.ring(s.x, s.y, r - 0.15, color, 0.35); }
    // Its sign is dark where the colour has come already
    const sign = (ink: string): void => b.sign(s.owner, s.x, s.y, SIZES.sphereSign, ink);
    if (s.fill === 1) { sign(DEEP); continue; }
    sign(color);
    b.inside(s.x, s.y, r * s.fill, () => sign(DEEP));
  }
  for (const star of picture.stars) {
    if (!star.grown) continue;
    if (star.won) crown(b, star, picture.time);
    figure(b, star);
  }
  if (picture.ready) for (const star of picture.stars) b.label(star, width, INK.ink, PAPER);
  // Where the window does not end with the sky a line says where one bounces off
  if (left > 1 || top > 1) b.faint(0.75, () => b.line([[0.1, 0.1], [width - 0.1, 0.1], [width - 0.1, height - 0.1], [0.1, height - 0.1], [0.1, 0]], PRINT, 0.25));
}
