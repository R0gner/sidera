/**
 * How a sphere looks, one of SPHERES for all of them: everybody at this screen chooses it in the design lab. The disc is always the same
 * and exactly what touches, whatever lies around it is thin and faint. White is free, a colour is a player, and while one that was just
 * taken does nothing yet (`fill`) some white is left. Calm: what turns does so slowly, and nothing is remembered here.
 */
import { FOE, NOBODY, SPHERE } from '../sim/index.ts';
import { TURN, type Brush } from './brush.ts';
import { SIZES } from './look.ts';
import { soft, type SeenSphere } from './scene.ts';
import { foe } from './voyage.ts';

const R = SPHERE.size;
/** Light comes from above on the left, so the shade lies here */
const SHADE = TURN / 8;
/** Each begins somewhere else, and every other one turns the other way */
const turned = (s: SeenSphere, time: number, speed: number): number => s.id * 2.399 + time * speed * (s.id % 2 ? 1 : -1);

/** The colour it has, or is on its way to. null: nobody has it. */
const inkOf = (b: Brush, s: SeenSphere): string | null => (s.owner === NOBODY ? null : b.color(s.owner));
/** Coloured only once it is dangerous */
function body(b: Brush, { x, y, fill }: SeenSphere, ink: string | null): void { b.disc(x, y, R + SIZES.line, b.ink.dark); b.disc(x, y, R, ink && fill === 1 ? ink : b.ink.print); }
/** Whoever gets it: a thin circle goes out from it, as from a drop */
function drop(b: Brush, { x, y, taken }: SeenSphere, ink: string): void { if (taken < 1) b.faint(0.7 * (1 - taken), () => b.ring(x, y, R + 2.1 * soft(taken), ink, 0.14)); }
/** So much of a disc as of the moon, 0 to 1. It waxes from the side `turn`. */
function phase({ ctx }: Brush, x: number, y: number, turn: number, part: number, color: string): void {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.arc(x, y, R, turn - TURN / 4, turn + TURN / 4);
  ctx.ellipse(x, y, R * Math.abs(1 - 2 * part), R, turn, TURN / 4, -TURN / 4, part < 0.5);
  ctx.fill();
}

export const SPHERES = {
  /** A plain disc. Taken: the colour grows from its middle. */
  plain(b, s) {
    const { x, y, fill, taken } = s, ink = inkOf(b, s);
    b.disc(x, y, R + SIZES.line, b.ink.dark);
    if (fill < 1) b.disc(x, y, R, b.ink.print);
    if (!ink) return;
    if (taken < 1) { const wide = R + 2.1 * soft(taken); b.faint(0.8 * (1 - taken), () => { b.ring(x, y, wide, ink, 0.3); b.ticks(x, y, wide + 0.9, 8, () => 0.6, ink, 0.25, TURN / 16); }); }
    b.disc(x, y, R * fill, ink);
    if (fill < 1) b.ring(x, y, R - 0.15, ink, 0.3);
  },
  /** Shade on one side and three craters that go round. Taken: the colour waxes over it. */
  moons(b, s, time) {
    const { ctx } = b, { x, y, fill } = s, ink = inkOf(b, s), turn = turned(s, time, 0.3);
    body(b, s, ink);
    if (ink && fill < 1) { drop(b, s, ink); phase(b, x, y, SHADE, fill, ink); }
    b.faint(0.3, () => {
      phase(b, x, y, SHADE, 0.27, b.ink.dark);
      ctx.beginPath();
      for (const [far, at, size] of [[0.62, 0, 0.3], [0.55, 2.3, 0.2], [0.78, 4, 0.15]] as const) { const cx = x + Math.cos(turn + at) * far, cy = y + Math.sin(turn + at) * far; ctx.moveTo(cx + size, cy); ctx.arc(cx, cy, size, 0, TURN); }
      ctx.fill();
    });
  },
  /** A globe with its net, turning. Taken: the colour spreads from the equator to both poles. */
  globes(b, s, time) {
    const { ctx } = b, { x, y, fill } = s, ink = inkOf(b, s), tilt = s.id % 2 ? 0.4 : -0.4, turn = turned(s, time, 0.45), c = Math.cos(tilt), n = Math.sin(tilt);
    body(b, s, ink);
    if (ink && fill < 1) {
      const to = Math.asin(fill);
      drop(b, s, ink);
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(x, y, R, tilt - to, tilt + to); ctx.arc(x, y, R, tilt + TURN / 2 - to, tilt + TURN / 2 + to); ctx.fill();
    }
    b.faint(0.5, () => {
      ctx.strokeStyle = b.ink.dark; ctx.lineWidth = 0.09; ctx.beginPath();
      // From pole to pole over the side one sees
      for (let i = 0; i < 4; i++) { const at = Math.cos(turn + (i * TURN) / 8), side = Math.sin(turn + (i * TURN) / 8) < 0 ? -at : at; ctx.moveTo(x + n * R, y - c * R); ctx.ellipse(x, y, Math.abs(side) * R, R, tilt, -TURN / 4, TURN / 4, side < 0); }
      for (const high of [-0.5, 0, 0.5]) { const half = Math.sqrt(1 - high * high) * R, cx = x - n * high * R, cy = y + c * high * R; ctx.moveTo(cx - c * half, cy - n * half); ctx.lineTo(cx + c * half, cy + n * half); }
      ctx.stroke();
    });
  },
  /** A tiny moon goes round each of them, fainter than anything that touches. Taken: it runs round once, and the colour follows it. */
  satellites(b, s, time) {
    const { ctx } = b, { x, y, fill } = s, ink = inkOf(b, s), from = turned(s, time, 0.8), at = from + (ink ? fill : 1) * TURN, far = R + 0.72, color = ink ?? b.ink.print;
    body(b, s, ink);
    if (ink && fill < 1) { ctx.fillStyle = ink; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R, from, at); ctx.fill(); }
    b.faint(0.2, () => { phase(b, x, y, SHADE, 0.27, b.ink.dark); b.ring(x, y, far, color, 0.08); });
    b.faint(0.7, () => b.disc(x + Math.cos(at) * far, y + Math.sin(at) * far, 0.22, color));
  },
} as const satisfies Record<string, (b: Brush, s: SeenSphere, time: number) => void>;
export type SphereLook = keyof typeof SPHERES;
/** In the order of the design lab */
export const SPHERE_LOOKS = Object.keys(SPHERES) as SphereLook[];
/** One of them, as it was chosen. Those of a voyage always look the same. */
export const sphere = (b: Brush, look: SphereLook, s: SeenSphere, time: number): void => {
  if (s.grown === undefined || s.grown === 1) { if (s.owner === FOE) foe(b, s, time); else SPHERES[look](b, s, time); return; }
  const { ctx } = b, { x, y, grown } = s;
  ctx.save(); ctx.translate(x, y); ctx.scale(grown, grown); ctx.translate(-x, -y);
  b.faint(Math.min(1, grown * 2), () => { if (s.owner === FOE) foe(b, s, time); else SPHERES[look](b, s, time); });
  ctx.restore();
};
