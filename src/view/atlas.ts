/** A chart of the sky from the 17th century: white and gold, printed on deep blue paper and coloured by hand */
import { NOBODY, SPHERE } from '../sim/index.ts';
import { emblemOf, row, TURN, type Brush } from './brush.ts';
import { INK, SIZES } from './look.ts';
import { soft, type Picture, type SeenPlanet, type SeenStar } from './scene.ts';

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
  const { ctx } = b, { x, y, size } = p, thin = Math.max(0.16, size * 0.028), kind = size > 7 ? 0 : 1 + (i % 4);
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
export function ground(b: Brush, width: number, height: number, sky: { left: number; top: number; scale: number } | null): void {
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
    engraved(b, { x, y, size: r, field: 0, hole: false, near: [] }, 0);
    return;
  }
  ctx.save(); ctx.translate(sky.left, sky.top); ctx.scale(sky.scale, sky.scale);
  ctx.beginPath(); ctx.rect(0, 0, 160, 90); ctx.clip();
  b.faint(0.1, () => chart(b, 80, -62, 24, 260));
  // Small fixed stars, a few of them joined into figures
  const next = row(11);
  b.faint(0.34, () => {
    for (let i = 0; i < 46; i++) { const r = 0.16 + 0.2 * next() ** 2; b.disc(3 + next() * 154, 3 + next() * 84, r, PRINT); }
    for (const figure of [[[57, 8], [63, 13.5], [70, 12], [75, 17], [70, 22], [63, 13.500]], [[96, 76], [103, 80], [109, 76.500], [117, 82]], [[7, 41], [12, 46], [10, 52], [16, 55]], [[146, 39], [151, 44], [145, 49], [152, 53]]] as [number, number][][]) { b.line(figure, PRINT, 0.13); for (const [x, y] of figure) b.star(x, y, -Math.PI / 2, 6, 0.28, 0.75, PRINT, 0.05); }
  });
  ctx.restore();
}

/** Everything here leads inwards: circles that get smaller, and lines that bend into the middle */
function hole(b: Brush, { x, y, size, field }: SeenPlanet, time: number): void {
  for (let i = 0; i < 5; i++) { const way = (time * 0.12 + i / 5) % 1; b.faint(0.45 * Math.min(1, way * 4), () => b.ring(x, y, size + (1 - way) * (field - 1 - size), PRINT, 0.15)); }
  b.faint(0.3, () => {
    for (let arm = 0; arm < 12; arm++) b.line(Array.from({ length: 15 }, (_, i) => { const r = size + (field - 1 - size) * (1 - i / 14), a = (arm * TURN) / 12 + time * 0.08 + 1.5 * (i / 14) ** 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const; }), PRINT, 0.13);
  });
  b.disc(x, y, size + 0.9, INK.hole);
  b.ticks(x, y, size + 0.9, 36, () => 0.6, GOLD, 0.16, time * 0.08);
  b.ring(x, y, size + 0.9, GOLD, 0.3); b.ring(x, y, size, GOLD, 0.16);
}
/** Whoever is out fades, and six sparks leave them slowly. A small fixed star of the chart stays where it was, until the next round. */
function gone(b: Brush, star: SeenStar): void {
  if (star.aim || star.sunk) return;
  const { x, y, place } = star, away = 1 - star.grown, color = b.color(place);
  b.faint(0.7 * soft(away), () => { b.star(x, y, -TURN / 4, 6, 0.32, 1.5, color, 0.05); b.sign(place, x, y + 2.9, 1.9, color); });
  if (away < 1) b.faint(0.8 * star.grown, () => { for (let i = 0; i < 6; i++) { const a = (i * TURN) / 6 + TURN / 12, r = 3 + 5.5 * soft(away); b.star(x + Math.cos(a) * r, y + Math.sin(a) * r, a, 4, 0.2, 0.9 * (1 - away * 0.5), color, 0.05); } });
}
/** The last one gets the rays of the sun, straight and waving by turns */
function crown(b: Brush, { x, y, won }: SeenStar, time: number): void {
  const { ctx } = b, long = 3.6 * soft(won);
  b.faint(Math.min(1, won * 2), () => {
    b.ring(x, y, 5.5, GOLD, 0.25);
    ctx.fillStyle = GOLD; ctx.strokeStyle = GOLD; ctx.lineWidth = 0.28; ctx.lineCap = 'round';
    for (let i = 0; i < 24; i++) {
      const a = (i * TURN) / 24 + time * 0.1, at = (part: number, off: number): [number, number] => { const r = 6.1 + long * part; return [x + Math.cos(a + off) * r, y + Math.sin(a + off) * r]; };
      ctx.beginPath();
      if (i % 2) { ctx.moveTo(...at(0, 0)); ctx.bezierCurveTo(...at(0.35, 0.07), ...at(0.5, -0.07), ...at(0.8, 0)); ctx.stroke(); } else { ctx.moveTo(...at(0, -0.06)); ctx.lineTo(...at(1, 0)); ctx.lineTo(...at(0, 0.06)); ctx.fill(); }
    }
  });
}

