import { STAR } from '../sim/index.ts';

/**
 * All colours and sizes of the picture, and nowhere else: a chart of the sky from the 17th century, white and gold, printed on deep blue
 * paper and coloured by hand. The pages get the colours as variables, --ink for INK.ink.
 */
export const INK = {
  /** The paper, and where a field is */
  night: '#1a3157', field: '#21406d',
  /** What is printed, and what is gilded */
  print: '#ece2c6', gold: '#d9b35c',
  /** Lines on what is light */
  dark: '#12233f', hole: '#0a1527', bright: '#ffffff',
  /** A ring that is not open yet */
  asleep: '#8294ae',
  ink: '#f3ebd3', quiet: '#b8c3d6', line: '#5f7596', lit: '#e9c56c',
} as const;

/** As in src/ui/style.css */
export const FONT = 'Alegreya, serif', HEAD = 'Fell, Alegreya, serif';

/** By place. Whoever cannot tell two of them apart has the tails. */
export const COLORS: readonly string[] = ['#e5644a', '#7cc3ea', '#f5d256', '#35b39b', '#ef9a45', '#b497e0', '#f3b0c3', '#b5d65c'];

/** Parts of the sky, which is about 160 wide */
export const SIZES = {
  /** A sphere is drawn so much larger than it is */
  more: 0.12,
  /** As thin as the lines on a planet */
  line: 0.12,
  trail: 20, name: 4,
} as const;

/** What one plays. head: exactly what touches. rim, edge: the light line in it, and the dark one around it. long: of every tail, right after a dash, in flight and in a dash. wide: to each side. */
export const COMET = { head: STAR.size, rim: 0.17, edge: SIZES.line, wide: 1.5, long: { short: 3.5, full: 7.6, dash: 14.5 } } as const;
/** Real fire, whatever the colour of the player is */
export const FIRE = ['#ee4a2c', '#ff9436', '#ffe066'] as const;

/** Seconds. Calm: everything fades and grows, nothing flashes or shakes. */
export const TIMES = { gone: 0.9, taken: 0.8, used: 0.9, fades: 2, ebbs: 0.4, won: 1.4, heard: 0.5, wobbles: 0.6, told: 0.6 } as const;

/** How a planet answers when a player hits it: how deep it is pressed in, as a length, so that the giants hardly move. At most by all of them, and how often it swings in a second. */
export const DENT = { deep: 0.5, most: 0.4, swings: 3.4 } as const;

const made = new Map<string, string>();
/** A colour with so much of the light ink of the chart in it */
export function lighter(color: string, part: number): string {
  const key = `${color} ${part.toFixed(2)}`, known = made.get(key);
  if (known) return known;
  const of = (hex: string, i: number): number => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16), mixed = `rgb(${[0, 1, 2].map((i) => Math.round(of(color, i) + (of(INK.ink, i) - of(color, i)) * part)).join(' ')})`;
  made.set(key, mixed);
  return mixed;
}
