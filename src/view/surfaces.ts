/**
 * Surfaces of suns, planets and moons, and lights with many shades: numbers of pixels, worked out once from noise. Nothing here knows a page or
 * a canvas, so a worker can do it (surfaces.worker.ts). All are generators that stop after every row: where there is no worker, src/view/globe.ts
 * goes on a little between two pictures. No images from elsewhere, and always the same.
 */
import { TURN } from './brush.ts';

export const RAD = Math.PI / 180;
export const within = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
export const ease = (from: number, to: number, v: number): number => { const t = within((v - from) / (to - from)); return t * t * (3 - 2 * t); };
type RGB = readonly [number, number, number];
type Bytes = Uint8ClampedArray<ArrayBuffer>;
/** over: a second layer, clouds or what boils. rise: how the ground rises to the right and downwards. */
export interface Surface { w: number; h: number; rgba: Bytes; over?: Bytes; rise?: Float32Array<ArrayBuffer> }
type Making = Generator<void, Surface, void>;

const HASH = (() => { const t = new Float32Array(4096); let s = 77; for (let i = 0; i < 4096; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; t[i] = s / 2 ** 32; } return t; })();
const at3 = (x: number, y: number, z: number): number => HASH[(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 7 & 4095]!;
/** Smooth noise in space, 0 to 1: on a ball it has no seam */
export function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a: number, b: number, t: number): number => a + (b - a) * t;
  return l(l(l(at3(i, j, k), at3(i + 1, j, k), u), l(at3(i, j + 1, k), at3(i + 1, j + 1, k), u), v), l(l(at3(i, j, k + 1), at3(i + 1, j, k + 1), u), l(at3(i, j + 1, k + 1), at3(i + 1, j + 1, k + 1), u), v), w);
}
export function cloudy(x: number, y: number, z: number, layers: number): number {
  let sum = 0, size = 0.5, all = 0;
  for (let i = 0; i < layers; i++) { sum += noise(x, y, z) * size; all += size; size *= 0.55; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; }
  return sum / all;
}
/** How far to the nearest of points strewn about, and how much further the next one is */
function cells(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = 9, b = 9;
  for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) for (let r = k - 1; r <= k + 1; r++) {
    const dx = p + at3(p, q, r) - x, dy = q + at3(p + 57, q, r) - y, dz = r + at3(p, q + 91, r) - z, d = dx * dx + dy * dy + dz * dz;
    if (d < a) { b = a; a = d; } else b = Math.min(b, d);
  }
  return Math.sqrt(b) - Math.sqrt(a);
}

