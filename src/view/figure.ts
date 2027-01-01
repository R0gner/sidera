/**
 * What one plays: a comet. Its head is the same for everybody and exactly as large as what touches, its tail everybody chooses for
 * themselves. All of it is painted here and nowhere else. Nothing is remembered here: what it needs says the scene.
 */
import { DASH, RATE } from '../sim/index.ts';
import { TURN, type Brush } from './brush.ts';
import { burning, COMET, FIRE, lighter } from './look.ts';
import type { SeenStar } from './scene.ts';
import { sign } from './signs.ts';

/** Seconds until a dash has become bright and dark again */
const BRIGHT = 0.08, FADES = 0.3;

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const within = (t: number): number => Math.min(1, Math.max(0, t));
/** Begins and arrives slowly */
const ease = (t: number): number => within(t) ** 2 * (3 - 2 * within(t));
const wave = (time: number, often: number, shift: number): number => Math.sin(TURN * time * often + shift);
/** Always the same number from 0 to 1 for the same two */
const fixed = (a: number, b: number): number => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** How bright it is from a dash, 0 to 1 */
const lightOf = ({ dash, dashed, ready }: SeenStar): number => ease(dashed / BRIGHT) * (dash ? 1 : 1 - ease((ready * DASH.rest) / RATE / FADES));
/** How long the tail is. It grows in a dash, is short after it, and grows again until the next one is ready. */
function longOf({ dash, dashed, ready }: SeenStar): number {
  const { short, full, dash: most } = COMET.long, top = mix(full, most, ease((dashed * RATE) / DASH.steps));
  return dash ? top : mix(top, mix(short, full, ready), ease((ready * DASH.rest) / RATE / FADES));
}

/** The way behind the head in equal parts. u: 0 at the head, 1 at the end of the tail. */
interface Way {
  long: number; light: number; time: number; place: number; color: string; pale: string;
  /** A place on it, or so far beside it */
  at(u: number, beside?: number): [number, number];
  /** Places of the steps that lie in it: which step, and where on the way */
  steps: { step: number; u: number }[];
}
const PARTS = 24;
function wayOf(b: Brush, star: SeenStar): Way | null {
  const { trail, time, place } = star, last = trail.length - 1, far = [0], color = b.color(place);
  for (let i = last; i > 0; i--) far.push(far[far.length - 1]! + Math.hypot(trail[i]!.x - trail[i - 1]!.x, trail[i]!.y - trail[i - 1]!.y));
  // Not longer than what it has flown: at the beginning of a round it grows out of the head
  const long = Math.min(longOf(star), far[last] ?? 0);
  if (long < 0.2) return null;
  const line: [number, number, number, number][] = [];
  for (let i = 0, k = 1; i <= PARTS; i++) {
    const s = (long * i) / PARTS;
    while (k < last && far[k]! < s) k++;
    const from = trail[last - k + 1]!, to = trail[last - k]!, part = within((s - far[k - 1]!) / (far[k]! - far[k - 1]! || 1));
    line.push([mix(from.x, to.x, part), mix(from.y, to.y, part), 0, 0]);
  }
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)]!, c = line[Math.min(PARTS, i + 1)]!, l = Math.hypot(a[0] - c[0], a[1] - c[1]), before = line[i - 1];
    // Where it has turned right round there is no direction, so it keeps the one before
    const way = l > 1e-4 ? [(c[1] - a[1]) / l, (a[0] - c[0]) / l] as const : before ? [before[2], before[3]] as const : null;
    if (way) { p[2] = way[0]; p[3] = way[1]; }
  });
  return {
    long, light: lightOf(star), time, place, color, pale: lighter(color, 0.8),
    at(u, beside = 0) {
      const k = within(u) * PARTS, i = Math.min(PARTS - 1, Math.floor(k)), a = line[i]!, c = line[i + 1]!, p = k - i;
      return [mix(a[0], c[0], p) + mix(a[2], c[2], p) * beside, mix(a[1], c[1], p) + mix(a[3], c[3], p) * beside];
    },
    steps: far.slice(1).map((s, i) => ({ step: Math.floor(time * RATE + 1e-6) - i, u: s / long })).filter(({ u }) => u < 1),
  };
}

