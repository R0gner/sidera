/** The edge of the sky as a line that gives way where somebody has bounced off it. Lengths are those of the sky, and everything lies around it. */
import type { Frame } from './draw.ts';
import { WALL } from './look.ts';
import type { SeenWall } from './scene.ts';

/** How far a side has moved outwards at this place. Several who hit it there do not press it deeper than it has room for. */
export function bulgeAt(walls: readonly SeenWall[], side: number, at: number): number {
  let deep = 0;
  for (const w of walls) { const far = Math.abs(w.at - at); if (w.side === side && far < WALL.wide) deep += (w.deep * (1 + Math.cos((far / WALL.wide) * Math.PI))) / 2; }
  return Math.max(-WALL.most, Math.min(WALL.most, deep));
}

export class Wall {
  readonly width: number;
  readonly height: number;
  private readonly walls: readonly SeenWall[];
  constructor({ width, height }: Pick<Frame, 'width' | 'height'>, walls: readonly SeenWall[]) { this.width = width; this.height = height; this.walls = walls; }

  lengthOf(side: number): number { return side % 2 ? this.height : this.width; }
  /** From one place of a side to another, so far outside of the sky */
  along(side: number, from: number, to: number, out: number): [number, number][] {
    const count = this.walls.some((w) => w.side === side) ? Math.max(1, Math.ceil(Math.abs(to - from) / 0.6)) : 1;
    return Array.from({ length: count + 1 }, (_, i) => {
      const at = from + ((to - from) * i) / count, far = out + bulgeAt(this.walls, side, at);
      switch (side) {
        case 0: return [at, -far];
        case 1: return [this.width + far, at];
        case 2: return [at, this.height + far];
        default: return [-far, at];
      }
    });
  }
  /** All the way round, so far outside of the sky */
  trace(ctx: CanvasRenderingContext2D, out: number): void {
    const { width, height } = this, corner = (x: 0 | 1, y: 0 | 1): [number, number] => { const wide = out + bulgeAt(this.walls, x ? 1 : 3, y * height), high = out + bulgeAt(this.walls, y ? 2 : 0, x * width); return [x ? width + wide : -wide, y ? height + high : -high]; };
    const sides = [this.along(0, 0, width, out), this.along(1, 0, height, out), this.along(2, width, 0, out), this.along(3, height, 0, out)], corners = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
    ctx.beginPath();
    sides.forEach((points, i) => { ctx.lineTo(...corners[i]!); for (const p of points.slice(1, -1)) ctx.lineTo(...p); });
    ctx.closePath();
  }
  /** A line around the sky. from: how far outside its inner side is. */
  stroke(ctx: CanvasRenderingContext2D, color: string, wide: number, from = 0): void { ctx.strokeStyle = color; ctx.lineWidth = wide; ctx.lineJoin = 'miter'; this.trace(ctx, from + wide / 2); ctx.stroke(); }
}
