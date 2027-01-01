/** Simple flat shapes, and nothing that knows what they mean. Lengths are parts of the sky, which is about 160 wide. */
import type { Looks } from './draw.ts';
import type { Tail } from './figure.ts';
import { INK, letters, SIZES, type Ink } from './look.ts';
import type { SeenStar } from './scene.ts';
import type { Sign } from './signs.ts';

export const TURN = Math.PI * 2;
/** The picture of the first page: in the middle above the title, as in style.css. null: no room, as on a lying phone. */
export const emblemOf = (width: number, height: number): { x: number; y: number; r: number } | null => (width / height > 1.95 || height < 680 || width < 900 ? null : { x: width / 2, y: height * 0.222, r: height * 0.088 });

/** Always the same row of numbers from 0 to 1 */
export const row = (seed: number) => (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };

export class Brush {
  readonly ctx: CanvasRenderingContext2D;
  private readonly who: (place: number) => Looks;
  /** The colours of the design */
  readonly ink: Ink;
  constructor(ctx: CanvasRenderingContext2D, who: (place: number) => Looks, ink: Ink = INK) { this.ctx = ctx; this.who = who; this.ink = ink; }
  color(place: number): string { return this.who(place).color; }
  tail(place: number): Tail { return this.who(place).tail; }
  sign(place: number): Sign { return this.who(place).sign; }
  name(place: number): string { return this.who(place).name; }

  /** The same on another sheet */
  on(ctx: CanvasRenderingContext2D): Brush { return new Brush(ctx, this.who, this.ink); }

  disc(x: number, y: number, r: number, color: string | CanvasGradient): void { const { ctx } = this; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TURN); ctx.fill(); }
  ring(x: number, y: number, r: number, color: string | CanvasGradient, width: number, from = 0, to = TURN): void { const { ctx } = this; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), from, to, to < from); ctx.stroke(); }
  line(points: readonly (readonly [number, number])[], color: string, width: number): void { const { ctx } = this; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); }
  /** Lines across a ring, all the way round */
  ticks(x: number, y: number, r: number, count: number, length: (i: number) => number, color: string, width: number, turn = 0): void {
    const { ctx } = this;
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    for (let i = 0; i < count; i++) { const a = turn + (i * TURN) / count, l = length(i), c = Math.cos(a), s = Math.sin(a); if (l) { ctx.moveTo(x + c * r, y + s * r); ctx.lineTo(x + c * (r - l), y + s * (r - l)); } }
    ctx.stroke();
  }
  faint(opacity: number, paint: () => void): void { const { ctx } = this, before = ctx.globalAlpha; ctx.globalAlpha = before * Math.max(0, opacity); paint(); ctx.globalAlpha = before; }
  inside(x: number, y: number, r: number, paint: () => void): void { const { ctx } = this; ctx.save(); ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TURN); ctx.clip(); paint(); ctx.restore(); }
  /** Only inside of a field, or of the one two planets share */
  joined(x: number, y: number, r: number, other: { x: number; y: number } | undefined, paint: () => void): void { const { ctx } = this; ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TURN); if (other) { ctx.moveTo(other.x + r, other.y); ctx.arc(other.x, other.y, r, 0, TURN); } ctx.clip(); paint(); ctx.restore(); }

  /** Only on this side of the middle between x, y and the other one: where two fields are one, each paints its half and nothing lies twice */
  side(x: number, y: number, other: { x: number; y: number } | undefined, paint: () => void): void {
    if (!other) { paint(); return; }
    const { ctx } = this, mx = (x + other.x) / 2, my = (y + other.y) / 2, far = Math.hypot(other.x - x, other.y - y), ux = (other.x - x) / far, uy = (other.y - y) / far, at = (out: number, along: number): [number, number] => [mx - ux * out - uy * along, my - uy * out + ux * along];
    ctx.save(); ctx.beginPath(); ctx.moveTo(...at(0, -99)); ctx.lineTo(...at(0, 99)); ctx.lineTo(...at(199, 99)); ctx.lineTo(...at(199, -99)); ctx.clip();
    paint();
    ctx.restore();
  }
  /** Blades that wind from one circle to another, as of a whirl. wide: how much of the outer circle each has, in turns. */
  whirl(x: number, y: number, from: number, to: number, count: number, winds: number, wide: number, turn: number, color: string | CanvasGradient): void {
    const { ctx } = this, n = 12, at = (t: number, shift: number): [number, number] => { const r = from + (to - from) * t, a = turn + winds * TURN * t + shift * TURN; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; };
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < count; i++) { for (let k = 0; k <= n; k++) { const spot = at(k / n, i / count - (wide / 2) * (k / n)); if (k) ctx.lineTo(...spot); else ctx.moveTo(...spot); } for (let k = n; k >= 0; k--) ctx.lineTo(...at(k / n, i / count + (wide / 2) * (k / n))); ctx.closePath(); }
    ctx.fill();
  }
  /** A ring in so many pieces. part: how much of it there is. */
  broken(x: number, y: number, r: number, count: number, part: number, turn: number, color: string, width: number): void { const { ctx } = this; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); for (let i = 0; i < count; i++) { const a = turn + (i * TURN) / count; ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.arc(x, y, r, a, a + (TURN * part) / count); } ctx.stroke(); }

  /** A star as an area. points: how many, inner and outer: how far from the middle. */
  star(x: number, y: number, turn: number, points: number, inner: number, outer: number, color: string, round: number, edge?: string, width = 0): void {
    const { ctx } = this;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) { const a = turn + (i * Math.PI) / points, r = i % 2 ? inner : outer; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.closePath(); ctx.lineJoin = 'round';
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = round + 2 * width; ctx.stroke(); }
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = round; ctx.stroke(); ctx.fill();
  }
  /** around: where all of them circle, then the names stand around that and not upon each other */
  label(star: SeenStar, wide: number, color: string, edge: string, around?: { x: number; y: number } | null): void {
    const { ctx } = this, text = this.name(star.place);
    this.ring(star.x, star.y, 3.5, this.color(star.place), 0.35);
    ctx.font = `700 ${SIZES.name}px ${letters.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const half = ctx.measureText(text).width / 2 + 1, out = around ? (star.x - around.x) * 0.7 : 0, isBelow = around ? star.y > around.y + 1 : star.y < 16, x = Math.min(wide - half, Math.max(half, star.x + out)), y = star.y + (isBelow ? 7 : -7);
    ctx.strokeStyle = edge; ctx.lineWidth = 1.2; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
  }
}
