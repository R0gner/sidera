/** A machine of brass and enamel, seen from straight above and as flat as an inlay */
import { NOBODY, SPHERE } from '../../sim/index.ts';
import type { SeenPlanet } from '../scene.ts';
import { emblemOf, TURN, type Brush, type Look } from './kit.ts';

const BOARD = '#17352f', INLAY = '#1d423a', GROOVE = '#2c574c', BRASS = '#c9a055', BRIGHT = '#ecd08c', WORN = '#87713f', IVORY = '#f2e8d0', DEEP = '#0f2420';

/** A wheel with teeth, whose tips are exactly as far out as size */
function wheel(b: Brush, x: number, y: number, size: number, teeth: number, deep: number, turn: number, color: string): void {
  const { ctx } = b, step = TURN / teeth;
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < teeth; i++) { const a = turn + i * step; for (const [part, r] of [[-0.3, size - deep], [-0.17, size], [0.17, size], [0.3, size - deep]] as const) ctx.lineTo(x + Math.cos(a + part * step) * r, y + Math.sin(a + part * step) * r); }
  ctx.closePath(); ctx.fill();
}
function planet(b: Brush, p: SeenPlanet, i: number, time: number, teeth = Math.round(p.size * 5 + 8)): void {
  const { ctx } = b, { x, y, size } = p, turn = time * 0.06 * (i % 2 ? -1 : 1) + i * 1.3, deep = size * (size > 5 ? 0.09 : 0.14);
  wheel(b, x, y, size, teeth, deep, turn, BRASS);
  const face = size - deep - Math.max(0.35, size * 0.07);
  b.disc(x, y, face, IVORY);
  // The faces: enamel in two colours, no two next to each other alike
  const enamel = ['#a8432f', '#2e6a72', '#b9822c', '#54508a', '#4d7448'][i % 5]!;
  if (size > 5) {
    b.ring(x, y, face * 0.9, enamel, face * 0.05);
    ctx.fillStyle = enamel;
    for (let n = 0; n < 12; n++) { const a = turn + (n * TURN) / 12; ctx.beginPath(); ctx.arc(x, y, face * 0.8, a - 0.13, a + 0.13); ctx.lineTo(x, y); ctx.fill(); }
    b.disc(x, y, face * 0.46, BRASS); b.disc(x, y, face * 0.38, enamel); b.disc(x, y, face * 0.1, BRIGHT);
  } else {
    ctx.fillStyle = enamel; ctx.beginPath(); ctx.arc(x, y, face, turn - 0.4, turn - 0.4 + Math.PI); ctx.fill();
    b.disc(x, y, face * 0.26, BRASS); b.disc(x, y, face * 0.1, DEEP);
  }
}