/** An area along the way, so much of it. half: how wide to each side, beside: how far its middle is from the way. */
function area(b: Brush, way: Way, part: number, color: string, opacity: number, half: (u: number) => number, beside: (u: number) => number = () => 0, corners = 14): void {
  const { ctx } = b;
  b.faint(opacity, () => {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i <= corners; i++) { const u = i / corners; ctx.lineTo(...way.at(u * part, beside(u) - half(u))); }
    for (let i = corners; i >= 0; i--) { const u = i / corners; ctx.lineTo(...way.at(u * part, beside(u) + half(u))); }
    ctx.fill();
  });
}
/** A flame: on both sides licks that lean backwards, end in a point and wander to the end of the tail */
function flame(b: Brush, way: Way, part: number, wide: number, count: number, shift: number, color: string, opacity: number): void {
  const { ctx } = b, at = (u: number, beside: number): [number, number] => way.at(Math.max(0, u) * part, beside), narrow = (u: number): number => wide * within(1 - u) ** 0.8;
  b.faint(opacity, () => {
    ctx.fillStyle = color; ctx.beginPath();
    for (const side of [-1, 1]) {
      const wandered = way.time * 1.75 + shift + way.place * 0.37 + (side > 0 ? 0.5 : 0), turns = Math.floor(wandered);
      let end = 0, dip = wide * 0.85;
      ctx.moveTo(...at(0, 0)); ctx.lineTo(...at(0, side * dip));
      for (let k = -1; k < count; k++) {
        const tip = (k + wandered - turns + 0.45) / count, size = 1 + 0.14 * wave(way.time, 1.375, (k - turns) * 1.346 + side + shift);
        if (tip >= 1) break;
        ctx.quadraticCurveTo(...at(tip - 0.5 / count, side * narrow(tip - 0.5 / count) * 0.95), ...at(tip, side * narrow(tip) * 1.1 * size));
        end = tip - 0.4 / count; dip = narrow(end) * 0.55;
        ctx.quadraticCurveTo(...at(end + 0.04 / count, side * narrow(tip) * 0.66), ...at(end, side * dip));
      }
      ctx.quadraticCurveTo(...at((end + 1) / 2, side * dip * 0.9), ...at(1, 0));
      for (const u of [0.75, 0.5, 0.25]) ctx.lineTo(...at(u, 0));
      ctx.closePath();
    }
    ctx.fill();
  });
}

