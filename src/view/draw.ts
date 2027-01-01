/** Paints a picture of src/view/scene.ts onto the canvas. What everything looks like is in the file of its design, looks.ts has them all. */
import { NOBODY, RATE, SPHERE, STAR } from '../sim/index.ts';
import { Brush } from './brush.ts';
import { figure, onTheSpot, wake, type Tail } from './figure.ts';
import { begin, isThere, prepare } from './globe.ts';
import { COMET, SIZES, TIMES, type Design } from './look.ts';
import { inkOf, lookOf } from './looks.ts';
import { soft, type Picture, type SeenSphere } from './scene.ts';
import type { Sign } from './signs.ts';
import { sphere, type SphereLook } from './spheres.ts';
import { triumph, type Triumph } from './triumph.ts';
import { arrival, barrier, bars, beacon, beams, beats, closing, colossus, cushions, darkness, door, flares, fragments, goal, grates, lock, loose, marks, slings, star, walls, watch, wheels } from './voyage.ts';
import { Wall } from './wall.ts';

/** Where the sky is in the window, in pixels of the page */
export interface Frame { left: number; top: number; scale: number; /** Of the sky, in its own lengths */ width: number; height: number }
/** How somebody looks: their colour, their tail, the sign in the head, what stands at their star before a round */
export interface Looks { color: string; name: string; tail: Tail; sign: Sign }
/** A comet of the pages, in pixels of the page. wide: of the head and its tail together. sways: it flies up and down a little, so that one sees which signs turn with it. */
export interface Shown { place: number; x: number; y: number; wide: number; sways?: boolean }

/** What stands at the edge of the window, in pixels of the page. Names and points do not: they are seen after every round. size: of the sign of the menu. */
export interface Margin { size: number; menu: { x: number; y: number } | null; /** Whoever shares a touch screen with others, where they tap */ taps: { x: number; y: number; place: number }[] }

/** Somebody's comet beside their name */
function comet(b: Brush, { place, x, y, wide, sways }: Shown, dense: number, seconds: number): void {
  const turn = sways ? 0.25 * Math.sin(seconds * 0.9 + place * 1.3) : 0, half = COMET.long.full / 2, scale = (wide / (COMET.long.full + 2 * (COMET.head + COMET.edge))) * dense, star = onTheSpot(place, Math.cos(turn) * half, Math.sin(turn) * half, turn, seconds);
  b.ctx.setTransform(scale, 0, 0, scale, x * dense, y * dense);
  wake(b, star); figure(b, star);
}
/** The same on a small sheet of its own, for a list. It holds still there. */
export function portrait(canvas: HTMLCanvasElement, place: number, looks: (place: number) => Looks, design: Design): void {
  const { clientWidth: wide, clientHeight: high } = canvas, dense = Math.min(3, devicePixelRatio);
  canvas.width = Math.round(wide * dense); canvas.height = Math.round(high * dense);
  comet(new Brush(canvas.getContext('2d')!, looks, inkOf(design)), { place, x: wide / 2, y: high / 2, wide }, dense, 1);
}

