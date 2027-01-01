/** Paints a picture of src/view/scene.ts onto the canvas. What everything looks like is in atlas.ts. */
import { fields, ground, margin, sky } from './atlas.ts';
import { Brush } from './brush.ts';
import { figure, onTheSpot, wake, type Tail } from './figure.ts';
import { COMET } from './look.ts';
import type { Picture } from './scene.ts';
import { triumph, type Triumph } from './triumph.ts';

/** Where the sky is in the window, in pixels of the page */
export interface Frame { left: number; top: number; scale: number; /** Of the sky, in its own lengths */ width: number; height: number }
/** How somebody looks: their colour, their tail, what stands at their star before a round */
export interface Looks { color: string; name: string; tail: Tail }
/** A comet of the pages, in pixels of the page. wide: of the head and its tail together. */
export interface Shown { place: number; x: number; y: number; wide: number }

/** What stands at the edge of the window, in pixels of the page. Names and points do not: they are seen after every round. size: of the sign of the menu. */
export interface Margin { size: number; menu: { x: number; y: number } | null; /** Whoever shares a touch screen with others, where they tap */ taps: { x: number; y: number; place: number }[] }

/** Somebody's comet beside their name */
function comet(b: Brush, { place, x, y, wide }: Shown, dense: number, seconds: number): void {
  const scale = (wide / (COMET.long.full + 2 * (COMET.head + COMET.edge))) * dense, star = onTheSpot(place, 0, 0, 0, seconds);
  b.ctx.setTransform(scale, 0, 0, scale, (x + wide / 2) * dense - scale * (COMET.head + COMET.edge), y * dense);
  wake(b, star); figure(b, star);
}
/** The same on a small sheet of its own, for a list. It holds still there. */
export function portrait(canvas: HTMLCanvasElement, place: number, looks: (place: number) => Looks): void {
  const { clientWidth: wide, clientHeight: high } = canvas, dense = Math.min(3, devicePixelRatio);
  canvas.width = Math.round(wide * dense); canvas.height = Math.round(high * dense);
  comet(new Brush(canvas.getContext('2d')!, looks), { place, x: wide / 2, y: high / 2, wide }, dense, 1);
}

/** As fine as the screen is, but no more points than a phone or a television can fill every time */
const MOST = 3_800_000;
/** What does not move is painted once for a window */
let back: { key: string; paper: HTMLCanvasElement } | null = null;

export function draw(canvas: HTMLCanvasElement, picture: Picture | null, frame: Frame, looks: (place: number) => Looks, edge: Margin | null = null, glory: Triumph | null = null, shown: readonly Shown[] = [], seconds = 0): void {
  const ctx = canvas.getContext('2d', { alpha: false })!, dense = Math.min(3, devicePixelRatio, Math.max(1, Math.sqrt(MOST / (innerWidth * innerHeight)))), w = Math.round(innerWidth * dense), h = Math.round(innerHeight * dense);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const key = [w, h, dense, ...(picture ? [frame.left, frame.top, frame.scale, frame.width] : [])].join(' ');
  if (back?.key !== key) {
    const paper = document.createElement('canvas'), on = paper.getContext('2d', { alpha: false })!;
    paper.width = w; paper.height = h;
    on.scale(dense, dense);
    ground(new Brush(on, looks), innerWidth, innerHeight, picture && frame);
    back = { key, paper };
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(back.paper, 0, 0);
  if (!picture) {
    const brush = new Brush(ctx, looks);
    for (const at of shown) comet(brush, at, dense, seconds);
    return;
  }
  ctx.setTransform(frame.scale * dense, 0, 0, frame.scale * dense, frame.left * dense, frame.top * dense);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, frame.width, frame.height); ctx.clip();
  const brush = new Brush(ctx, looks);
  fields(brush, picture);
  ctx.restore();
  ctx.setTransform(dense, 0, 0, dense, 0, 0);
  if (edge) margin(brush, edge);
  ctx.setTransform(frame.scale * dense, 0, 0, frame.scale * dense, frame.left * dense, frame.top * dense);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, frame.width, frame.height); ctx.clip();
  sky(brush, picture, frame);
  ctx.restore();
  if (!glory) return;
  ctx.setTransform(dense, 0, 0, dense, 0, 0);
  triumph(brush, glory);
}