/** Everything in the sky */
export function sky(b: Brush, picture: Picture): void {
  const { ctx } = b;
  for (const p of picture.planets) b.disc(p.x, p.y, p.field, FIELD);
  for (const p of picture.planets) {
    b.faint(0.6, () => {
      b.ring(p.x, p.y, p.field, PRINT, 0.2);
      b.ring(p.x, p.y, p.field - 1, PRINT, 0.1);
      b.ticks(p.x, p.y, p.field, p.field > 18 ? 180 : 72, (i) => (i % (p.field > 18 ? 15 : 6) ? 1 : 1.9), PRINT, 0.13);
    });
    if (p.near.length) p.near.forEach((place, i) => b.ring(p.x, p.y, p.field + 0.35 - i * 0.75, b.color(place), 0.6));
    if (p.hole) hole(b, p, picture.time);
  }
  picture.planets.forEach((p, i) => { if (!p.hole) engraved(b, p, i); });
  // A ring is a small compass: gold when it is open
  for (const r of picture.rings) {
    // Its needle swings half round when somebody flies through, and the gold goes and comes slowly
    const compass = (color: string): void => {
      b.ring(r.x, r.y, 4, color, 0.3);
      b.ring(r.x, r.y, 3.2, color, 0.15);
      b.star(r.x, r.y, picture.time * 0.2 + (TURN / 2) * soft(r.used), 4, 0.5, 2.7, color, 0.05);
      b.ticks(r.x, r.y, 5, 8, () => 0.9, color, 0.25);
    };
    const gilded = Math.max(1 - r.used, (r.open - 0.94) / 0.06);
    if (gilded < 1) compass(INK.asleep);
    if (gilded > 0) b.faint(gilded, () => compass(GOLD));
    if (r.open < 1) b.ring(r.x, r.y, 4, GOLD, 0.6, -TURN / 4, -TURN / 4 + TURN * r.open);
  }
  for (const w of picture.waves) b.faint(w.opacity, () => { const color = w.owner === NOBODY ? PRINT : b.color(w.owner); b.ring(w.x, w.y, w.radius, color, 0.6); b.ring(w.x, w.y, w.radius - 1.2, color, 0.2); b.ticks(w.x, w.y, w.radius, w.radius < 14 ? 36 : 72, () => 1.2, color, 0.2); });
  for (const star of picture.stars) gone(b, star);
  for (const star of picture.stars) { for (const across of [-1.3, 0, 1.3]) b.trail(star, across ? 0.5 : 0.8, across, 0.75, b.color(star.place)); b.ahead(star, picture, 0.35, [1.5, 1], b.color(star.place)); }
  for (const s of picture.spheres) {
    const r = SPHERE.size + SIZES.more;
    if (s.coming < 1) { b.faint(0.6 * s.coming, () => b.ring(s.x, s.y, r * (3.5 - 2.5 * s.coming), PRINT, 0.25)); continue; }
    if (s.owner === NOBODY) { b.disc(s.x, s.y, r, PAPER); b.ring(s.x, s.y, r - 0.15, PRINT, 0.38); continue; }
    const color = b.color(s.owner);
    // Whoever gets it: a circle goes out from it, as from a drop
    if (s.taken < 1) { const wide = r + 2.6 * soft(s.taken); b.faint(0.8 * (1 - s.taken), () => { b.ring(s.x, s.y, wide, color, 0.3); b.ticks(s.x, s.y, wide + 0.9, 8, () => 0.6, color, 0.25, TURN / 16); }); }
    b.disc(s.x, s.y, r + 0.3, PAPER); b.disc(s.x, s.y, r, s.fill === 1 ? color : PAPER);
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
    const size = (star.sunk ? 0 : 0.6) + (star.sunk ? 1 : 0.4) * star.grown, color = b.color(star.place);
    b.faint(star.grown, () => {
      // Six points, as the fixed stars of the chart have them
      b.star(star.x, star.y, star.turn * 0.6, 6, SIZES.inner * size, SIZES.star * size, color, 0.2, star.dash ? INK.bright : DEEP, star.dash ? 0.3 : 0.45);
      b.disc(star.x, star.y, 2.6 * size, star.dash ? INK.bright : color);
      b.sign(star.place, star.x, star.y, SIZES.sign * size);
      b.rest(star, 5.3, PRINT, 0.35);
    });
  }
  if (picture.ready) for (const star of picture.stars) b.label(star, INK.ink, PAPER);
  // The frame of the sheet with its degrees
  b.ring(0, 0, 0, PRINT, 0);
  ctx.strokeStyle = PRINT; ctx.globalAlpha = 0.75; ctx.lineWidth = 0.2; ctx.strokeRect(0.1, 0.1, 159.8, 89.8); ctx.strokeRect(1, 1, 158, 88);
  ctx.fillStyle = PRINT;
  for (let i = 0; i < 32; i += 2) { ctx.fillRect(i * 5, 0.1, 5, 0.45); ctx.fillRect(i * 5 + 5, 89.45, 5, 0.45); }
  for (let i = 0; i < 18; i += 2) { ctx.fillRect(0.1, i * 5, 0.45, 5); ctx.fillRect(159.45, i * 5 + 5, 0.45, 5); }
  ctx.globalAlpha = 1;
}
