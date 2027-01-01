/** All colours and sizes of the picture, and nowhere else. The pages get them as variables, --ink for INK.ink. */
export const INK = {
  night: '#1b2a4d', sky: '#24375f', field: '#2d4473', edge: '#6f8bbd',
  planet: '#d8c49a', shade: '#b89d6c', hole: '#0c1324', ink: '#f7f0de', dark: '#16213d', panel: '#1b2a4d', quiet: '#b9c6e0', line: '#4c6494', lit: '#ffdf8a',
} as const;

/** As in src/ui/style.css */
export const FONT = 'Atkinson, system-ui, sans-serif';

/** By place. Each is told apart by its sign as well, see signs.ts. */
export const COLORS: readonly string[] = ['#ff6b57', '#57c7f2', '#ffd84d', '#62d08a', '#ffa23d', '#c39bff', '#ff9fcf', '#b7e04a'];

/** Parts of the sky, which is 160 wide */
export const SIZES = {
  /** The points of a star. What touches is smaller, see STAR in the rules. */
  star: 3.5, inner: 2.15, sign: 2.3,
  sphereSign: 1.95, line: 0.45, thin: 0.25,
  /** How long the line ahead is, and how far it begins from the star */
  aim: 13, gap: 4.4,
  /** Of the circle one would get, in turns */
  ghost: 0.22,
  trail: 20, name: 3.6,
} as const;

/** Seconds. Calm: everything fades and grows, nothing flashes or shakes. */
export const TIMES = { gone: 0.9, pulse: 1.1, heard: 0.5 } as const;
