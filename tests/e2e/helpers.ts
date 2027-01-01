import { expect, type Locator, type Page } from '@playwright/test';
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
/**
 * After a press that opens or closes a page the next one has to wait for what one would see first: what comes in the same picture is
 * dropped, and that is meant. This is for a click or a tap, which a page does not take in its first moment either.
 */
export async function opened(what: Locator): Promise<void> { await expect(what).toBeVisible(); await what.page().waitForTimeout(600); }
/** A key only counts with the next picture, and a match that is started before that has nobody in it and does not begin: so first everybody has to be there */
export const joined = async (page: Page, many: number): Promise<void> => { await page.waitForFunction((n) => (window as unknown as Inside).sidera?.seats.people.length === n, many); };
/** Goes on until the match is somewhere, without waiting for it. The match itself may still have to begin. */
export const until = async (page: Page, phase: string): Promise<void> => {
  await page.waitForFunction(() => !!(window as unknown as Inside).sidera?.match);
  await page.evaluate((to) => {
    const game = (window as unknown as Inside).sidera;
    for (let i = 0; i < 400_000 && game.match && game.match.phase !== to; i++) game.skip(1);
  }, phase);
};
/** A controller that the test presses */
export const withPad = (page: Page): Promise<unknown> => page.addInitScript(() => {
  const pad = { id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  Object.assign(window, { pad });
  navigator.getGamepads = () => [pad, null, null, null] as unknown as (Gamepad | null)[];
});
/** Two pictures: a controller is only asked once for each, and where they are late a short press would lie between two of them. What a key has changed is there after them as well. */
export const pictures = (page: Page): Promise<void> => page.evaluate(() => new Promise<void>((done) => { requestAnimationFrame(() => requestAnimationFrame(() => done())); }));
/** All of it in the page: on a busy machine the way there and back would hold a direction so long that it repeats */
export const pad = async (page: Page, button: number, ms = 100): Promise<void> => page.evaluate(async ([b, ms]) => {
  const pictures = () => new Promise<void>((done) => { requestAnimationFrame(() => requestAnimationFrame(() => done())); }), wait = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });
  const set = (on: boolean) => { (window as unknown as { pad: { buttons: { pressed: boolean; value: number }[] } }).pad.buttons[b] = { pressed: on, value: Number(on) }; };
  await pictures(); set(true);
  await Promise.all([wait(ms), pictures()]); set(false);
  await Promise.all([wait(100), pictures()]);
}, [button, ms] as const);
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
