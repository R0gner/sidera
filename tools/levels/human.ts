/**
 * How hard a level is: somebody who looks about two seconds ahead and finds good ways, but does not press exactly when they want to. What
 * counts is how many of their tries arrive.
 */
import { NOBODY, RATE, stepVoyage, type Sky, type World } from '../../src/sim/index.ts';
import { copyOf, firstWay, pressesOf, search, worth, type May, type Ways } from './search.ts';

export const HUMAN = { /** Steps they look ahead, and how many ways they compare */ ahead: 130, keep: 50, /** Steps they are off, mostly */ off: 3, /** They give up after so many seconds */ most: 60 } as const;
export interface Try { reached: boolean; seconds: number; presses: number; x: number }

/** chance: 0 to 1. may: without holding on it is somebody who only bounces and dashes, and a level is finished when that is no good. */
export function humanTry(id: string, sky: Sky, ways: Ways, chance: () => number, may: May = { hold: true, dash: true }, off: number = HUMAN.off): Try {
  let world: World = copyOf(firstWay(id, sky).world), presses = 0;
  const go = (press: boolean): void => { stepVoyage(world, press ? [0] : [], []); presses += Number(press); };
  for (let i = Math.floor(chance() * 90); i > 0; i--) go(false);
  while (!world.over && world.tick < HUMAN.most * RATE) {
    const from = { world, presses: [], dashes: 0, holds: 0 }, { found, left } = search(from, ways, { steps: HUMAN.ahead, keep: HUMAN.keep, may });
    const best = found ?? left.map((w) => ({ w, far: worth(w, ways) + pressesOf(w) * 1.5 })).sort((a, b) => a.far - b.far)[0]?.w, next = best?.presses[0];
    // Nothing to press within that time, or nothing helps: a bit further, and look again
    const wait = next === undefined ? 30 : Math.max(1, next - world.tick + Math.round((chance() + chance() + chance() - 1.5) * 2 * off));
    for (let i = 1; i <= wait && !world.over; i++) go(next !== undefined && i === wait);
  }
  return { reached: world.reached !== NOBODY, seconds: world.tick / RATE, presses, x: world.stars[0]!.x };
}
