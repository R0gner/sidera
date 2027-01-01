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
