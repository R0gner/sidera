/**
 * Sine, cosine and arc tangent that give the same last digit in every browser. The language leaves it open for Math.sin and its like,
 * and one digit is enough to make two devices see different fights. Only + - * / and Math.sqrt are used, which are exact by standard.
 * The polynomials are those of FreeBSD's msun (fdlibm, Copyright 1993 Sun Microsystems, free to use with this notice).
 * The rules use nothing else for this, a test looks for it.
 */
export const hypot = (x: number, y: number): number => Math.sqrt(x * x + y * y);

const HALF_1 = 1.57079632673412561417, HALF_2 = 6.07710050650619224932e-11;
/** Between -45 and 45 degrees */
function kernelSin(x: number): number {
  const z = x * x;
  return x + x * z * (-1.66666666666666324348e-1 + z * (8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10)))));
}
function kernelCos(x: number): number {
  const z = x * x;
  return 1 - (0.5 * z - z * z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 + z * -1.13596475577881948265e-11))))));
}
/** Quarters of a turn: which one, and what is left */
function turn(x: number, quarter: number): number {
  const n = Math.floor(x * (2 / Math.PI) + 0.5), rest = x - n * HALF_1 - n * HALF_2;
  switch ((((n + quarter) % 4) + 4) % 4) {
    case 0: return kernelSin(rest);
    case 1: return kernelCos(rest);
    case 2: return -kernelSin(rest);
    default: return -kernelCos(rest);
  }
}
/** For angles of some turns, not for millions */
export const sin = (x: number): number => turn(x, 0);
export const cos = (x: number): number => turn(x, 1);

const AT = [
  3.33333333333329318027e-1, -1.99999999998764832476e-1, 1.42857142725034663711e-1, -1.11111104054623557880e-1, 9.09088713343650656196e-2, -7.69187620504482999495e-2,
  6.66107313738753120669e-2, -5.83357013379057348645e-2, 4.97687799461593236017e-2, -3.65315727442169155270e-2, 1.62858201153657823623e-2,
] as const;
/** The angles 0, atan(0.5), 45 degrees, atan(1.5), 90 degrees, and the little that does not fit into their number */
const HIGH = [0, 4.63647609000806093515e-1, 7.85398163397448278999e-1, 9.82793723247329054082e-1, 1.57079632679489655800] as const;
const LOW = [0, 2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17] as const;
/** Not below 0 */
function part(x: number): [0 | 1 | 2 | 3 | 4, number] {
  if (x < 0.4375) return [0, x];
  if (x < 0.6875) return [1, (2 * x - 1) / (2 + x)];
  if (x < 1.1875) return [2, (x - 1) / (x + 1)];
  if (x < 2.4375) return [3, (x - 1.5) / (1 + 1.5 * x)];
  return [4, -1 / x];
}
export function atan(x: number): number {
  if (x < 0) return -atan(-x);
  if (x > 1e17) return HIGH[4];
  const [i, y] = part(x), z = y * y;
  let sum = 0;
  for (let k = AT.length - 1; k >= 0; k--) sum = AT[k]! + z * sum;
  return HIGH[i] - (y * z * sum - LOW[i] - y);
}
export function atan2(y: number, x: number): number {
  // Also for -0, as Math.atan2 has it: straight to the left it is half a turn or minus half a turn
  const below = y < 0 || Object.is(y, -0), left = x < 0 || Object.is(x, -0);
  if (y === 0) return left ? (below ? -Math.PI : Math.PI) : y;
  if (x === 0) return below ? -HIGH[4] : HIGH[4];
  const angle = atan(Math.abs(y / x)), upper = left ? Math.PI - (angle - 2 * LOW[4]) : angle;
  return below ? -upper : upper;
}
export const asin = (x: number): number => atan2(x, Math.sqrt(Math.max(0, 1 - x * x)));
/** base to the power of n, not below 0: exact for whole n, a straight line in between */
export function power(base: number, n: number): number {
  const whole = Math.floor(n);
  let much = 1;
  for (let i = 0; i < whole; i++) much *= base;
  return much * (1 - (1 - base) * (n - whole));
}
