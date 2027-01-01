/**
 * How hard a level is: somebody who looks about two seconds ahead and finds good ways, but does not press exactly when they want to. What
 * counts is how many of their tries arrive.
 */
import { createVoyage, NOBODY, RATE, stepVoyage, type Sky, type World } from '../../src/sim/index.ts';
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

/** early: somebody is out within so many seconds after the first one has let go. mostly because they have flown into something. caught: nothing they could have done helps, they are out on the first circle or there is no way left when they want to go. */
export interface Together { reached: boolean; early: boolean; caught: boolean }
const EARLY = 3;
/** Several, as people do it: the first one goes, and the others follow one after the other, each in their own time. They look ahead as if they were alone. */
export function groupTry(id: string, sky: Sky, ways: Ways, chance: () => number, people: number, most: number = HUMAN.most): Together {
  const world = createVoyage(id, Array.from({ length: people }, (_, i) => i), 1, sky), result: Together = { reached: false, early: false, caught: false };
  const own = (i: number): World => ({ ...copyOf(world), stars: [{ ...world.stars[i]!, id: 0 }] }), slip = (): number => Math.round((chance() + chance() + chance() - 1.5) * 2 * HUMAN.off);
  // Steps after the first one has let go until they think of going themselves: each waits a little longer than the one before
  let late = 0;
  const minds = world.stars.map((_, i) => { late += i ? 20 + chance() * 70 : 0; return { looks: i ? Infinity : Math.floor(chance() * 90), press: NOBODY, late, left: NOBODY }; });
  while (!world.over && world.tick < most * RATE) {
    const tick = world.tick + 1, pressed: number[] = [];
    world.stars.forEach((star, i) => {
      const mind = minds[i]!;
      if (star.out !== NOBODY) return;
      if (mind.press === tick) { pressed.push(star.id); mind.press = NOBODY; mind.looks = tick; if (mind.left === NOBODY) mind.left = tick; return; }
      if (mind.press !== NOBODY || tick <= mind.looks) return;
      const { found, left } = search({ world: own(i), presses: [], dashes: 0, holds: 0 }, ways, { steps: HUMAN.ahead, keep: HUMAN.keep, may: { hold: true, dash: true } });
      if (mind.left === NOBODY && !found && !left.length) result.caught = true;
      const next = (found ?? left.map((w) => ({ w, far: worth(w, ways) + pressesOf(w) * 1.5 })).sort((a, b) => a.far - b.far)[0]?.w)?.presses[0];
      if (next === undefined) mind.looks = tick + 30; else mind.press = Math.max(tick + 1, next + slip());
    });
    stepVoyage(world, pressed, []);
    const { woken } = world.trip!;
    if (woken === tick) for (const mind of minds.slice(1)) mind.looks = tick + mind.late;
    if (woken === NOBODY) continue;
    world.stars.forEach(({ out }, i) => {
      if (out !== world.tick) return;
      result.early ||= out - woken <= EARLY * RATE;
      result.caught ||= minds[i]!.left === NOBODY;
    });
  }
  result.reached = world.reached !== NOBODY;
  return result;
}
