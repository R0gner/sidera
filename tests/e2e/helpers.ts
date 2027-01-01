import type { Page } from '@playwright/test';
import { lookAt, surfaceText } from 'couchgames-sdk/playwright';
import type { Game } from '../../src/game.ts';

/** The game in the page, for evaluate() */
export interface Inside { sidera: Game }
export const LETTERS = ['a', 's', 'd', 'f', 'j', 'k', 'l', 'p'] as const;

/** What is wrong with texts and buttons, empty if nothing is. small: in somebody's hand, otherwise from 4 metres. */
export async function wrong(page: Page, name: string, small: boolean): Promise<string> {
  const { findings } = await lookAt(page, { as: small ? 'phone' : 'screen', target: 44, ...(small ? { text: 16 } : {}), name });
  return surfaceText(findings);
}
/** Names at the places that have less than 4 pixels to spare. Empty is fine: other texts and letters need room as well. */
export const tight = (page: Page): Promise<string[]> => page.evaluate(() => Array.from(document.querySelectorAll('.place')).flatMap((place) => {
  const inside = place.getBoundingClientRect(), parts = Array.from(place.querySelectorAll('.icon, kbd, .name, .points')).map((e) => { const r = document.createRange(); r.selectNodeContents(e); return (e.matches('.name') ? r : e).getBoundingClientRect(); }).filter((r) => r.width > 0);
  if (!parts.length) return [];
  const spare = Math.min(...parts.map((r) => Math.min(r.left - inside.left, inside.right - r.right, r.top - inside.top, inside.bottom - r.bottom)));
  return spare < 4 ? [`${place.textContent} at ${innerWidth}: ${spare.toFixed(1)} px`] : [];
}));
/** Holds a key as long as it takes to begin */
export async function hold(page: Page, key: string): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(900);
  await page.keyboard.up(key);
}
/** Goes on until the match is somewhere, without waiting for it */
export const until = (page: Page, phase: string): Promise<void> => page.evaluate((to) => {
  const game = (window as unknown as Inside).sidera;
  for (let i = 0; i < 400_000 && game.match && game.match.phase !== to; i++) game.skip(1);
}, phase);
/** A controller that the test presses */
export const withPad = (page: Page): Promise<unknown> => page.addInitScript(() => {
  const pad = { id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  Object.assign(window, { pad });
  navigator.getGamepads = () => [pad, null, null, null] as unknown as (Gamepad | null)[];
});
export const pad = async (page: Page, button: number, ms = 100): Promise<void> => {
  const set = (on: boolean) => page.evaluate(([b, on]) => { (window as unknown as { pad: { buttons: { pressed: boolean; value: number }[] } }).pad.buttons[b as number] = { pressed: !!on, value: Number(on) }; }, [button, on] as const);
  await set(true);
  await page.waitForTimeout(ms);
  await set(false);
  await page.waitForTimeout(100);
};
/** From now on whatever goes to the loudspeakers is measured on its way: says how strong the last half second was. Before the page is opened. */
export async function listening(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => {
    const made: AudioNode[] = [], connect = AudioNode.prototype.connect as (this: AudioNode, ...to: unknown[]) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, to: unknown, ...more: unknown[]) {
      if (to instanceof AudioDestinationNode && this.context instanceof AudioContext) { const look = this.context.createAnalyser(); look.fftSize = 32768; connect.call(this, look); made.push(look); }
      return connect.call(this, to, ...more);
    } as typeof AudioNode.prototype.connect;
    Object.assign(window, { strength: () => { const data = new Float32Array(32768); (made[0] as AnalyserNode | undefined)?.getFloatTimeDomainData(data); return Math.max(...data.map(Math.abs)); } });
  });
  return () => page.evaluate(() => (window as unknown as { strength(): number }).strength());
}
