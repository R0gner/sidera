/** A garden of raked sand, seen from straight above: planets are stones, and their fields are what the rake has drawn around them */
import { NOBODY, SPHERE } from '../../sim/index.ts';
import type { SeenPlanet } from '../scene.ts';
import { emblemOf, row, TURN, type Brush, type Look } from './kit.ts';

const SAND = '#dccfb2', LIGHT = '#e6dbc2', RAKED = '#c8b994', DRAWN = '#b3a27a', STONE = '#5b605e', VEIN = '#737977', MOSS = '#7c8b52', INK = '#2b2a28', PEBBLE = '#fbf7ec';

/** Almost round, always the same for the same stone, never larger than size */
function stone(b: Brush, x: number, y: number, size: number, seed: number): void {
  const { ctx } = b, next = row(seed * 77 + 5), a = next() * TURN, c = next() * TURN, r = (at: number): number => size * (0.975 + 0.016 * Math.sin(at * 2 + a) + 0.009 * Math.sin(at * 3 + c));
  const outline = (): void => { ctx.beginPath(); for (let i = 0; i < 72; i++) { const at = (i * TURN) / 72; ctx.lineTo(x + Math.cos(at) * r(at), y + Math.sin(at) * r(at)); } ctx.closePath(); };
  ctx.fillStyle = STONE; outline(); ctx.fill();
  ctx.save(); outline(); ctx.clip();
  // Two veins and a little moss, both as flat as paper
  const turn = next() * TURN, along = (off: number, bend: number): [number, number][] => Array.from({ length: 15 }, (_, i) => { const t = (i / 7 - 1) * size, o = off * size + Math.sin(i * 0.45 + bend) * size * 0.1; return [x + Math.cos(turn) * t - Math.sin(turn) * o, y + Math.sin(turn) * t + Math.cos(turn) * o]; });
  b.line(along(0.12, 1), VEIN, size * 0.045); b.line(along(0.3, 2), VEIN, size * 0.025);
  // Moss grows in from the edge, lower at its ends
  for (const [off, out, part] of [[-0.85, 1.02, 0.2], [-0.55, 1, 0.33], [-0.1, 1.06, 0.5], [0.38, 1, 0.36], [0.72, 1.02, 0.2]] as const) b.disc(x + Math.cos(turn - 1.5 + off) * size * out, y + Math.sin(turn - 1.5 + off) * size * out, part * size, MOSS);
  b.disc(x + Math.cos(turn - 0.55) * size * 0.68, y + Math.sin(turn - 0.55) * size * 0.68, size * 0.07, MOSS);
  ctx.restore();
}
function raked(b: Brush, p: SeenPlanet): void {
  const step = 1.55;
  b.disc(p.x, p.y, p.field, LIGHT);
  for (let r = p.field - step; r > p.size + 0.7; r -= step) b.ring(p.x, p.y, r, RAKED, 0.28);
  b.ring(p.x, p.y, p.field, DRAWN, 0.5);
}