/** Seconds: of the whole sample, when the comet takes the sphere, and how long that one takes to be free again. slow: of the real speed, or nobody would see it at this size. */
const SAMPLE = { loop: 4.5, take: 0.9, fades: 0.5, slow: 0.35 } as const;
/** Spheres enlarged, for the design lab: a free one, one that a comet takes again and again, and some that belong to players */
export function sampler(canvas: HTMLCanvasElement, design: Design, look: SphereLook, looks: (place: number) => Looks, seconds: number): void {
  const { clientWidth: wide, clientHeight: high } = canvas, dense = Math.min(3, devicePixelRatio), w = Math.round(wide * dense), h = Math.round(high * dense);
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const ctx = canvas.getContext('2d')!, b = new Brush(ctx, looks, inkOf(design)), scale = Math.min(h / 6.4, w / 26), y = h / scale / 2, across = w / scale, t = seconds % SAMPLE.loop, since = t - SAMPLE.take;
  const ball = (id: number, x: number, owner: number, fill = 1, taken = 1): void => { const s: SeenSphere = { id, owner, x, y, fill: owner === NOBODY ? 0 : fill, taken }; lookOf(design).halo?.(b, s); sphere(b, look, s, seconds); };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = b.ink.night; ctx.fillRect(0, 0, w, h);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const count = across >= 30 ? 4 : 3, gap = (across - 16.8) / (count - 1), at = 8.6;
  ball(1, 2.6, NOBODY);
  for (let i = 0; i < count; i++) ball(3 + i, 14.2 + i * gap, i);
  // From below on the left to above on the right. Its time is as slow as its way, so its tail is the one of the game.
  const time = seconds * SAMPLE.slow, step = Math.floor(time * RATE + 1e-6), where = (when: number): { x: number; y: number } => { const far = (since * SAMPLE.slow - (time - when)) * STAR.speed; return { x: at + far * 0.6, y: y - far * 0.8 }; };
  const star = { ...onTheSpot(0, 0, 0, 0, time), ...where(time), trail: [...Array.from({ length: SIZES.trail }, (_, i) => where((step - SIZES.trail + 1 + i) / RATE)), where(time)] };
  // Gone before the edge would cut it
  const seen = soft(Math.min(1, (y - 1.2 - Math.abs(star.y - y)) / 0.8));
  if (seen > 0) b.faint(seen, () => wake(b, star));
  if (since < 0) ball(2, at, NOBODY); else ball(2, at, 0, Math.min(1, (since * RATE) / SPHERE.young), Math.min(1, since / TIMES.taken));
  const free = (t - SAMPLE.loop + SAMPLE.fades) / SAMPLE.fades;
  if (free > 0) b.faint(soft(free), () => ball(2, at, NOBODY));
  if (seen > 0) b.faint(seen, () => figure(b, star));
}

/** As fine as the screen is, but no more points than a phone or a television can fill every time */
const MOST = 3_800_000;
/** What does not move is painted once for a window */
let back: { key: string; paper: HTMLCanvasElement } | null = null;
/** The design of the last picture */
let wanted: Design | null = null;

