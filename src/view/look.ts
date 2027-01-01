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
  dark: '#12233f', hole: '#03060c', bright: '#ffffff',
  /** A ring that is not open yet */
  asleep: '#8294ae',
  /** The two ends of a wormhole, always in this order. No player has these: theirs are softer. */
  green: '#46d67c', orange: '#ff7d2e',
  ink: '#f3ebd3', quiet: '#b8c3d6', line: '#5f7596', lit: '#e9c56c',
} as const;
export type Ink = Record<keyof typeof INK, string>;

/** What the game can look like, in the order of the design lab. The first one is as it is above, src/view/looks.ts has what belongs to each. */
export const DESIGNS = ['chart', 'ship', 'poster', 'glow'] as const;
export type Design = (typeof DESIGNS)[number];
/** The same words for the others: print is always what is free, gold what one wants to reach, and night lies behind everything one reads */
export const INKS: Record<Design, Ink> = {
  chart: INK,
  ship: { night: '#05070d', field: '#0d1728', print: '#f4f6fb', gold: '#ffcf7d', dark: '#04060b', hole: '#000000', bright: '#ffffff', asleep: '#8b95a8', green: '#3fe07f', orange: '#ff7422', ink: '#eef2fa', quiet: '#a8b4c8', line: '#4b5a74', lit: '#ffcf7d' },
  poster: { night: '#201a2b', field: '#33293f', print: '#fffaf0', gold: '#f9bd4f', dark: '#17121f', hole: '#000000', bright: '#ffffff', asleep: '#8d8496', green: '#35c76f', orange: '#f86a1f', ink: '#fbf1dc', quiet: '#c3b8cb', line: '#6c5f7e', lit: '#f9bd4f' },
  glow: { night: '#050a10', field: '#0b1c28', print: '#ffffff', gold: '#ffd88f', dark: '#04080d', hole: '#000000', bright: '#ffffff', asleep: '#7f93a0', green: '#3df08c', orange: '#ff7a2a', ink: '#eaf3f7', quiet: '#9fb5c2', line: '#40586a', lit: '#ffd88f' },
};

/** Bodies of the spaceship as long as their surface is not there: towards the light, and away from it */
export const PLAIN = { moon: ['#a3a09a', '#141414'], earth: ['#4b8fd0', '#050c1a'], jupiter: ['#d9b590', '#1c130c'], saturn: ['#e2c795', '#1d170d'], mars: ['#cf7546', '#1c0d07'], neptune: ['#6699dd', '#080f24'], sun: ['#ffc14a', '#f58a1e'] } as const;

/** The typefaces to choose from, src/ui/fonts/README.md: for everything one reads, for titles, and how heavy those are */
export const FACES = {
  jost: { font: 'Jost, sans-serif', head: 'Jost, sans-serif', heavy: 600 },
  baloo: { font: '"Baloo 2", sans-serif', head: '"Baloo 2", sans-serif', heavy: 700 },
  oxanium: { font: 'Oxanium, sans-serif', head: 'Oxanium, sans-serif', heavy: 600 },
  fell: { font: 'Alegreya, serif', head: 'Fell, Alegreya, serif', heavy: 400 },
} as const;
export type Face = keyof typeof FACES;
export const FACE_IDS = Object.keys(FACES) as readonly Face[];
/** What is painted has the letters of the pages: dress() in src/ui/dom.ts says which */
export const letters: { font: string } = { font: FACES.jost.font };

/** By place. Whoever cannot tell two of them apart has the tails. */
export const COLORS: readonly string[] = ['#e5644a', '#7cc3ea', '#f5d256', '#35b39b', '#ef9a45', '#b497e0', '#f3b0c3', '#b5d65c'];

/** Parts of the sky, which is about 160 wide */
export const SIZES = {
  /** As thin as the lines on a planet */
  line: 0.12,
  trail: 20, name: 4,
} as const;

/** What one plays. head: exactly what touches. rim, edge: the light line in it, and the dark one around it. long: of every tail, right after a dash, in flight and in a dash. wide: to each side. */
export const COMET = { head: STAR.size, rim: 0.17, edge: SIZES.line, wide: 1.5, long: { short: 3.5, full: 7.6, dash: 14.5 } } as const;
/** Real fire, whatever the colour of the player is */
/* how much darker, then less than nothing: how much lighter */
export const FIRE = [0.38, 0, -0.62] as const;

/** Seconds. Calm: everything fades and grows, nothing flashes or shakes. */
export const TIMES = { gone: 0.9, taken: 0.8, used: 0.9, fades: 2, ebbs: 0.4, won: 1.4, heard: 0.5, wobbles: 0.6, told: 0.6, /** Into a wormhole, out of it, and until it is calm again */ passes: 0.3, comes: 0.2, stirs: 0.9 } as const;

/** How a planet answers when a player hits it: how deep it is pressed in, as a length, so that the giants hardly move. At most by all of them, and how often it swings in a second. */
export const DENT = { deep: 0.5, most: 0.4, swings: 3.4 } as const;

/**
 * The line around the sky: its inner side is exactly where one bounces off, and it gives way there. room: outside of the sky, for the line and how far it
 * gives way. light, hard: how deep by only touching it, and by flying straight into it on top. A dash goes deeper, so many times. most: in all. wide: to each side of the place.
 */
export const WALL = { room: 1.6, light: 0.2, hard: 0.4, dash: 1.9, most: 0.75, wide: 7 } as const;

const made = new Map<string, string>();
/** A colour with so much of the light ink of the chart in it */
export const lighter = (color: string, part: number): string => blended(color, INK.ink, part);
/** A shade of somebody's fire */
export const burning = (color: string, shade: (typeof FIRE)[number]): string => (shade < 0 ? blended(color, INK.bright, -shade) : blended(color, INK.hole, shade));
function blended(color: string, other: string, part: number): string {
  const key = `${color} ${other} ${part.toFixed(2)}`, known = made.get(key);
  if (known) return known;
  const of = (hex: string, i: number): number => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16), mixed = `rgb(${[0, 1, 2].map((i) => Math.round(of(color, i) + (of(other, i) - of(color, i)) * part)).join(' ')})`;
  made.set(key, mixed);
  return mixed;
}
