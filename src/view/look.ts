/**
 * All colours and sizes of the picture, and nowhere else: a chart of the sky from the 17th century, white and gold, printed on deep blue
 * paper and coloured by hand. The pages get the colours as variables, --ink for INK.ink.
 */
export const INK = {
  /** The paper, and where a field is */
  night: '#1a3157', field: '#21406d',
  /** What is printed, and what is gilded */
  print: '#ece2c6', gold: '#d9b35c',
  /** Signs and outlines on a colour */
  dark: '#12233f', hole: '#0a1527', bright: '#ffffff',
  /** A sphere that is nobody's: light, and like no colour of a player */
  loose: '#8fa0bd',
  /** A ring that is not open yet */
  asleep: '#8294ae',
  ink: '#f3ebd3', quiet: '#b8c3d6', line: '#5f7596', lit: '#e9c56c',
} as const;

/** As in src/ui/style.css */
export const FONT = 'Alegreya, serif', HEAD = 'Fell, Alegreya, serif';

/** By place. Each is told apart by its sign as well, see signs.ts. */
export const COLORS: readonly string[] = ['#e5644a', '#7cc3ea', '#f5d256', '#35b39b', '#ef9a45', '#b497e0', '#f3b0c3', '#b5d65c'];

/** Parts of the sky, which is about 160 wide */
export const SIZES = {
  /** The points of a star and the corners between them. What touches is smaller, see STAR in the rules. */
  star: 2.3, inner: 1.35,
  /** A sphere is drawn so much larger than it is */
  more: 0.12, sphereSign: 1.9,
  /** Everything one can touch has a dark outline of this width, and nothing else has one */
  outline: 0.4,
  trail: 20, name: 4,
} as const;

/** Seconds. Calm: everything fades and grows, nothing flashes or shakes. */
export const TIMES = { gone: 0.9, taken: 0.8, used: 0.9, fades: 2, ebbs: 0.4, won: 1.4, heard: 0.5, wobbles: 0.6, answers: 0.55, pulse: 2 } as const;

/** How a planet answers: how deep it is pressed in, as a part of its size, by a figure and by a sphere, at most by all of them, and how often it swings in a second */
export const DENT = { star: 0.34, sphere: 0.07, most: 0.3, swings: 3.4 } as const;