/** All of them as long and about as wide as the others, and so transparent that a sphere can be read through them */
export const TAILS = {
  /** Four layers, light next to the head */
  light(b, way) {
    const { color, pale, light } = way;
    area(b, way, 1, color, 0.3 + 0.1 * light, (u) => 1.45 * (1 - u ** 1.1));
    area(b, way, 0.82, color, 0.34 + 0.1 * light, (u) => 1.12 * (1 - u ** 1.2));
    area(b, way, 0.6, lighter(color, 0.5), 0.3 + 0.1 * light, (u) => 0.82 * (1 - u ** 1.4));
    area(b, way, 0.42 + 0.25 * light, pale, 0.36 + 0.14 * light, (u) => 0.48 * (1 - u ** 1.6));
  },
  /** Three shades with edges that lick */
  flames(b, way) {
    const { color, pale, light } = way, part = 0.95 + 0.05 * wave(way.time, 2.125, way.place);
    flame(b, way, part, 1.45, 3, 0, color, 0.36 + 0.1 * light);
    flame(b, way, part * 0.8, 1.15, 2.6, 0.35, color, 0.48 + 0.1 * light);
    flame(b, way, part * (0.52 + 0.2 * light), 0.72, 2, 0.7, pale, 0.45 + 0.12 * light);
  },
  /** Narrow and bright, and sparks that come loose, stay where they are and go out */
  sparks(b, way) {
    const { color, pale, light } = way;
    area(b, way, 1, color, 0.4 + 0.12 * light, (u) => 0.9 * (1 - u ** 0.8));
    area(b, way, 0.85, pale, 0.5 + 0.12 * light, (u) => 0.45 * (1 - u));
    for (const { step, u } of way.steps) {
      if (step % 2) continue;
      const [x, y] = way.at(u, (fixed(step, way.place) * 2 - 1) * (0.55 + 0.9 * u));
      b.faint(Math.min(0.9, (1 - u) * 2.2) * ease(u * 5), () => b.disc(x, y, (0.2 + 0.2 * fixed(step, way.place + 9)) * (1 - 0.5 * u), fixed(step, way.place + 18) < 0.5 ? pale : color));
    }
  },
  /** The fan of old prints, as narrow as the others: fine strokes, the ones in the middle longer */
  engraving(b, way) {
    const { ctx } = b, { color, pale, light } = way, strokes = 11;
    area(b, way, 0.85, color, 0.16 + 0.08 * light, (u) => (1 + 0.3 * u) * Math.sqrt(1 - u ** 4));
    ctx.lineCap = 'round';
    for (const [which, ink, width] of [[0, color, 0.15], [1, pale, 0.1]] as const) b.faint(0.8 + 0.1 * light, () => {
      ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.beginPath();
      for (let i = which; i < strokes; i += 2) {
        const across = (i / (strokes - 1)) * 2 - 1, long = (1 - 0.4 * Math.abs(across) ** 1.6) * (which ? 0.82 : 1);
        for (let n = 0; n <= 6; n++) { const to = way.at((n / 6) * long, across * mix(0.95, 1.45, n / 6)); if (n) ctx.lineTo(...to); else ctx.moveTo(...to); }
      }
      ctx.stroke();
    });
  },
  /** Fire in the colour of whoever it is, dark at its edge and nearly white inside: balls of it that get smaller, each shade one area */
  fire(b, way) {
    const { ctx } = b, { color, light, time } = way;
    for (const [shade, part, size, balls, opacity] of [[0, 1, 1.3, 11, 0.5], [1, 0.8, 1.05, 10, 0.5], [2, 0.56 + 0.16 * light, 0.75, 8, 0.5]] as const) b.faint(opacity + 0.03 * light, () => {
      ctx.fillStyle = burning(color, FIRE[shade]); ctx.beginPath();
      for (let i = 0; i < balls; i++) {
        const u = 0.07 + (0.93 * i) / (balls - 1), r = size * within(1 - u) ** 0.75 * (1 + 0.14 * Math.sin(i * 2.3 + shade * 2)) + 0.1;
        const [x, y] = way.at(u * part, (0.08 + 0.5 * u) * wave(time, 1.875 + (i % 3) * 0.25, i * 2.1 + shade * 2 + way.place));
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TURN);
      }
      ctx.fill();
    });
  },
  /** Two strands that wind around each other */
  ribbon(b, way) {
    const { color, pale, light, long, time, place } = way, turned = (u: number): number => TURN * ((u * long) / 5.2 - time * 0.75 + place * 0.13);
    const strand = (shift: number, ink: string, opacity: number): void => area(b, way, 1, ink, opacity, (u) => (0.2 + 0.24 * Math.abs(Math.cos(turned(u) + shift))) * (1 - u) ** 0.6, (u) => 1.05 * (1 - u) ** 0.55 * Math.sin(turned(u) + shift), 30);
    strand(0, color, 0.72 + 0.1 * light);
    strand(TURN / 2, pale, 0.62 + 0.12 * light);
  },
  /** A figure of the sky: small fixed stars that get smaller, joined by a fine line */
  stars(b, way) {
    const { color, pale, light, time } = way, count = 5, spots = Array.from({ length: count }, (_, i) => { const u = 0.3 + (0.7 * i) / (count - 1); return way.at(u, (i % 2 ? 0.62 : -0.62) * (1 - 0.35 * u)); });
    area(b, way, 1, color, 0.2 + 0.12 * light, (u) => 1.1 * (1 - u));
    b.faint(0.6 + 0.2 * light, () => b.line([way.at(0), ...spots], pale, 0.14));
    spots.forEach(([x, y], i) => b.faint(0.85, () => b.star(x, y, time * (i % 2 ? 0.8 : -0.8) + i, 6, 0.36 - 0.045 * i, 0.84 - 0.1 * i, i % 2 ? pale : color, 0.05)));
  },
  /** Thin hoops as of an armillary sphere, seen from the side, that stay behind and get smaller */
  hoops(b, way) {
    const { ctx } = b, { color, pale, light, time } = way, count = 7, gone = (time * 1.5) % 1;
    area(b, way, 1, color, 0.18 + 0.1 * light, (u) => 0.5 * (1 - u));
    for (let i = 0; i < count; i++) {
      const u = (i + gone) / count, [x, y] = way.at(u), [ax, ay] = way.at(u, 1), size = 1.4 * (1 - u) ** 0.6;
      b.faint((0.75 + 0.15 * light) * Math.min(1, (1 - u) * 3), () => {
        ctx.strokeStyle = i % 2 === Math.floor(time * 1.5) % 2 ? pale : color; ctx.lineWidth = 0.24; ctx.beginPath();
        ctx.ellipse(x, y, size, size * 0.34, Math.atan2(ay - y, ax - x), 0, TURN); ctx.stroke();
      });
    }
  },
} as const satisfies Record<string, (b: Brush, way: Way) => void>;
export type Tail = keyof typeof TAILS;
/** In the order in which one goes through them */
export const TAIL_NAMES = Object.keys(TAILS) as Tail[];

