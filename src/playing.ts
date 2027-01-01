/**
 * Tells the server now and then that somebody is playing. No new version has to wait for that, but whoever looks after the machine can see it. Only a number that this page has
 * made up, and only while a match goes on and somebody has pressed something: a page that was forgotten does not count.
 */
import type { Game } from './game.ts';

/** Milliseconds. The server forgets after 50 seconds. */
const LOOK = 2000, EVERY = 20_000, IDLE = 60;

export function sayPlaying(game: Game): void {
  const id = `${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
  let last = -Infinity;
  setInterval(() => {
    const now = performance.now();
    if (!game.running || game.idle > IDLE || now - last < EVERY) return;
    last = now;
    // Without a line the game goes on all the same
    void fetch('./playing', { method: 'POST', body: id }).catch(() => undefined);
  }, LOOK);
}
