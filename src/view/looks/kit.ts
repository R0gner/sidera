/** What the three looks share: simple flat shapes. Lengths are parts of the sky, which is 160 wide. */
import type { Looks } from '../draw.ts';
import { aimLength, type Picture, type SeenStar } from '../scene.ts';

export const TURN = Math.PI * 2;
/** In a box of 24. fill: an area, line: drawn with that width. */
export interface Sign { fill?: string; line?: string; width?: number }
export interface Look {
  id: string;
  /** For the pages, the same names as INK in src/view/look.ts */
  ink: Record<string, string>;
  colors: readonly string[];
  /** The sign on top of each colour */
  on: readonly string[];
  signs: readonly Sign[];
  /** For names in the sky */
  font: string;
  /** Everything behind the sky, in pixels of the page. sky: where it is, null on the first page. */
  ground(b: Brush, width: number, height: number, sky: { left: number; top: number; scale: number } | null): void;
  /** Everything in the sky */
  sky(b: Brush, picture: Picture): void;
}

/** The picture of the first page: in the middle above the title, as in looks.css. null: no room, as on a lying phone. */
export const emblemOf = (width: number, height: number): { x: number; y: number; r: number } | null => (width / height > 1.95 || height < 600 || width < 900 ? null : { x: width / 2, y: height * 0.222, r: height * 0.088 });

/** Always the same row of numbers from 0 to 1 */
export const row = (seed: number) => (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };

export class Brush {
  readonly ctx: CanvasRenderingContext2D;
  readonly look: Look;
  private readonly who: (place: number) => Looks;
  private readonly paths: { fill: Path2D | null; line: Path2D | null; width: number }[];
  constructor(ctx: CanvasRenderingContext2D, look: Look, who: (place: number) => Looks) {
    this.ctx = ctx; this.look = look; this.who = who;
    this.paths = look.signs.map((s) => ({ fill: s.fill ? new Path2D(s.fill) : null, line: s.line ? new Path2D(s.line) : null, width: s.width ?? 3 }));
  }
  color(place: number): string { return this.look.colors[place]!; }
  name(place: number): string { return this.who(place).name; }

  disc(x: number, y: number, r: number, color: string): void { const { ctx } = this; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TURN); ctx.fill(); }
  ring(x: number, y: number, r: number, color: string, width: number, from = 0, to = TURN): void { const { ctx } = this; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), from, to, to < from); ctx.stroke(); }
  line(points: readonly (readonly [number, number])[], color: string, width: number): void { const { ctx } = this; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke(); }
  /** Lines across a ring, all the way round */
  ticks(x: number, y: number, r: number, count: number, length: (i: number) => number, color: string, width: number, turn = 0): void {
    const { ctx } = this;
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    for (let i = 0; i < count; i++) { const a = turn + (i * TURN) / count, l = length(i), c = Math.cos(a), s = Math.sin(a); if (l) { ctx.moveTo(x + c * r, y + s * r); ctx.lineTo(x + c * (r - l), y + s * (r - l)); } }
    ctx.stroke();
  }
  faint(opacity: number, paint: () => void): void { const { ctx } = this, before = ctx.globalAlpha; ctx.globalAlpha = before * Math.max(0, opacity); paint(); ctx.globalAlpha = before; }
  inside(x: number, y: number, r: number, paint: () => void): void { const { ctx } = this; ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TURN); ctx.clip(); paint(); ctx.restore(); }

  sign(place: number, x: number, y: number, size: number, color = this.look.on[place]!): void {
    const { ctx } = this, { fill, line, width } = this.paths[place]!;
    ctx.save();
    ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 24, size / 24);
    if (fill) { ctx.fillStyle = color; ctx.fill(fill, 'evenodd'); }
    if (line) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(line); }
    ctx.restore();
  }
  /** A star as an area. points: how many, inner and outer: how far from the middle. */
  star(x: number, y: number, turn: number, points: number, inner: number, outer: number, color: string, round: number, edge?: string, width = 0): void {
    const { ctx } = this;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) { const a = turn + (i * Math.PI) / points, r = i % 2 ? inner : outer; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.closePath(); ctx.lineJoin = 'round';
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = round + 2 * width; ctx.stroke(); }
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = round; ctx.stroke(); ctx.fill();
  }
  /** Its way as a band that gets narrower towards its end. across: how far beside the way. */
  trail({ trail }: SeenStar, width: number, across: number, opacity: number, color: string): void {
    if (trail.length < 3) return;
    const { ctx } = this, left: [number, number][] = [], right: [number, number][] = [];
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1]!, b = trail[i]!, l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l < 1e-4) continue;
      const nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, part = i / (trail.length - 1), half = (width * part) / 2, off = across * (0.35 + 0.65 * part);
      left.push([b.x + nx * (off + half), b.y + ny * (off + half)]); right.unshift([b.x + nx * (off - half), b.y + ny * (off - half)]);
    }
    this.faint(opacity, () => { ctx.fillStyle = color; ctx.beginPath(); [...left, ...right].forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); });
  }
  /** Where it would fly to, and the circle it would get */
  ahead(star: SeenStar, picture: Picture, gap: number, width: number, dash: number[], color: string): void {
    if (!star.aim) return;
    const { ctx } = this, far = aimLength(star, star.aim, picture.planets), { x, y, aim, ghost } = star;
    ctx.save();
    ctx.lineCap = 'round'; ctx.setLineDash(dash);
    if (far > gap + 1) this.line([[x + aim.x * gap, y + aim.y * gap], [x + aim.x * far, y + aim.y * far]], color, width);
    if (ghost) {
      ctx.setLineDash([0.01, width * 2.6]);
      const from = ghost.angle + (ghost.spin * gap) / ghost.radius;
      ctx.strokeStyle = color; ctx.lineWidth = width * 1.25; ctx.beginPath(); ctx.arc(ghost.x, ghost.y, ghost.radius, from, from + ghost.spin * Math.max(1.4, 12 / ghost.radius), ghost.spin < 0); ctx.stroke();
    }
    ctx.restore();
  }
  /** The next dash: an arc around the star that closes */
  rest(star: SeenStar, r: number, color: string, width: number): void { if (star.ready < 1 && star.aim) this.ring(star.x, star.y, r, color, width * (1 + star.heard), -TURN / 4, -TURN / 4 + TURN * star.ready); }
  label(star: SeenStar, color: string, edge: string): void {
    const { ctx } = this, text = this.name(star.place);
    this.ring(star.x, star.y, 5.6, this.color(star.place), 0.45);
    ctx.font = `700 4px ${this.look.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const half = ctx.measureText(text).width / 2 + 1, x = Math.min(160 - half, Math.max(half, star.x)), y = star.y + (star.y < 16 ? 9 : -9);
    ctx.strokeStyle = edge; ctx.lineWidth = 1.2; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
  }
  letters(text: string, x: number, y: number, size: number, color: string, turn = 0): void {
    const { ctx } = this;
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size / 20, size / 20); ctx.font = `500 20px ${this.look.font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(text, 0, 0); ctx.restore();
  }
}