export const orrery: Look = {
  id: 'orrery',
  ink: { night: BOARD, sky: BOARD, field: INLAY, edge: BRASS, planet: IVORY, shade: BRASS, hole: '#081411', ink: '#f4ecd8', dark: DEEP, panel: BOARD, quiet: '#b5c6b9', line: '#6d7448', lit: BRIGHT },
  colors: ['#e4573d', '#5fb9dc', '#f7cf45', '#f4eee0', '#f0913a', '#a98ae0', '#f4a3bd', '#a9d65c'],
  on: Array.from({ length: 8 }, () => DEEP),
  signs: [
    { fill: 'M12 2L23 21.500H1z' }, { fill: 'M3 3h18v18H3z' }, { fill: 'M8.300 1.500h7.400v6.800h6.800v7.400h-6.800v6.800H8.300v-6.800H1.500V8.300h6.800z' },
    { fill: 'M12 1a11 11 0 1 0 0 22a11 11 0 1 0 0-22zM12 7.300a4.700 4.700 0 1 1 0 9.400a4.700 4.700 0 1 1 0-9.400z' }, { fill: 'M17 1.500A10.900 10.900 0 1 0 17 22.500A12 12 0 0 1 17 1.500z' },
    { fill: 'M2.500 2h19L14.800 12L21.500 22h-19L9.200 12z' }, { fill: 'M2 3h20v7H2zM2 14h20v7H2z' }, { fill: 'M12 22.500L2 12.400A6.200 6.200 0 1 1 12 5.500A6.200 6.200 0 1 1 22 12.400z' },
  ],
  font: 'Jost, sans-serif',

  ground(b, width, height, sky) {
    const { ctx } = b;
    ctx.fillStyle = BOARD; ctx.fillRect(0, 0, width, height);
    if (!sky) {
      // The first page: the works in one row, every wheel reaches into the next. Their teeth are equally wide.
      const at = emblemOf(width, height);
      if (!at) return;
      const { x, y, r } = at, tooth = r / 53, deep = tooth * 5;
      const side = (sign: 1 | -1): void => {
        let px = x, size = r, turn = 0;
        for (const next of [0.6, 1.15, 0.45, 1.3, 0.7, 1]) {
          const n = Math.round(53 * next), own = tooth * n, apart = size + own - deep * 0.9;
          px += sign * apart;
          turn = turn + TURN / n / 2;
          wheel(b, px, y, own, n, deep, turn, INLAY); b.disc(px, y, own * 0.72, BOARD); b.ring(px, y, own * 0.42, INLAY, own * 0.06);
          for (let i = 0; i < 5; i++) { const a = (i * TURN) / 5 + next * 3; b.line([[px + Math.cos(a) * own * 0.1, y + Math.sin(a) * own * 0.1], [px + Math.cos(a) * own * 0.76, y + Math.sin(a) * own * 0.76]], INLAY, own * 0.07); }
          b.disc(px, y, own * 0.14, INLAY);
          size = own;
        }
      };
      side(1); side(-1);
      planet(b, { x, y, size: r, field: 0, hole: false, near: [] }, 0, 0, 53);
      return;
    }
    ctx.save(); ctx.translate(sky.left, sky.top); ctx.scale(sky.scale, sky.scale);
    ctx.beginPath(); ctx.rect(0, 0, 160, 90); ctx.clip();
    // Let into the board: a dial with its minutes
    b.ring(80, 45, 43, GROOVE, 0.3); b.ring(80, 45, 41, GROOVE, 0.15);
    b.ticks(80, 45, 43, 120, (i) => (i % 10 ? 2 : 3.6), GROOVE, 0.18);
    b.ring(80, 45, 76, GROOVE, 0.25); b.ring(80, 45, 74, GROOVE, 0.15); b.ticks(80, 45, 76, 240, (i) => (i % 10 ? 2 : 3.6), GROOVE, 0.18);
    ctx.restore();
  },

  sky(b, picture) {
    const { ctx } = b, { planets, time } = picture;
    for (const p of planets) b.disc(p.x, p.y, p.field, INLAY);
    // Arms from the axle in the middle to every wheel
    const middle = planets.find((p) => Math.hypot(p.x - 80, p.y - 45) < 1);
    for (const p of planets) if (p !== middle) { b.line([[80, 45], [p.x, p.y]], GROOVE, 1.5); b.line([[80, 45], [p.x, p.y]], INLAY, 1); }
    if (!middle) { b.disc(80, 45, 2, GROOVE); }
    for (const p of planets) {
      // A rail: two thin ones with rivets between them, and enamel in the colour of whoever runs on it
      if (p.near.length) { const width = 1.1 / p.near.length; p.near.forEach((place, i) => b.ring(p.x, p.y, p.field - 0.75 - (i + 0.5) * width + 0.55, b.color(place), width)); }
      b.ring(p.x, p.y, p.field, BRASS, 0.28); b.ring(p.x, p.y, p.field - 1.4, WORN, 0.2);
      const count = Math.round(p.field) * 2;
      if (!p.near.length) for (let i = 0; i < count; i++) { const a = (i * TURN) / count; b.disc(p.x + Math.cos(a) * (p.field - 0.7), p.y + Math.sin(a) * (p.field - 0.7), 0.22, WORN); }
      if (p.hole) { for (let i = 0; i < 4; i++) b.faint(0.6, () => b.ring(p.x, p.y, p.size + (1 - ((time * 0.15 + i / 4) % 1)) * (p.field - p.size), DEEP, 0.4)); b.disc(p.x, p.y, p.size, '#081411'); b.ring(p.x, p.y, p.size, BRASS, 0.4); }
    }
    planets.forEach((p, i) => { if (!p.hole) planet(b, p, i, time); });
    for (const r of picture.rings) {
      const open = r.open === 1;
      wheel(b, r.x, r.y, 4.5, 16, 0.7, time * 0.15, open ? BRASS : WORN); b.disc(r.x, r.y, 3.1, BOARD);
      if (!open) b.ring(r.x, r.y, 3.4, BRIGHT, 0.5, -TURN / 4, -TURN / 4 + TURN * r.open);
      b.disc(r.x, r.y, open ? 1 : 0.6, open ? BRIGHT : WORN);
    }
    for (const w of picture.waves) b.faint(w.opacity, () => b.ring(w.x, w.y, w.radius, w.owner === NOBODY ? BRIGHT : b.color(w.owner), 0.9));
    for (const star of picture.stars) { b.trail(star, 3, 0, 0.42, b.color(star.place)); b.ahead(star, picture, 5, 0.5, [], b.color(star.place)); }
    for (const s of picture.spheres) {
      const r = SPHERE.size + 0.15;
      if (s.coming < 1) { b.faint(0.7 * s.coming, () => b.ring(s.x, s.y, r * (3.5 - 2.5 * s.coming), BRIGHT, 0.3)); continue; }
      // Clear glass, or glass in a colour
      if (s.owner === NOBODY) { b.disc(s.x, s.y, r, '#38655a'); b.ring(s.x, s.y, r - 0.15, IVORY, 0.32); continue; }
      const color = b.color(s.owner);
      b.disc(s.x, s.y, r + 0.25, DEEP); b.disc(s.x, s.y, r, s.fill === 1 ? color : BOARD);
      if (s.fill < 1) { b.disc(s.x, s.y, r * s.fill, color); b.ring(s.x, s.y, r - 0.15, color, 0.35); }
      b.sign(s.owner, s.x, s.y, 2.05, s.fill > 0.7 ? DEEP : s.fill > 0 ? IVORY : color);
    }
    for (const star of picture.stars) {
      if (!star.grown) continue;
      const size = 0.6 + 0.4 * star.grown, { x, y } = star;
      b.faint(star.grown, () => {
        // Enamel in a rim of brass
        b.star(x, y, star.turn, 5, 2.45 * size, 3.9 * size, star.dash ? IVORY : BRIGHT, 1, DEEP, 0.35);
        b.star(x, y, star.turn, 5, 2.15 * size, 3.35 * size, b.color(star.place), 0.6);
        b.sign(star.place, x, y, 2.9 * size);
        b.rest(star, 5.2, IVORY, 0.4);
      });
    }
    if (picture.ready) for (const star of picture.stars) b.label(star, IVORY, BOARD);
    ctx.strokeStyle = BRASS; ctx.lineWidth = 0.35; ctx.strokeRect(0.2, 0.2, 159.6, 89.6);
    for (const x of [2.2, 157.8]) for (const y of [2.2, 87.8]) { b.disc(x, y, 0.75, BRASS); b.line([[x - 0.45, y - 0.45], [x + 0.45, y + 0.45]], BOARD, 0.2); }
  },
};