export function draw(canvas: HTMLCanvasElement, picture: Picture | null, frame: Frame, looks: (place: number) => Looks, edge: Margin | null = null, glory: Triumph | null = null, shown: readonly Shown[] = [], seconds = 0, { design, spheres }: { design: Design; spheres: SphereLook } = { design: 'chart', spheres: 'plain' }): void {
  const look = lookOf(design), ink = inkOf(design);
  begin();
  if (look.needs && wanted !== design) prepare(look.needs);
  wanted = design;
  const ctx = canvas.getContext('2d', { alpha: false })!, dense = Math.min(3, devicePixelRatio, Math.max(1, Math.sqrt(MOST / (innerWidth * innerHeight)))), w = Math.round(innerWidth * dense), h = Math.round(innerHeight * dense);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const key = [design, look.needs?.includes('dust') && isThere('dust'), w, h, dense, ...(picture ? [frame.left, frame.top, frame.scale, frame.width] : [])].join(' ');
  if (back?.key !== key) {
    const paper = document.createElement('canvas'), on = paper.getContext('2d', { alpha: false })!;
    paper.width = w; paper.height = h;
    on.scale(dense, dense);
    look.ground(new Brush(on, looks, ink), innerWidth, innerHeight, picture && frame);
    back = { key, paper };
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Every picture begins with the same pen: round ends and corners that the last one has left behind would change the lines of this one
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  ctx.drawImage(back.paper, 0, 0);
  if (!picture) {
    const brush = new Brush(ctx, looks, ink);
    ctx.setTransform(dense, 0, 0, dense, 0, 0);
    look.home?.(brush, innerWidth, innerHeight, seconds);
    for (const at of shown) comet(brush, at, dense, seconds);
    return;
  }
  ctx.setTransform(frame.scale * dense, 0, 0, frame.scale * dense, frame.left * dense, frame.top * dense);
  ctx.save();
  // What is in the sky ends at its line, also where that gives way. Swinging back it covers nothing.
  /** In the dark what lies still comes first, then the cover, and above it whoever plays and all that is hostile */
  const sky = (p: Picture, by: { x: number; y: number } = { x: 0, y: 0 }): void => {
    const { voyage } = p;
    if (!voyage?.dark) { look.sky(brush, p, frame, spheres); return; }
    look.sky(brush, { ...p, stars: [], leaving: [], spheres: [], ready: false }, frame, spheres);
    ctx.save(); ctx.translate(-by.x, -by.y); darkness(brush, voyage, frame.width, frame.height, frame.scale * Math.min(dense, 1.5)); ctx.restore();
    look.sky(brush, { ...p, planets: p.stars.length ? p.planets.slice(0, 1) : [], mouths: [], rings: [], waves: [] }, frame, spheres);
  };
  const inside = new Wall(frame, picture.walls.filter((w) => w.deep > 0)), brush = new Brush(ctx, looks, ink);
  inside.trace(ctx, 0); ctx.clip();
  // From level to level both skies are there, each so far beside its place
  const { slide = null, before = null } = picture.voyage ?? {}, beside = (at: { x: number; y: number; opacity: number }, paint: () => void): void => { ctx.save(); ctx.translate(at.x, at.y); brush.faint(at.opacity, paint); ctx.restore(); };
  const ground = (p: Picture): void => {
    look.fields(brush, p);
    if (!p.voyage) return;
    const { voyage, time } = p;
    slings(brush, voyage, time); flares(brush, voyage); wheels(brush, voyage); beams(brush, voyage); walls(brush, voyage); bars(brush, voyage); beats(brush, voyage); marks(brush, voyage, time); cushions(brush, voyage); grates(brush, voyage); loose(brush, voyage); barrier(brush, voyage); lock(brush, voyage); door(brush, voyage, time); beacon(brush, voyage, time); watch(brush, voyage, time); star(brush, voyage, time); goal(brush, voyage, time); fragments(brush, voyage, time); colossus(brush, voyage, time); closing(brush, voyage, frame.width, frame.height);
  };
  if (before) beside(before, () => ground(before.picture));
  if (slide) beside(slide, () => ground(picture)); else ground(picture);
  ctx.restore();
  ctx.setTransform(dense, 0, 0, dense, 0, 0);
  if (edge) look.margin(brush, edge);
  ctx.setTransform(frame.scale * dense, 0, 0, frame.scale * dense, frame.left * dense, frame.top * dense);
  ctx.save();
  inside.trace(ctx, 0); ctx.clip();
  if (before) beside(before, () => { sky(before.picture); if (before.picture.voyage) arrival(brush, before.picture.voyage, frame.width); });
  if (slide) { beside(slide, () => sky({ ...picture, stars: [], leaving: [] }, slide)); beside({ ...slide, opacity: 1 }, () => look.sky(brush, { ...picture, planets: [], spheres: [], mouths: [], rings: [], waves: [] }, frame, spheres)); } else sky(picture);
  if (picture.voyage) arrival(brush, picture.voyage, frame.width);
  ctx.restore();
  // The cover lies over the sign of the menu as well, and that is always there
  if (edge && picture.voyage?.dark) { ctx.setTransform(dense, 0, 0, dense, 0, 0); look.margin(brush, edge); ctx.setTransform(frame.scale * dense, 0, 0, frame.scale * dense, frame.left * dense, frame.top * dense); }
  look.wall(brush, new Wall(frame, picture.walls));
  if (!glory) return;
  ctx.setTransform(dense, 0, 0, dense, 0, 0);
  triumph(brush, glory, look);
}