export const garden: Look = {
  id: 'garden',
  ink: { night: SAND, sky: LIGHT, field: LIGHT, edge: DRAWN, planet: STONE, shade: MOSS, hole: '#22302f', ink: INK, dark: PEBBLE, panel: LIGHT, quiet: '#6b6350', line: '#b3a27a', lit: '#b93a28' },
  colors: ['#c63d2b', '#2b6ea8', '#f2b922', '#3d8350', '#e9823a', '#6d4a9e', '#e07f9b', '#262b33'],
  on: [PEBBLE, PEBBLE, INK, PEBBLE, INK, PEBBLE, INK, PEBBLE],
  // After old family crests: blossom, two bars, diamond, three stars, moon, gate, leaf, mountain
  signs: [
    { fill: 'M12 1.200a4.600 4.600 0 0 1 4.500 5.500a4.600 4.600 0 0 1 3.600 8.400a4.600 4.600 0 0 1-7.100 5.500a4.600 4.600 0 0 1-2 0a4.600 4.600 0 0 1-7.100-5.500a4.600 4.600 0 0 1 3.600-8.400a4.600 4.600 0 0 1 4.500-5.500zM12 9.700a2.800 2.800 0 1 0 0 5.600a2.800 2.800 0 1 0 0-5.600z' },
    { fill: 'M2 3.500h20v6.700H2zM2 13.800h20v6.700H2z' },
    { fill: 'M12 1L22 12L12 23L2 12zM12 8L8.300 12L12 16L15.700 12z' },
    { fill: 'M12 1.500a5 5 0 1 0 0 10a5 5 0 1 0 0-10zM6.300 12a5 5 0 1 0 0 10a5 5 0 1 0 0-10zM17.700 12a5 5 0 1 0 0 10a5 5 0 1 0 0-10z' },
    { fill: 'M17 1.500A10.900 10.900 0 1 0 17 22.500A12 12 0 0 1 17 1.500z' },
    { fill: 'M1 2.500Q12 5.500 23 2.500V7Q21 7.700 19.500 7.900V22.500H15.700V14H8.300V22.500H4.500V7.900Q3 7.700 1 7zM8.300 8.300V10.800H15.700V8.300z' },
    { fill: 'M12 1C20 6.500 21 14 13.500 19V23H10.500V19C3 14 4 6.500 12 1z' },
    { fill: 'M12 3L23.500 21.500H.5z' },
  ],
  font: '"Zen Maru Gothic", sans-serif',

  ground(b, width, height, sky) {
    const { ctx } = b, unit = sky ? sky.scale : Math.min(width / 160, height / 75);
    ctx.fillStyle = SAND; ctx.fillRect(0, 0, width, height);
    if (!sky) {
      // The first page: one stone, and everything that is raked goes around it
      const at = emblemOf(width, height), x = width / 2, y = at?.y ?? height * 1.02, r = at?.r ?? height * 0.2, step = r * 0.19, most = Math.hypot(width, height);
      if (at) b.disc(x, y, r * 1.57, LIGHT);
      for (let to = r + step; to < most; to += step) b.faint(Math.max(0.24, 1.25 - to / (r * 2.6)), () => b.ring(x, y, to, RAKED, r * 0.032));
      if (at) stone(b, x, y, r, 1);
      return;
    }
    // The rake goes from side to side, in long and hardly bent lines
    ctx.save(); ctx.translate(sky.left, sky.top); ctx.scale(unit, unit);
    ctx.beginPath(); ctx.rect(0, 0, 160, 90); ctx.clip();
    b.faint(0.6, () => { for (let y = -4; y < 96; y += 1.55) b.line(Array.from({ length: 41 }, (_, i) => [i * 4, y + Math.sin(i * 0.21) * 1.5] as const), RAKED, 0.25); });
    ctx.restore();
  },

  sky(b, picture) {
    const { ctx } = b;
    for (const p of picture.planets) raked(b, p);
    picture.planets.forEach((p, i) => {
      p.near.forEach((place, n) => b.ring(p.x, p.y, p.field - n * 0.95, b.color(place), 0.75));
      if (p.hole) { b.disc(p.x, p.y, p.size, '#22302f'); for (let n = 0; n < 3; n++) { const part = (picture.time * 0.15 + n / 3) % 1; b.faint(0.5 * (1 - part), () => b.ring(p.x, p.y, p.size * (1 - part), '#5d7d78', 0.25)); } } else stone(b, p.x, p.y, p.size, i + 1);
    });
    // A ring is a wreath of moss around still water
    for (const r of picture.rings) {
      const open = r.open === 1;
      b.disc(r.x, r.y, 4.5, open ? MOSS : '#bfb78c'); b.disc(r.x, r.y, 3.2, open ? '#a9c4bd' : SAND);
      if (open) b.ring(r.x, r.y, 1.7, '#dbe8e2', 0.25); else b.ring(r.x, r.y, 3.85, MOSS, 1.3, -TURN / 4, -TURN / 4 + TURN * r.open);
    }
    for (const w of picture.waves) for (const back of [0, 1.7, 3.4]) if (w.radius > back) b.faint(w.opacity * (1 - back * 0.2), () => b.ring(w.x, w.y, w.radius - back, w.owner === NOBODY ? '#7f9f97' : b.color(w.owner), 0.5));
    // A star draws three lines into the sand as it goes
    for (const star of picture.stars) { for (const across of [-1.5, 0, 1.5]) b.trail(star, 0.75, across, 0.8, b.color(star.place)); b.ahead(star, picture, 5, 0.5, [0.01, 1.5], b.color(star.place)); }
    for (const s of picture.spheres) {
      const r = SPHERE.size + 0.2;
      if (s.coming < 1) { b.faint(s.coming, () => b.ring(s.x, s.y, r * (3.5 - 2.5 * s.coming), PEBBLE, 0.4)); continue; }
      if (s.owner === NOBODY) { b.disc(s.x, s.y, r, DRAWN); b.disc(s.x, s.y, r - 0.25, PEBBLE); continue; }
      const color = b.color(s.owner);
      b.disc(s.x, s.y, r + 0.3, LIGHT); b.disc(s.x, s.y, r, s.fill === 1 ? color : LIGHT);
      if (s.fill < 1) { b.disc(s.x, s.y, r * s.fill, color); b.ring(s.x, s.y, r - 0.2, color, 0.4); }
      b.sign(s.owner, s.x, s.y, 2.35, s.fill > 0.7 ? b.look.on[s.owner]! : s.fill > 0 ? INK : color);
    }
    for (const star of picture.stars) {
      if (!star.grown) continue;
      const size = 0.6 + 0.4 * star.grown, { x, y } = star;
      b.faint(star.grown, () => {
        b.star(x, y, star.turn, 5, 2.5 * size, 3.7 * size, b.color(star.place), 1.5, star.dash ? INK : PEBBLE, 0.5);
        b.sign(star.place, x, y, 3.2 * size);
        b.rest(star, 5.5, INK, 0.4);
      });
    }
    if (picture.ready) for (const star of picture.stars) b.label(star, INK, LIGHT);
    ctx.strokeStyle = DRAWN; ctx.lineWidth = 0.4; ctx.strokeRect(0.2, 0.2, 159.6, 89.6);
  },
};
