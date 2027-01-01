/**
 * The piece, written down: eight bars of 12/8 that always follow each other in the same way, in B minor above a D that never stops. D itself
 * only comes as the chord at the end, when somebody has won. Nothing in here knows the game: when which part joins in says score.ts.
 */

/** Seconds of a sixteenth. Two are an eighth, six a beat (84 in a minute), 24 a bar. So short that whatever somebody does can wait for the next one. */
export const SIXTEENTH = 60 / 84 / 6;
export const BEAT = 6, BAR = 24;

/** Pitches as in MIDI, 62 is the D in the middle */
export interface Chord {
  /** The long tones below everything. The D is in all of them. */
  bed: readonly number[];
  /** What the pattern walks over, from below */
  over: readonly [number, number, number, number, number];
  /** Which eighth of the bar, which pitch, how loud */
  bass: readonly (readonly [number, number, number])[];
  second: readonly (readonly [number, number, number])[];
}
/** The top tones are the tune: C sharp, B, A, F sharp, and the second time C sharp, B, A, B. The bass goes down below it and climbs back. */
const B = { bed: [47, 54, 62], over: [59, 62, 66, 69, 73], bass: [[0, 47, 1], [8, 47, 0.5], [10, 45, 0.6]], second: [[0, 54, 0.9], [6, 57, 0.8]] } as const satisfies Chord;
const G = { bed: [43, 50, 62], over: [59, 62, 66, 69, 71], bass: [[0, 43, 1], [8, 50, 0.5]], second: [[0, 59, 1], [9, 57, 0.7]] } as const satisfies Chord;
const D = { bed: [42, 57, 62], over: [54, 57, 62, 66, 69], bass: [[0, 42, 1], [8, 45, 0.5]], second: [[0, 57, 0.9], [6, 54, 0.8]] } as const satisfies Chord;
const E = { bed: [40, 55, 62], over: [55, 59, 62, 64, 66], bass: [[0, 40, 1], [8, 43, 0.5], [10, 45, 0.6]], second: [[0, 55, 0.9]] } as const satisfies Chord;
const A = { bed: [45, 52, 62], over: [57, 62, 64, 69, 71], bass: [[0, 45, 1], [8, 45, 0.5]], second: [[0, 59, 0.9], [6, 57, 0.8]] } as const satisfies Chord;
export const CHORDS: readonly Chord[] = [
  B, G, D, E,
  B, { ...G, second: [[0, 59, 1], [6, 62, 1]] }, { ...D, bass: [[0, 42, 1], [8, 42, 0.5], [10, 43, 0.6]], second: [[0, 62, 1], [6, 57, 0.8]] }, A,
];
/** Before a round: it leans towards the beginning */
export const WAITING: readonly number[] = A.bed;
/** Where all of it wants to go */
export const HOME = { bed: [50, 57, 62], low: 38, chord: [50, 57, 62, 66, 69, 74] } as const;

/** The pattern: which tone of the chord on each eighth, null: none. It goes up, hangs, and sways back down. */
const SWAY = [0, 2, 3, 4, null, 3, 2, 3, null, 1, 2, null] as const, BREATH = [0, 2, 3, 4, null, null, 3, null, null, 2, null, null] as const;
/** Every fourth bar takes a breath */
export const patternOf = (bar: number): readonly (number | null)[] => (bar % 4 === 3 ? BREATH : SWAY);
/** In double time the pattern answers itself, a beat later and between its own tones */
export const answerOf = (bar: number, eighth: number): number | null => patternOf(bar)[(eighth + 9) % 12]!;

/** The tone that never stops */
export const PULSE = 62;

/** How loud each part is, none: it does not play. bright: the pattern with a harder touch. */
export interface Step { name: string; bed: number; pulse: number; pattern?: number; bright?: boolean; bass?: number; second?: number; heart?: number; answer?: number; /** The pulse in eighths, and the bass on every beat */ close?: boolean }
/** One part after another joins in */
export const STEPS: readonly Step[] = [
  { name: 'the chord and the pulse', bed: 0.8, pulse: 0.75 },
  { name: 'the pattern', bed: 0.65, pulse: 0.55, pattern: 0.6 },
  { name: 'the bass', bed: 0.55, pulse: 0.45, pattern: 0.65, bass: 0.65 },
  { name: 'the second voice', bed: 0.5, pulse: 0.4, pattern: 0.65, bass: 0.7, second: 0.7 },
  { name: 'the beat, and brighter', bed: 0.45, pulse: 0.4, pattern: 0.7, bright: true, bass: 0.75, second: 0.75, heart: 0.7 },
  { name: 'double time', bed: 0.45, pulse: 0.4, pattern: 0.78, bright: true, bass: 0.8, second: 0.8, heart: 0.85, answer: 0.5 },
];
/** Only two are left: nearly all of it falls away, and what stays moves closer together. The longer it takes, the closer. */
export const ALONE: readonly Step[] = [
  { name: 'two left', bed: 0, pulse: 0.55, bass: 0.7, close: true },
  { name: 'two left, with the beat', bed: 0, pulse: 0.6, bass: 0.75, heart: 0.8, close: true },
  { name: 'two left, with the answer', bed: 0.3, pulse: 0.6, bass: 0.8, heart: 0.9, answer: 0.5, close: true },
];
/** In the menus it is the calm beginning, and the pattern comes and goes */
export const MENU: readonly Step[] = [{ name: 'menu', bed: 0.85, pulse: 0.6 }, { name: 'menu', bed: 0.75, pulse: 0.4, pattern: 0.55 }, { name: 'menu', bed: 0.7, pulse: 0.35, pattern: 0.5, second: 0.5 }];

/**
 * What people do has tones of its own, all above the pattern (only a run begins lower). These tones of D fit to every chord, so
 * whoever climbs them is never wrong. The D above the middle is left out: it would rub against the C sharp of the tune.
 */
export const LADDER: readonly number[] = [62, 64, 66, 69, 71, 76, 78, 81, 83, 86, 88, 90];
/** Where on the ladder each place is at home. Places next to each other differ in the kind of glass as well. */
export const HOMES: readonly number[] = [5, 7, 8, 6, 7, 5, 6, 8];

/** The match is won: the chord and then a melody that lets the tune of the pattern arrive at last. Which sixteenth, which pitch. */
export const TRIUMPH = {
  chords: [[0, [50, 57, 62, 66, 69, 74]], [12, [47, 54, 59, 62, 66]], [24, [45, 57, 62, 64, 69]], [36, [38, 50, 57, 62, 66, 69, 74, 78]]],
  melody: [[6, 78], [8, 81], [10, 83], [12, 85], [16, 83], [18, 81], [22, 78], [24, 81], [28, 83], [30, 85], [33, 83], [34, 85], [36, 86]],
} as const;
