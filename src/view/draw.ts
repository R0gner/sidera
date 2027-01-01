/** Paints a picture of src/view/scene.ts onto the canvas. What everything looks like is in atlas.ts. */
import { SKY } from '../sim/index.ts';
import { ground, sky } from './atlas.ts';
import { Brush } from './brush.ts';
import type { Picture } from './scene.ts';

/** Where the sky is in the window, in pixels of the page */
export interface Frame { left: number; top: number; scale: number }
/** How somebody looks: their colour, which sign, what stands at their star before a round */
export interface Looks { color: string; sign: number; name: string }

/** As fine as the screen is, but no more points than a phone or a television can fill every time */
const MOST = 3_800_000;
/** What does not move is painted once for a window */
let back: { key: string; paper: HTMLCanvasElement } | null = null;

export function draw(canvas: HTMLCanvasElement, picture: Picture | null, frame: Frame, looks: (place: number) => Looks): void {
  const ctx = canvas.getContext('2d', { alpha: false })!, dense = Math.min(3, devicePixelRatio, Math.max(1, Math.sqrt(MOST / (innerWidth * innerHeight)))), w = Math.round(innerWidth * dense), h = Math.round(innerHeight * dense);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const key = [w, h, dense, ...(picture ? [frame.left, frame.top, frame.scale] : [])].join(' ');
  if (back?.key !== key) {
    const paper = document.createElement('canvas'), on = paper.getContext('2d', { alpha: false })!;
    paper.width = w; paper.height = h;
    on.scale(dense, dense);
    ground(new Brush(on, looks), innerWidth, innerHeight, picture && frame);
    back = { key, paper };
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(back.paper, 0, 0);
  if (!picture) return;
  ctx.setTransform(frame.scale * dense, 0, 0, frame.scale * dense, frame.left * dense, frame.top * dense);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, SKY.width, SKY.height); ctx.clip();
  sky(new Brush(ctx, looks), picture);
  ctx.restore();
}