/** The continents, degrees east and north: coarse, the coast gets its roughness from noise */
export const LANDS: readonly (readonly (readonly [number, number])[])[] = [
  // Africa
  [[-6, 35], [10, 37], [11, 33], [20, 31], [25, 32], [33, 31], [37, 22], [43, 12], [51, 12], [48, 5], [41, -3], [39, -8], [40, -15], [35, -20], [35, -25], [31, -30], [26, -34], [18, -34], [15, -27], [12, -17], [13, -8], [9, -1], [9, 4], [4, 6], [-4, 5], [-9, 5], [-13, 9], [-17, 14], [-17, 21], [-13, 27], [-9, 32]],
  // Europe and Asia
  [[-9, 37], [-9, 43], [-2, 43.5], [-1, 46], [-4, 48.5], [2, 51], [5, 53], [8, 54], [8, 57], [10, 58], [11, 54], [14, 54], [20, 55], [24, 57.5], [24, 59], [30, 60], [22, 60.5], [22, 63], [25, 65], [22, 66], [17, 62], [18, 60], [16, 57], [13, 55.5], [11, 59], [6, 58], [5, 62], [12, 67], [20, 70], [28, 71], [40, 67], [34, 66.5], [40, 64.5], [45, 68], [55, 68.5], [68, 69], [70, 73], [80, 73], [88, 75.5], [104, 77.5], [112, 74], [128, 73], [140, 72.5], [160, 70], [179, 69], [179, 65], [172, 60], [163, 60], [162, 56], [157, 51], [155, 57], [160, 61], [150, 59.5], [142, 59], [135, 54.5], [140, 52], [140, 47], [133, 43], [128, 40], [129, 36], [126, 35], [126, 38], [121, 39.5], [118, 39], [122, 37], [119, 35], [122, 31], [120, 26], [114, 22], [108, 21.5], [106, 19], [109, 13], [105, 9], [100, 13.5], [100, 8], [104, 1.5], [101, 3], [98, 9], [98, 16], [94, 17], [91, 22], [87, 21], [80, 15], [80, 11], [77.5, 8], [73, 16], [72, 21], [67, 24.5], [58, 25.5], [51, 28], [48, 30], [51, 25], [56, 26], [59, 22.5], [55, 17], [44, 12.5], [39, 21], [34, 28], [35, 33], [36, 36.5], [28, 36.5], [26, 40], [30, 41], [41, 41.5], [38, 45], [33, 45.5], [28, 44], [28, 41], [24, 40.5], [23, 37], [20, 40], [19, 42], [13, 45.5], [18, 40], [16, 38], [9, 44], [3, 43], [0, 39], [-5, 36]],
  // North America
  [[-168, 66], [-156, 71], [-140, 70], [-125, 70], [-110, 68], [-95, 69], [-85, 69], [-82, 67], [-94, 60], [-92, 57], [-82, 55], [-79, 51.5], [-78, 57], [-77, 62], [-70, 61], [-65, 59], [-56, 52.5], [-66, 50], [-65, 46], [-61, 46], [-70, 43], [-74, 40], [-76, 35], [-81, 31], [-80, 25.5], [-83, 29], [-90, 29.5], [-97, 27], [-97, 21], [-94, 18], [-90, 21], [-87, 21], [-89, 16], [-83, 15], [-83, 10], [-78, 9], [-80, 7.5], [-86, 11], [-95, 16], [-105, 20], [-110, 27], [-114, 31], [-110, 24], [-115, 29], [-118, 34], [-124, 40], [-124, 48], [-130, 54], [-140, 60], [-150, 60], [-160, 56], [-158, 59], [-166, 61], [-161, 64]],
  // South America
  [[-78, 8], [-72, 12], [-62, 10.5], [-52, 5], [-50, 0], [-44, -2.5], [-35, -6], [-39, -14], [-41, -22], [-48, -26], [-54, -34], [-58, -35], [-57, -38], [-65, -41], [-66, -46], [-69, -52], [-72, -54], [-75, -50], [-73, -42], [-73, -35], [-70, -25], [-70, -18], [-76, -14], [-81, -6], [-80, 0], [-77, 4]],
  // Australia, Greenland
  [[114, -22], [114, -34], [118, -35], [124, -33], [131, -31.5], [137, -35], [140, -38], [146, -39], [150, -37], [153, -30], [153, -25], [146, -19], [142, -11], [140, -17], [136, -12], [131, -12], [126, -14], [122, -18]],
  [[-45, 60], [-52, 65], [-54, 70], [-68, 76], [-60, 82], [-30, 83.5], [-18, 79], [-22, 72], [-25, 69], [-40, 65]],
  // Islands
  [[44, -16], [50, -15], [47, -25], [44, -24]], [[130, 32], [136, 34], [141, 36], [142, 43], [145, 43], [141, 45.5], [139, 38], [131, 34]], [[-5, 50], [1, 51.5], [-2, 55], [-3, 58.5], [-6, 57], [-3, 54], [-5, 52]], [[-24, 65], [-14, 65], [-18, 63.5]],
  [[109, 1], [117, 7], [118, 1], [115, -4], [110, -3]], [[95, 5.5], [106, -3], [105, -6], [100, -1]], [[131, -1], [141, -3], [150, -10], [142, -9], [138, -8]], [[173, -35], [178, -38], [174, -41.5], [167, -46.5], [172, -41]], [[-85, 73], [-62, 66], [-72, 63], [-78, 70]], [[-90, 76], [-64, 82], [-90, 82]], [[-118, 72], [-103, 69], [-105, 73]],
];
export const SOUTH: readonly (readonly [number, number])[] = Array.from({ length: 37 }, (_, i) => [-180 + i * 10, -70 + 4 * Math.sin(i * 1.7) + (i > 11 && i < 15 ? 6 : 0) - (i < 11 ? 6 : 0)] as const);

