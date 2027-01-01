/**
 * Keeps what src/view/surfaces.ts works out, and turns it into balls that are lit and turn. Surfaces are only made once a look asks for
 * them, one after the other in a worker, or without one in small pieces between two pictures. Until one is there its body is a plain ball,
 * and then it comes over that softly. Of all balls together only so many pixels are painted anew in one picture (MOST), so that no map is
 * too much for a phone: a ball that has hardly turned waits for the next one.
 */
import { TURN, type Brush } from './brush.ts';
import { PLAIN } from './look.ts';
import { ease, MAP, surfaceOf, within, type Surface, type SurfaceName } from './surfaces.ts';

/** Pixels of all balls in a picture, and the largest radius of one: larger ones are enlarged, they turn slowly and are soft */
const MOST = 26_000, LARGEST = 150;
/** Milliseconds: until a surface that has come is all there, and of each piece without a worker */
const COMES = 1400, PIECE = 3;
/** Pixels that the middle of a ball turns until it is painted anew */
const STEP = 0.3;

const there = new Map<SurfaceName, { surface: Surface; since: number; picture: HTMLCanvasElement | null }>(), waiting: SurfaceName[] = [];
let worker: Worker | null = null, broken = false, making: SurfaceName | null = null;

/** What is no ball is a picture at once, and not only when it is seen for the first time: that would be in the middle of a movement */
function came(name: SurfaceName, surface: Surface): void { there.set(name, { surface, since: performance.now(), picture: name in PLAIN ? null : pictureOf(surface) }); making = null; next(); }
function pictureOf({ w, h, rgba }: Surface): HTMLCanvasElement {
  const picture = document.createElement('canvas');
  picture.width = w; picture.height = h;
  picture.getContext('2d')!.putImageData(new ImageData(rgba, w, h), 0, 0);
  return picture;
}
/** Without a worker: a little, and then the page again */
function pieces(name: SurfaceName): void {
  const way = surfaceOf(name), piece = (): void => {
    const end = performance.now() + PIECE;
    for (let now = way.next(); ; now = way.next()) { if (now.done) { came(name, now.value); return; } if (performance.now() > end) break; }
    setTimeout(piece, 14);
  };
  setTimeout(piece, 14);
}
function next(): void {
  if (making) return;
  making = waiting.shift() ?? null;
  if (!making) return;
  const name = making;
  if (!broken && !worker) {
    try {
      worker = new Worker(new URL('./surfaces.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<{ name: SurfaceName; surface: Surface }>) => came(data.name, data.surface);
      worker.onerror = () => { worker?.terminate(); worker = null; broken = true; if (making) pieces(making); };
    } catch { broken = true; }
  }
  if (worker) worker.postMessage(name); else pieces(name);
}
/** What is seen right now comes before what might be needed later */
export function prepare(names: readonly SurfaceName[], first = false): void {
  for (const name of names) {
    if (there.has(name) || making === name) continue;
    const at = waiting.indexOf(name);
    if (at >= 0 && !first) continue;
    if (at >= 0) waiting.splice(at, 1);
    if (first) waiting.unshift(name); else waiting.push(name);
  }
  next();
}
/** How much of it has come, 0 to 1. Asks for it. */
export function partOf(name: SurfaceName): number {
  const it = there.get(name);
  if (!it) { prepare([name], true); return 0; }
  return ease(0, COMES, performance.now() - it.since);
}
export const isThere = (name: SurfaceName): boolean => there.has(name);

/** A light with its middle here, half as wide as `half`. Nothing as long as it has not come. */
export function put(b: Brush, name: SurfaceName, x: number, y: number, half: number, turn = 0, flat = 1): void {
  const part = partOf(name), it = there.get(name), { ctx } = b;
  if (!it || !part) return;
  const picture = (it.picture ??= pictureOf(it.surface));
  b.faint(part, () => { ctx.save(); ctx.translate(x, y); ctx.scale(1, flat); ctx.rotate(turn); ctx.drawImage(picture, -half, -half, half * 2, half * 2); ctx.restore(); });
}

/** For every pixel of a ball of this size: its place, its direction and where it looks on the map */
interface Ball { at: Int32Array; dir: Float32Array; u: Float32Array; v: Float32Array; cover: Float32Array; count: number }
const balls = new Map<string, Ball>();
function ballOf(r: number, roll: number, pitch: number): Ball {
  const key = `${r} ${roll.toFixed(3)} ${pitch}`, known = balls.get(key);
  if (known) return known;
  const n = r * 2 + 4, room = Math.ceil(Math.PI * (r + 1.5) ** 2) + n, cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const ball: Ball = { at: new Int32Array(room), dir: new Float32Array(room * 3), u: new Float32Array(room), v: new Float32Array(room), cover: new Float32Array(room), count: 0 };
  for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
    let x = (k + 0.5 - n / 2) / r, y = (j + 0.5 - n / 2) / r;
    const d = Math.hypot(x, y), cover = within((1 - d) * r + 0.5);
    if (!cover) continue;
    if (d > 0.999) { x *= 0.999 / d; y *= 0.999 / d; }
    const z = Math.sqrt(1 - x * x - y * y), a = x * cr + y * sr, up = x * sr - y * cr, high = up * cp + z * sp, deep = z * cp - up * sp, i = ball.count++;
    ball.at[i] = (j * n + k) * 4; ball.dir[i * 3] = x; ball.dir[i * 3 + 1] = y; ball.dir[i * 3 + 2] = z; ball.cover[i] = cover;
    ball.u[i] = (Math.atan2(a, deep) / TURN + 0.5) * MAP.w - 0.5; ball.v[i] = Math.min(MAP.h - 1.001, Math.max(0, (0.5 - Math.asin(high) / Math.PI) * MAP.h - 0.5));
  }
  if (balls.size > 32) balls.clear();
  balls.set(key, ball);
  return ball;
}

/** What stays as it is until it would look different. state: degrees it has turned, and where its light comes from. */
interface Kept { canvas: HTMLCanvasElement; turn: number; lx: number; ly: number }
const kept = new Map<string, Kept>();
let spent = 0;
/** Before every picture */
export function begin(): void { spent = 0; }
/** The canvas of a ball with the radius r in pixels, 2 pixels of room around it. paint is only called if it has to be painted anew. */
export function keep(id: string, r: number, turn: number, lx: number, ly: number, paint: (ctx: CanvasRenderingContext2D, size: number) => void): HTMLCanvasElement {
  const key = `${id} ${r}`, size = r * 2 + 4, old = kept.get(key), off = old ? Math.max((Math.abs(old.turn - turn) * r * TURN) / 360 / STEP, Math.hypot(old.lx - lx, old.ly - ly) * 50) : Infinity;
  if (old && (off < 1 || (spent > MOST && off < 8))) return old.canvas;
  if (!old && kept.size > 60) kept.clear();
  const canvas = old?.canvas ?? document.createElement('canvas');
  if (!old) canvas.width = canvas.height = size;
  spent += size * size;
  paint(canvas.getContext('2d')!, size);
  kept.set(key, { canvas, turn, lx, ly });
  return canvas;
}
/** The radius in pixels for one that is so large in the picture */
export const pixels = (r: number): number => Math.round(Math.min(LARGEST, Math.max(4, r)));
export const show = (b: Brush, canvas: HTMLCanvasElement, r: number, x: number, y: number, size: number): void => { const half = (size * (r + 2)) / r; b.ctx.drawImage(canvas, x - half, y - half, half * 2, half * 2); };

export type World = 'moon' | 'earth' | 'jupiter' | 'saturn' | 'mars' | 'neptune' | 'sun';
/** Its air at the edge: a colour, and how much of it */
const AIR: Partial<Record<World, readonly [number, number, number, number]>> = { earth: [110, 176, 255, 0.95], mars: [232, 168, 128, 0.35], jupiter: [230, 200, 170, 0.2], saturn: [240, 220, 180, 0.2], neptune: [130, 180, 255, 0.6] };


/** lx, ly: towards the light in the picture, 1 is all from the side. turn: in degrees, over: of its second layer. scale: pixels for 1. */
export interface Turned { turn: number; over: number; lx: number; ly: number; roll: number; pitch: number; scale: number }
export function globe(b: Brush, world: World, id: string, x: number, y: number, size: number, { turn, over, lx, ly, roll, pitch, scale }: Turned): void {
  const part = partOf(world);
  if (part < 1) { const g = b.ctx.createRadialGradient(x + lx * size * 0.45, y + ly * size * 0.45, 0, x + lx * size * 0.45, y + ly * size * 0.45, size * 1.5), [light, dark] = PLAIN[world]; g.addColorStop(0, light); g.addColorStop(world === 'sun' ? 1 : 0.95, dark); b.disc(x, y, size, g); }
  const it = there.get(world);
  if (!it || !part) return;
  const r = pixels(size * scale), canvas = keep(`${world} ${id}`, r, turn, lx, ly, (ctx, n) => {
    const data = ctx.createImageData(n, n);
    shade(world, it.surface, ballOf(r, roll, pitch), data.data, turn, over, lx * 0.86, ly * 0.86);
    ctx.putImageData(data, 0, 0);
  });
  b.faint(part, () => show(b, canvas, r, x, y, size));
}
function shade(world: World, { rgba, over: second, rise }: Surface, ball: Ball, out: Uint8ClampedArray, turn: number, over: number, lx: number, ly: number): void {
  // The less comes from the side, the more comes from in front
  const W = MAP.w, lz = 0.56 + 0.36 * (1 - Math.hypot(lx, ly)), moved = ((((turn / 360) % 1) + 1) % 1) * W + W, moved2 = ((((over / 360) % 1) + 1) % 1) * W + W, air = AIR[world], hl = Math.hypot(lx, ly, lz + 1), { at, dir, u, v, cover, count } = ball, isSun = world === 'sun', isEarth = world === 'earth';
  for (let i = 0; i < count; i++) {
    const o = at[i]!, nx = dir[i * 3]!, ny = dir[i * 3 + 1]!, nz = dir[i * 3 + 2]!, uf = u[i]! + moved, vf = v[i]!, u0 = uf | 0, v0 = vf | 0, fu = uf - u0, fv = vf - v0;
    // Of four pixels of the map the part in which this one lies
    const a = (v0 * W + (u0 % W)) * 4, c = (v0 * W + ((u0 + 1) % W)) * 4, d = a + W * 4, e = c + W * 4, wa = (1 - fu) * (1 - fv), wc = fu * (1 - fv), wd = (1 - fu) * fv, we = fu * fv;
    let red = rgba[a]! * wa + rgba[c]! * wc + rgba[d]! * wd + rgba[e]! * we, green = rgba[a + 1]! * wa + rgba[c + 1]! * wc + rgba[d + 1]! * wd + rgba[e + 1]! * we, blue = rgba[a + 2]! * wa + rgba[c + 2]! * wc + rgba[d + 2]! * wd + rgba[e + 2]! * we, top = 0;
    if (second) { const g = u[i]! + moved2, g0 = g | 0, f = g - g0, p = v0 * W + (g0 % W), q = v0 * W + ((g0 + 1) % W); top = ((second[p]! * (1 - f) + second[q]! * f) * (1 - fv) + (second[p + W]! * (1 - f) + second[q + W]! * f) * fv) / 255; }
    if (isSun) {
      // What boils is two nets that wander over each other. Darker and redder towards the edge.
      const heat = (0.34 + 0.66 * Math.sqrt(nz)) * (0.66 + 0.36 * (red / 255) + 0.2 * (top - 0.4) + 0.1 * (blue / 255) * (1.3 - nz)) * (1 - (0.62 * green) / 255);
      red = 150 + 105 * ease(0, 0.5, heat); green = 30 + 190 * ease(0.15, 1.02, heat); blue = 6 + 120 * ease(0.5, 1.1, heat);
    } else {
      let l = nx * lx + ny * ly + nz * lz;
      if (rise) { const p = (v0 * W + (u0 % W)) * 2; l -= (rise[p]! * lx + rise[p + 1]! * ly) * ease(-0.15, 0.25, l); }
      const dim = 0.035 + within(l * 1.18 + 0.06);
      if (isEarth) {
        // Seas shine, and clouds lie over everything
        const water = (rgba[a + 3]! * wa + rgba[c + 3]! * wc + rgba[d + 3]! * wd + rgba[e + 3]! * we) / 255, glint = water * (1 - top) * Math.max(0, (nx * lx + ny * ly + nz * (lz + 1)) / hl) ** 26 * 46, land = 1.16 * (1 - top);
        red = red * land + 250 * top + glint; green = green * land + 252 * top + glint; blue = blue * land + 255 * top + glint * 0.9;
      }
      red *= dim; green *= dim; blue *= dim;
      if (air) { const rim = (1 - nz) ** 2.6 * air[3] * (0.1 + 0.9 * within(l * 1.5 + 0.35)); red += (air[0] - red * 0.6) * rim; green += (air[1] - green * 0.6) * rim; blue += (air[2] - blue * 0.6) * rim; }
    }
    out[o] = red; out[o + 1] = green; out[o + 2] = blue; out[o + 3] = 255 * cover[i]!;
  }
}
