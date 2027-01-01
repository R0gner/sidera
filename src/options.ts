/** What was chosen last, on this device */
import { MUSIC_IDS, type Music } from './music/musics.ts';
import { DESIGNS, FACE_IDS, type Design, type Face } from './view/look.ts';
import { SPHERE_LOOKS, type SphereLook } from './view/spheres.ts';
import { GRADES, LENGTHS, LEVELS, MAPS, MODES, MOST_PLAYERS, type Grade, type Length, type Versus } from './sim/index.ts';

export interface Options { /** Computer players take places until there are so many stars, 0: none of them */ fill: number; grade: Grade; length: Length; mode: Versus; map: string | null; /** Not against each other: the voyage, and at which of its levels */ together: boolean; level: string; /** The levels that were reached on this device */ done: string[]; /** 0 to 5 */ volume: number; /** From the design lab */ design: Design; spheres: SphereLook; face: Face; music: Music }
export const FILLS: readonly number[] = [0, 2, 3, 4, 5, 6, 7, 8];
const KEY = 'sidera';
export const DEFAULT: Readonly<Options> = { fill: 4, grade: 'medium', length: 'normal', mode: 'normal', map: null, together: false, level: LEVELS[0]!.id, done: [], volume: 3, design: 'poster', spheres: 'moons', face: 'jost', music: 'before' };
/** Until the second form everything was written down, also what nobody had chosen: in the first one these two say nothing */
const FORM = 2, UNCHOSEN = { design: 'chart', spheres: 'plain' } as const;

/** What can be chosen: all that were reached, and the first that was not */
export const openLevels = (done: readonly string[]): string[] => { const next = LEVELS.find((l) => !done.includes(l.id)); return LEVELS.filter((l) => l === next || done.includes(l.id)).map((l) => l.id); };

/** From the store anything may come */
export function checked(from: unknown): Options {
  const o = { ...(typeof from === 'object' && from ? from : {}) } as Partial<Record<keyof Options | 'form', unknown>>;
  if (o.form !== FORM) for (const key of ['design', 'spheres'] as const) if (o[key] === UNCHOSEN[key]) delete o[key];
  const done = Array.isArray(o.done) ? LEVELS.map((l) => l.id).filter((id) => (o.done as unknown[]).includes(id)) : [];
  return {
    fill: FILLS.includes(o.fill as number) && (o.fill as number) <= MOST_PLAYERS ? (o.fill as number) : DEFAULT.fill,
    grade: Object.keys(GRADES).includes(o.grade as string) ? (o.grade as Grade) : DEFAULT.grade,
    length: Object.keys(LENGTHS).includes(o.length as string) ? (o.length as Length) : DEFAULT.length,
    mode: MODES.includes(o.mode as Versus) ? (o.mode as Versus) : DEFAULT.mode,
    map: MAPS.some((m) => m.id === o.map) ? (o.map as string) : null,
    together: o.together === true, done, level: openLevels(done).includes(o.level as string) ? (o.level as string) : DEFAULT.level,
    volume: [0, 1, 2, 3, 4, 5].includes(o.volume as number) ? (o.volume as number) : DEFAULT.volume,
    design: DESIGNS.includes(o.design as Design) ? (o.design as Design) : DEFAULT.design,
    spheres: SPHERE_LOOKS.includes(o.spheres as SphereLook) ? (o.spheres as SphereLook) : DEFAULT.spheres,
    face: FACE_IDS.includes(o.face as Face) ? (o.face as Face) : DEFAULT.face,
    music: MUSIC_IDS.includes(o.music as Music) ? (o.music as Music) : DEFAULT.music,
  };
}
/** What is written down: only what is not as it is at first, so that whoever has chosen nothing gets what is new */
export const written = (options: Options): object => ({ form: FORM, ...Object.fromEntries(Object.entries(options).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(DEFAULT[key as keyof Options]))) });
export function load(): Options {
  try { return checked(JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { return { ...DEFAULT }; }
}
export function save(options: Options): void {
  try { localStorage.setItem(KEY, JSON.stringify(written(options))); } catch { /* private window: only for this time */ }
}