/** Of a map: degrees all the way round and from pole to pole */
export const MAP = { w: 640, h: 320 } as const;
const W = MAP.w, H = MAP.h;
type Shade = (lon: number, lat: number, x: number, y: number, z: number, i: number) => readonly [number, number, number, number?];
function* mapped(of: Shade, height?: Float32Array, strength = 1): Making {
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let j = 0, i = 0; j < H; j++) {
    const lat = (0.5 - (j + 0.5) / H) * Math.PI, c = Math.cos(lat), y = Math.sin(lat);
    for (let k = 0; k < W; k++, i++) { const lon = ((k + 0.5) / W - 0.5) * TURN, p = of(lon / RAD, lat / RAD, c * Math.sin(lon), y, c * Math.cos(lon), i); rgba[i * 4] = p[0]; rgba[i * 4 + 1] = p[1]; rgba[i * 4 + 2] = p[2]; rgba[i * 4 + 3] = p[3] ?? 0; }
    yield;
  }
  if (!height) return { w: W, h: H, rgba };
  const rise = new Float32Array(W * H * 2);
  for (let j = 1; j < H - 1; j++) {
    const c = Math.max(0.25, Math.cos((0.5 - (j + 0.5) / H) * Math.PI));
    for (let k = 0; k < W; k++) { const i = j * W + k; rise[i * 2] = ((height[j * W + ((k + 1) % W)]! - height[j * W + ((k + W - 1) % W)]!) * strength) / c; rise[i * 2 + 1] = (height[i + W]! - height[i - W]!) * strength; }
    yield;
  }
  return { w: W, h: H, rgba, rise };
}
/** A square, x and y go from -1 to 1. The last number is how much of it is there, 0 to 1. */
function* square(size: number, of: (x: number, y: number) => readonly [number, number, number, number]): Making {
  const rgba = new Uint8ClampedArray(size * size * 4);
  for (let j = 0, i = 0; j < size; j++) { for (let k = 0; k < size; k++, i += 4) { const p = of(((k + 0.5) / size) * 2 - 1, ((j + 0.5) / size) * 2 - 1); rgba[i] = p[0]; rgba[i + 1] = p[1]; rgba[i + 2] = p[2]; rgba[i + 3] = 255 * within(p[3]); } yield; }
  return { w: size, h: size, rgba };
}
const mixed = (a: RGB, b: RGB, t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Colours along a way from 0 to 1 */
const ramp = (stops: readonly (readonly [number, RGB])[], t: number): RGB => { for (let i = 1; i < stops.length; i++) if (t <= stops[i]![0]) { const a = stops[i - 1]!, b = stops[i]!; return mixed(a[1], b[1], within((t - a[0]) / (b[0] - a[0]))); } return stops[stops.length - 1]![1]; };
/** Degrees between two places, good enough for patches */
const away = (lon: number, lat: number, lon2: number, lat2: number): number => { const d = ((lon - lon2 + 540) % 360) - 180; return Math.hypot(d * Math.cos(((lat + lat2) / 2) * RAD), lat - lat2); };

function* earth(): Making {
  // Inside of a land or not, row by row
  const raw = new Float32Array(W * H);
  for (const land of LANDS) for (let j = 0; j < H; j++) {
    const lat = (0.5 - (j + 0.5) / H) * 180, cuts: number[] = [];
    land.forEach(([x1, y1], i) => { const [x2, y2] = land[(i + 1) % land.length]!; if (y1 > lat !== y2 > lat) cuts.push(((x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1)) / 360 + 0.5) * W); });
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) for (let k = Math.max(0, Math.ceil(cuts[i]! - 0.5)); k < Math.min(W, cuts[i + 1]! - 0.5); k++) raw[j * W + k] = 1;
  }
  yield;
  const soft = new Float32Array(W * H), turn = new Float32Array(W * H);
  // Blurred a little, so that noise can move the coast
  for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) { let s = 0; for (let d = -3; d <= 3; d++) s += raw[j * W + ((k + d + W) % W)]!; turn[j * W + k] = s / 7; }
  for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) { let s = 0; for (let d = -3; d <= 3; d++) s += turn[Math.min(H - 1, Math.max(0, j + d)) * W + k]!; soft[j * W + k] = s / 7; }
  const DRY: [number, number, number, number][] = [[2, 24, 24, 9], [24, 24, 16, 9], [46, 24, 13, 10], [62, 32, 12, 7], [62, 43, 16, 6], [90, 41, 20, 6], [131, -25, 14, 8], [-111, 33, 9, 8], [19, -24, 7, 8], [-69, -24, 4, 9], [-68, -42, 5, 8]];
  const map = yield* mapped((lon, lat, x, y, z, i) => {
    const rough = cloudy(x * 9, y * 9, z * 9, 4), fine = cloudy(x * 26 + 5, y * 26, z * 26, 3), ice = lat + (rough - 0.5) * 16;
    const land = soft[i]! + (rough - 0.5) * 0.55 + (fine - 0.5) * 0.25, south = -lat + (rough - 0.5) * 12 > 71;
    if (south || ice > 79) return [226, 236, 242, 40];
    if (land < 0.5) { const shelf = ease(0.12, 0.5, land), deep = mixed([7, 30, 74], [11, 48, 104], cloudy(x * 4, y * 4, z * 4, 3)); return [...mixed(deep, [34, 112, 150], shelf * 0.75), 255]; }
    let dry = 0; for (const [a, b, c1, d] of DRY) { const e = Math.hypot((lon - a) / c1, (lat - b) / d); dry = Math.max(dry, 1 - ease(0.6, 1.35, e + (rough - 0.5) * 1.2)); }
    const green = ramp([[0, [34, 82, 38]], [0.25, [52, 98, 44]], [0.42, [104, 122, 62]], [0.6, [72, 102, 54]], [0.78, [82, 98, 68]], [1, [140, 142, 126]]], within(Math.abs(lat) / 72 + (fine - 0.5) * 0.25));
    const ground = mixed(green, [202, 168, 112], dry), cold = lon > -75 && lon < -15 && lat > 59 ? 1 : ease(66, 76, ice), shade = 0.78 + 0.5 * fine;
    return [...mixed([ground[0] * shade, ground[1] * shade, ground[2] * shade], [236, 242, 246], cold), 0];
  });
  // Clouds: swept along the wind, in bands and whirls
  const over = new Uint8ClampedArray(W * H);
  yield* mapped((_lon, lat, x, y, z, i) => {
    const bend = cloudy(x * 2.2 + 9, y * 2.2, z * 2.2, 3) * 2.6, v = cloudy(x * 2.6 + bend, y * 6.5 + bend * 0.8, z * 2.6 - bend, 6), zone = 0.055 * Math.cos(lat * RAD * 6) + (Math.abs(lat) > 50 ? 0.03 : 0);
    over[i] = 255 * ease(0.52, 0.74, v + zone) * 0.95; return [0, 0, 0];
  });
  map.over = over;
  return map;
}
function* moon(): Making {
  const height = new Float32Array(W * H), light = new Float32Array(W * H); let s = 5;
  const next = (): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };
  const crater = (lon: number, lat: number, r: number, fresh: number): void => {
    const far = r * (fresh > 0.9 ? 7 : 2), c = Math.max(0.15, Math.cos(lat * RAD));
    for (let j = Math.max(0, Math.floor((0.5 - (lat + far) / 180) * H)); j < Math.min(H, (0.5 - (lat - far) / 180) * H); j++) for (let k = Math.floor(((lon - far / c) / 360 + 0.5) * W); k < ((lon + far / c) / 360 + 0.5) * W; k++) {
      const i = j * W + ((k % W) + W) % W, a = ((k + 0.5) / W - 0.5) * 360, b = (0.5 - (j + 0.5) / H) * 180, d = away(a, b, lon, lat) / r;
      height[i] = d < 1 ? height[i]! * 0.4 - 0.55 * r * (1 - d * d) + 0.35 * r * d ** 6 : height[i]! + 0.35 * r * Math.max(0, 2 - d) ** 3;
      if (fresh > 0.9 && d < 7) { const w = Math.atan2(b - lat, (a - lon) * c), ray = Math.max(0, noise(Math.cos(w) * 5 + lon, Math.sin(w) * 5, 3) - 0.42) * 2.2; light[i]! += (d < 1.3 ? 0.16 : ray * 0.3) * (1 - d / 7); }
    }
  };
  for (let i = 0; i < 420; i++) crater(next() * 360 - 180, Math.asin(next() * 2 - 1) / RAD, 1.3 + 7 * next() ** 5, 0);
  crater(-11, -43, 3.4, 1); crater(-20, 10, 3, 1); crater(-38, 8, 1.8, 1); crater(61, -9, 2.6, 1); crater(-9, 51, 3, 0);
  const SEAS = [[-16, 33, 17], [18, 28, 10.5], [31, 8, 13], [59, 17, 7.5], [51, -6, 9.5], [-17, -19, 11], [-39, -24, 7], [-55, 20, 19], [-45, -2, 13], [34, -16, 6], [-12, 56, 8], [14, 56, 7], [4, 4, 6], [148, 26, 7], [165, -35, 8]] as const;
  return yield* mapped((lon, lat, x, y, z, i) => {
    const rough = cloudy(x * 5, y * 5, z * 5, 4), fine = cloudy(x * 24, y * 24, z * 24, 3); let sea = 0;
    for (const [a, b, r] of SEAS) sea = Math.max(sea, 1 - ease(0.62, 1.25, away(lon, lat, a, b) / r + (rough - 0.5) * 1.5));
    height[i] = height[i]! * (1 - 0.72 * sea) + (fine - 0.5) * (1.6 - sea);
    const v = (152 + 70 * (rough - 0.5) + 44 * (fine - 0.5)) * (1 - 0.47 * sea) + light[i]! * 190;
    return [v * 1.01, v * 0.99, v * 0.95];
  }, height, 0.24);
}
function* mars(): Making {
  const height = new Float32Array(W * H);
  return yield* mapped((lon, lat, x, y, z, i) => {
    const rough = cloudy(x * 3 + 4, y * 4, z * 3, 5), fine = cloudy(x * 18, y * 18, z * 18, 3); height[i] = fine * 3 + rough * 3;
    const dark = ease(0.52, 0.66, rough + 0.09 * Math.cos((lat + 22) * RAD * 3)), cap = lat > 0 ? ease(74, 79, lat + (fine - 0.5) * 10) : ease(78, 82, -lat + (fine - 0.5) * 10);
    const valley = lon > -95 && lon < -38 ? 1 - ease(0.5, 2.4, Math.abs(lat + 9 + 3 * Math.sin(lon * 0.09) + (fine - 0.5) * 5)) : 0;
    const base = mixed([204, 112, 62], [116, 62, 44], dark * 0.85), v = 0.8 + 0.42 * fine - valley * 0.42;
    return mixed([base[0] * v, base[1] * v, base[2] * v], [240, 236, 230], cap);
  }, height, 0.16);
}
const JOVE = [[0, [118, 104, 98]], [0.16, [150, 130, 116]], [0.24, [204, 186, 160]], [0.3, [168, 128, 98]], [0.345, [226, 210, 184]], [0.395, [172, 104, 70]], [0.45, [150, 88, 60]], [0.475, [236, 224, 202]], [0.55, [240, 230, 210]], [0.575, [178, 112, 78]], [0.635, [158, 96, 66]], [0.66, [228, 212, 186]], [0.73, [206, 182, 152]], [0.77, [164, 130, 106]], [0.84, [186, 166, 146]], [1, [112, 100, 96]]] as const;
const jupiter = (): Making => mapped((lon, lat, x, y, z) => {
  const t = (90 - lat) / 180, spot = Math.hypot((lon - 10) / 13, (lat + 22) / 7.5), swirl = cloudy(x * 4, y * 22, z * 4, 4), fine = cloudy(x * 9 + swirl * 3, y * 40, z * 9, 3), push = Math.max(0, 1.7 - spot) * 0.016;
  const c = ramp(JOVE as unknown as readonly (readonly [number, RGB])[], within(t + (swirl - 0.5) * 0.045 - push)), v = 0.86 + 0.28 * fine;
  return mixed([c[0] * v, c[1] * v, c[2] * v], spot < 0.75 ? [190, 84, 54] : [236, 214, 186], spot < 0.75 ? 0.9 : Math.max(0, 1 - Math.abs(spot - 0.95) * 4) * 0.7);
});
const saturn = (): Making => mapped((_lon, lat, x, y, z) => { const t = lat / 90, v = 0.9 + 0.07 * Math.sin(t * 21) + 0.05 * Math.sin(t * 47 + 1) + 0.05 * (cloudy(x * 3, y * 26, z * 3, 3) - 0.5), c = mixed([232, 204, 150], [176, 152, 116], ease(0.35, 1, Math.abs(t))); return [c[0] * v, c[1] * v, c[2] * v]; });
const neptune = (): Making => mapped((lon, lat, x, y, z) => { const v = cloudy(x * 3, y * 12, z * 3, 4), c = mixed([46, 92, 190], [104, 160, 226], v), spot = 1 - ease(0.6, 1.1, Math.hypot((lon - 20) / 14, (lat + 20) / 8)); return mixed(c, [30, 58, 130], spot * 0.7); });
function* sun(): Making {
  const over = new Uint8ClampedArray(W * H), SPOTS = [[-22, 16, 5.5], [-12, 13, 3.2], [48, -19, 5], [57, -17, 2.6], [130, 21, 5], [-120, -14, 5.5], [-108, -12, 3]] as const;
  const map = yield* mapped((lon, lat, x, y, z, i) => {
    const big = cloudy(x * 3.2, y * 3.2, z * 3.2, 4), net = within(cells(x * 11, y * 11, z * 11) * 2.1), fine = within(cells(x * 22 + 3, y * 22, z * 22) * 2.2);
    over[i] = 255 * (0.35 * net + 0.65 * fine); let spot = 0, hot = 0;
    for (const [a, b, r] of SPOTS) { const d = away(lon, lat, a, b) / r + (big - 0.5) * 0.9; spot = Math.max(spot, 0.45 * (1 - ease(0.75, 1, d)) + 0.55 * (1 - ease(0.35, 0.55, d))); hot = Math.max(hot, 1 - ease(1, 3, d)); }
    return [255 * (0.45 * big + 0.28 * net + 0.27 * fine), 255 * spot, 255 * hot];
  });
  map.over = over;
  return map;
}

