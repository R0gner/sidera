/** In the page of render.mjs: plays a round of computer players, or the menu, into memory as quick as it can */
import { CHARACTERS, Player } from '../../src/music/play.ts';
import { Score } from '../../src/music/score.ts';
import { createMatch, RATE, stepMatch } from '../../src/sim/index.ts';

export interface Order { music: string; stars: number; seed: number; seconds: number; /** Only the end: the last seconds of a round that wins the match, and the celebration */ end?: boolean }
/** Steps from the beginning of a match to the end of its first round */
function lengthOf(stars: number, seed: number): number {
  const match = begin(stars, seed);
  for (let i = 0; i < 200 * RATE; i++) { stepMatch(match, []); if (match.round > 1) return i / RATE; }
  return 999;
}
const begin = (stars: number, seed: number) => createMatch(Array.from({ length: stars }, (_, place) => ({ place, bot: 'medium' as const })), { length: 'normal', map: null }, seed);

/** The tones are made once for each character */
const MADE = new Map<string, { band: Player; making: number }>();
async function ready(music: string, context: BaseAudioContext): Promise<{ band: Player; making: number }> {
  const band = new Player(context, CHARACTERS.find((c) => c.id === music)!), before = performance.now(), made = MADE.get(music);
  if (made) { Object.assign(band, { made: made.band['made'] }); return { band, making: made.making }; }
  await band.prepare();
  const now = { band, making: (performance.now() - before) / 1000 };
  MADE.set(music, now);
  return now;
}

/** Five seconds before a round is over that wins the match */
function atTheEnd(stars: number, seed: number): ReturnType<typeof begin> {
  const first = begin(stars, seed), match = begin(stars, seed);
  let steps = 0;
  while (first.phase !== 'over') { stepMatch(first, []); steps++; }
  match.goal = 1;
  for (let i = 0; i < steps - 5 * RATE; i++) stepMatch(match, []);
  return match;
}

async function render({ music, stars, seed, seconds, end }: Order): Promise<{ sound: string; took: number; making: number; notes: number }> {
  const rate = 44100, context = new OfflineAudioContext(2, seconds * rate, rate), { band, making } = await ready(music, context);
  band.out.connect(context.destination);
  let notes = 0;
  const score = new Score(CHARACTERS.find((c) => c.id === music)!.style, { play: (n) => { notes++; return band.play(n); } }, 4), match = !stars ? null : end ? atTheEnd(stars, seed) : begin(stars, seed);
  const play = (i: number): void => {
    const at = i / RATE + 0.01;
    if (match) { const events = stepMatch(match, []); if (events.length) score.happened(at, events, match); }
    if (!match && (i === 300 || i === 340 || i === 600)) score.key(at, i === 600);
    if (i % 3 === 0) score.tick(at, match);
  };
  // As in the game: nothing exists long before it is heard
  const part = (from: number): void => { for (let i = from; i < Math.min(seconds * RATE, from + 15); i++) play(i); };
  part(0); part(15);
  for (let from = 30; from < seconds * RATE; from += 15) void context.suspend((from - 15) / RATE).then(() => { part(from); return context.resume(); });
  const before = performance.now(), buffer = await context.startRendering(), took = (performance.now() - before) / 1000;
  const both = new Float32Array(buffer.length * 2), l = buffer.getChannelData(0), r = buffer.getChannelData(1);
  for (let i = 0; i < l.length; i++) { both[i * 2] = l[i]!; both[i * 2 + 1] = r[i]!; }
  const bytes = new Uint8Array(both.buffer);
  let text = '';
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { sound: btoa(text), took, making, notes };
}
Object.assign(window, { render, lengthOf });
