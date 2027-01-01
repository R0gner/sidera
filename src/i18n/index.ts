/** The language of the device, English if the game does not have it. From a lobby: the one that all at this screen share. */
import { de } from './de.ts';
import { en, type Texts } from './en.ts';

const LANGUAGES: Readonly<Record<string, Texts>> = { en, de };
export type { Texts };
export const textsOf = (language: string): { lang: string; t: Texts } => {
  const lang = language.slice(0, 2).toLowerCase();
  return lang in LANGUAGES ? { lang, t: LANGUAGES[lang]! } : { lang: 'en', t: en };
};