/** Behind the heads: its way */
export function wake(b: Brush, star: SeenStar): void {
  if (!star.grown) return;
  const way = wayOf(b, star);
  if (way) b.faint(star.grown, () => TAILS[b.tail(star.place)](b, way));
}
/** Above everything else. The disc is exactly what touches, the line lies around it. */
export function figure(b: Brush, star: SeenStar): void {
  const { x, y, told } = star, { head, rim, edge } = COMET, size = (star.sunk ? 0 : 0.6) + (star.sunk ? 1 : 0.4) * star.grown, color = b.color(star.place), light = lightOf(star);
  // A press that did nothing was heard: the rim becomes wider for a moment
  const wide = rim * (1 + star.heard) * size;
  b.faint(star.grown, () => {
    b.disc(x, y, (head + edge) * size, b.ink.dark);
    b.disc(x, y, head * size, lighter(color, Math.round(light * 10) * 0.042));
    b.ring(x, y, head * size - wide / 2, lighter(color, 0.8), wide);
    sign(b, b.sign(star.place), x, y, head * size, star.turn);
  });
  // Nobody can put it out yet
  if (star.safe) b.faint(0.9 * Math.min(1, star.safe * 2), () => b.ring(x, y, 2.3, b.ink.print, 0.22));
  // The next dash is ready: a circle goes out from it, as from a drop
  if (star.in && told < 1) b.faint(0.8 * (1 - told), () => b.ring(x, y, 1.7 + 2.2 * ease(told), color, 0.25));
}
/** A comet that flies on the spot, for the first page: nothing else has to be there. turn: where it flies to. */
export function onTheSpot(place: number, x: number, y: number, turn: number, time: number): SeenStar {
  const step = COMET.long.full / 15, part = time * RATE - Math.floor(time * RATE + 1e-6);
  const back = (s: number): { x: number; y: number } => ({ x: x - Math.cos(turn) * s * step, y: y - Math.sin(turn) * s * step });
  return { place, x, y, turn, time, grown: 1, dash: false, in: true, ready: 1, won: 0, sunk: false, heard: 0, dashed: 0, told: 1, trail: [...Array.from({ length: 19 }, (_, i) => back(18 - i + part)), back(0)] };
}