/** How far these reach, where the body itself has 1 */
export const REACH = { corona: 2.6, disk: 2.7, bent: 2, hoops: 2.25, ember: 2.4, thread: 2, sickle: 1.5 } as const;
const { corona: CORONA, disk: DISK, hoops: RINGS } = REACH;
const hoops = (): Making => square(420, (x, y) => {
  const d = Math.hypot(x, y) * RINGS, v = 0.72 + 0.28 * Math.sin(d * 31) * Math.sin(d * 13 + 1) + 0.2 * (noise(d * 38, 1, 1) - 0.5), gap = 1 - 0.94 * (ease(1.9, 1.925, d) - ease(1.965, 1.99, d));
  return [226 * v, 204 * v, 160 * v, (ease(1.22, 1.5, d) * 0.45 + ease(1.5, 1.54, d) * 0.47) * (1 - ease(2.19, 2.22, d)) * gap];
});
const disk = (): Making => square(460, (x, y) => {
  const d = Math.hypot(x, y) * DISK, a = Math.atan2(y, x) + 2.6 / d, c = Math.cos(a), s = Math.sin(a), v = 0.25 + 1.05 * cloudy(c * 2 + 5, s * 2, d * 9, 4) * (0.7 + 0.6 * noise(d * 16, 4, 4)), heat = within(1.5 - (d - 1.2) / 1.05), out = (1 - ease(1.5, DISK, d));
  return [255, 110 + 120 * heat, 40 + 150 * heat * heat, ease(1.24, 1.42, d) * out ** 1.1 * v];
});
const bent = (): Making => square(420, (u, v) => { const d = Math.hypot(u, v) * 2, a = Math.atan2(v, u), top = 0.42 + 0.4 * within(-Math.sin(a) + 0.25), side = 0.72 - 0.34 * Math.cos(a), grain = 0.72 + 0.5 * cloudy(d * 16, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 3); return [255, 150 + 70 * (1 - within((d - 1) / 0.5)), 84 + 90 * (1 - within((d - 1) / 0.35)), top * side * grain * (ease(1.05, 1.13, d) * (1 - ease(1.14, 1.62, d)) + 0.16 * (1 - ease(1, 2, d)))]; });
const dust = (): Making => square(300, (x, y) => { const u = x * 0.86 + y * 0.5, v = -x * 0.5 + y * 0.86, n = cloudy(u * 2.4 + 3, v * 5, 2, 5), band = Math.exp(-((v + 0.12 * Math.sin(u * 3)) ** 2) * 9); return [98 + 40 * n, 112 + 20 * n, 158, band * Math.max(0, n - 0.3) * 0.3]; });
const ember = (): Making => square(560, (u, v) => {
  const d = Math.hypot(u, v) * 2.4, soft1 = cloudy(u * 5 + 3, v * 5, 1, 3);
  if (d < 1) { const g = d ** 2.6, n = (soft1 - 0.5) * 0.3 * (1 - d * 0.6), v1 = within(0.34 + 0.66 * g + n); return [120 + 135 * v1, 44 + 166 * v1 ** 1.3, 10 + 108 * v1 ** 2.4, 1]; }
  const o = d - 1; return [255, 196 - 70 * within(o * 2), 104 - 74 * within(o * 2), (0.72 * Math.exp(-o * 16) + 0.34 * Math.exp(-o * 3.4)) * (1 - ease(0.35, 0.95, o))];
});
const thread = (): Making => square(360, (u, v) => { const d = Math.hypot(u, v) * 2, c = Math.cos(Math.atan2(v, u)), side = 0.28 + 0.72 * within(0.5 + 0.5 * c) ** 1.6, o = Math.abs(d - 1.035); return [255, 226 - 60 * within(o * 4), 190 - 110 * within(o * 4), side * (Math.exp(-o * 62) + (d > 1 ? 0.34 * Math.exp(-o * 5.5) : 0)) * (1 - ease(1.6, 2, d))]; });
const corona = (seed: number) => (): Making => square(420, (x, y) => {
  const d = Math.hypot(x, y) * CORONA, a = Math.atan2(y, x), c = Math.cos(a), s = Math.sin(a), rays = cloudy(c * 3.4 + seed, s * 3.4, d * 0.35 + seed, 4), thin = noise(c * 15, s * 15 + seed, d * 0.5), out = Math.max(0, d - 0.97);
  return [255, 190 - 62 * within(out), 92 - 70 * within(out), (0.5 * Math.exp(-out * 10) + Math.exp(-out * 3.1) * (rays * 0.62 + thin * 0.12 - 0.13)) * (1 - ease(1.15, 2, d)) * ease(0.9, 1, d)];
});
/** A dark ball with light from the left that only just reaches round it */
const sickle = (edge: RGB, deep: RGB, air: number, wide: number) => (): Making => square(400, (u, v) => {
  const d = Math.hypot(u, v) * 1.5, x = (u * 1.5) / Math.max(1, d), y = (v * 1.5) / Math.max(1, d), z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), c = d ? (u * 1.5) / d : 0;
  const l = -x * 0.97 - z * wide, lit1 = ease(-0.05, 0.85, l) ** 1.25, rim = (1 - z) ** 5 * (0.2 + 0.8 * within(0.45 - c * 0.75)), inside = 1 - ease(0.992, 1.008, d), out = Math.exp(-Math.max(0, d - 1) * 9) * within(0.38 - c * 0.72) ** 1.3 * air * (1 - ease(1.25, 1.5, d));
  const a = within(lit1 + rim * 0.7), mix = (i: 0 | 1 | 2): number => (3 + i * 2 + deep[i] * (0.16 + 0.8 * ease(0, 0.5, a))) * (1 - a) + (deep[i] + (edge[i] - deep[i]) * ease(0.1, 0.8, a)) * a;
  // The ball over its air, so that its edge stays smooth
  const all = inside + (1 - inside) * out || 1, over = (i: 0 | 1 | 2): number => (mix(i) * inside + (edge[i] * 0.6 + deep[i] * 0.4) * out * (1 - inside)) / all;
  return [over(0), over(1), over(2), inside + (1 - inside) * out];
});
const MAKE = {
  moon, earth, jupiter, saturn, mars, neptune, sun, hoops, disk, bent, dust, corona1: corona(1), corona8: corona(8), ember, thread,
  night_earth: sickle([226, 242, 255], [46, 118, 232], 0.85, 0.3), night_moon: sickle([244, 246, 250], [128, 136, 152], 0.1, 0.3), night_jupiter: sickle([255, 234, 204], [196, 134, 88], 0.22, 0.24),
  night_saturn: sickle([255, 240, 206], [206, 166, 98], 0.22, 0.28), night_mars: sickle([255, 206, 170], [206, 84, 44], 0.28, 0.32), night_neptune: sickle([214, 232, 255], [54, 92, 220], 0.5, 0.3),
} satisfies Record<string, () => Making>;
export type SurfaceName = keyof typeof MAKE;
export const SURFACE_NAMES = Object.keys(MAKE) as SurfaceName[];
export const surfaceOf = (name: SurfaceName): Making => MAKE[name]();
