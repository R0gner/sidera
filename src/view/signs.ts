/**
 * What somebody can have inside of the head of their comet: one strong dark shape, for it has to be told apart where the head is 11 pixels
 * wide, and dark is what can be read on all eight colours. The head is a circle of 1 here, its light rim begins at 0.87.
 */
import { TURN, type Brush } from './brush.ts';

interface Shape {
  /** It points where the comet flies to, to the right here. All others stay upright. */
  turns?: true;
  /** What is to be filled. Areas that go the other way round are holes. */
  trace(ctx: CanvasRenderingContext2D): void;
  /** Something light on top of it */
  light?(ctx: CanvasRenderingContext2D): void;
}
const line = (ctx: CanvasRenderingContext2D, ...points: readonly (readonly [number, number])[]): void => { points.forEach(([x, y], i) => { if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); };
const disc = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, back = false): void => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TURN, back); ctx.closePath(); };

export const SIGNS = {
  none: { trace() { /* As it always was */ } },
  arrow: { turns: true, trace: (ctx) => line(ctx, [0.74, 0], [-0.52, 0.62], [-0.2, 0], [-0.52, -0.62]) },
  eye: { turns: true, trace: (ctx) => disc(ctx, 0.04, 0, 0.7), light(ctx) { disc(ctx, 0.04, 0, 0.52); disc(ctx, 0.26, 0, 0.27, true); } },
  rocket: { turns: true, trace(ctx) { ctx.moveTo(0.8, 0); ctx.quadraticCurveTo(0.42, 0.46, -0.12, 0.4); ctx.lineTo(-0.6, 0.7); ctx.lineTo(-0.5, 0.2); ctx.lineTo(-0.5, -0.2); ctx.lineTo(-0.6, -0.7); ctx.lineTo(-0.12, -0.4); ctx.quadraticCurveTo(0.42, -0.46, 0.8, 0); ctx.closePath(); disc(ctx, 0.12, 0, 0.19, true); } },
  plane: { turns: true, trace(ctx) { line(ctx, [0.76, 0], [0.2, 0.17], [-0.16, 0.72], [-0.42, 0.72], [-0.2, 0.17], [-0.46, 0.14], [-0.62, 0.36], [-0.78, 0.36], [-0.68, 0], [-0.78, -0.36], [-0.62, -0.36], [-0.46, -0.14], [-0.2, -0.17], [-0.42, -0.72], [-0.16, -0.72], [0.2, -0.17]); } },
  fish: { turns: true, trace(ctx) { ctx.moveTo(0.76, 0); ctx.quadraticCurveTo(0.3, 0.68, -0.34, 0.1); ctx.lineTo(-0.78, 0.48); ctx.lineTo(-0.62, 0); ctx.lineTo(-0.78, -0.48); ctx.lineTo(-0.34, -0.1); ctx.quadraticCurveTo(0.3, -0.68, 0.76, 0); ctx.closePath(); disc(ctx, 0.36, -0.08, 0.12, true); } },
  crescent: { turns: true, trace(ctx) { const far = 2.246, near = 1.711; ctx.arc(0.06, 0, 0.66, -far, far); ctx.arc(-0.28, 0, 0.52, near, -near, true); ctx.closePath(); } },
  star: { trace: (ctx) => line(ctx, ...Array.from({ length: 10 }, (_, i) => { const a = -TURN / 4 + (i * TURN) / 10, r = i % 2 ? 0.34 : 0.78; return [Math.cos(a) * r, 0.05 + Math.sin(a) * r] as const; })) },
  planet: { trace(ctx) { disc(ctx, 0, 0, 0.44); ctx.moveTo(0.82 * Math.cos(-0.4), 0.82 * Math.sin(-0.4)); ctx.ellipse(0, 0, 0.82, 0.3, -0.4, 0, TURN); ctx.closePath(); ctx.moveTo(0.64 * Math.cos(-0.4), 0.64 * Math.sin(-0.4)); ctx.ellipse(0, 0, 0.64, 0.14, -0.4, TURN, 0, true); ctx.closePath(); } },
  bolt: { trace: (ctx) => line(ctx, [0.2, -0.78], [-0.48, 0.12], [-0.06, 0.12], [-0.22, 0.78], [0.5, -0.18], [0.08, -0.18]) },
  heart: { trace(ctx) { ctx.moveTo(0, 0.7); ctx.bezierCurveTo(-1.1, -0.02, -0.66, -0.82, 0, -0.34); ctx.bezierCurveTo(0.66, -0.82, 1.1, -0.02, 0, 0.7); ctx.closePath(); } },
  paw: { trace(ctx) { ctx.moveTo(0.44, 0.34); ctx.ellipse(0, 0.32, 0.44, 0.36, 0, 0, TURN); ctx.closePath(); for (const [x, y] of [[-0.57, -0.08], [-0.21, -0.46], [0.21, -0.46], [0.57, -0.08]] as const) disc(ctx, x, y, 0.19); } },
  crown: { trace: (ctx) => line(ctx, [-0.62, 0.48], [-0.72, -0.36], [-0.32, 0.02], [0, -0.6], [0.32, 0.02], [0.72, -0.36], [0.62, 0.48]) },
} as const satisfies Record<string, Shape>;
export type Sign = keyof typeof SIGNS;
/** In the order in which one goes through them */
export const SIGN_NAMES = Object.keys(SIGNS) as Sign[];

/** turn: where it flies to. size: how large the head is. */
export function sign(b: Brush, which: Sign, x: number, y: number, size: number, turn: number): void {
  if (which === 'none') return;
  const { ctx } = b, shape: Shape = SIGNS[which];
  ctx.save();
  ctx.translate(x, y); ctx.scale(size, size);
  if (shape.turns) ctx.rotate(turn);
  ctx.fillStyle = b.ink.dark; ctx.beginPath(); shape.trace(ctx); ctx.fill();
  if (shape.light) { ctx.fillStyle = b.ink.print; ctx.beginPath(); shape.light(ctx); ctx.fill(); }
  ctx.restore();
}
