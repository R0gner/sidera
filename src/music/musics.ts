/** What can be chosen in the design lab. Each has a folder of its own: whatever is not chosen in the end goes with its folder, its line here and its name in src/i18n/. */
import type { Happening, Match } from '../sim/index.ts';
import { glass as before } from './before/glass.ts';
import { Score as Before } from './before/score.ts';
import type { Character } from './make.ts';
import { glass } from './new/glass.ts';
import { Score } from './new/score.ts';
import { Player, Tones } from './play.ts';

/** Reads the match and hears of what happens. at: seconds. match: null in the menus. */
export interface Conductor { tick(at: number, match: Match | null): void; happened(at: number, events: readonly Happening[], match: Match | null): void; key(at: number, big: boolean): void }
export interface Playing { band: Pick<Player<string>, 'out' | 'made' | 'end' | 'play'>; score: Conductor }

const music = <K extends string, S extends Conductor>(character: Character<K>, conduct: (band: Player<K>, seed: number) => S) => {
  const tones = new Tones(character);
  return { prepare: () => tones.prepare(), begin: (context: BaseAudioContext, seed: number): Playing => { const band = new Player(context, tones); return { band, score: conduct(band, seed) }; } };
};
export const MUSICS = {
  before: music(before, (band, seed) => new Before(before.style, band, seed)),
  new: music(glass, (band) => new Score(band)),
};
export type Music = keyof typeof MUSICS;
export const MUSIC_IDS = Object.keys(MUSICS) as Music[];
