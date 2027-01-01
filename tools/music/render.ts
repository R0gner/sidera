/** In the page of render.mjs: plays a round of computer players, or the menu, into memory as quick as it can */
import { ALONE, BAR, SIXTEENTH, STEPS } from '../../src/music/new/piece.ts';
import { ofPiece, Score, type Kind } from '../../src/music/new/score.ts';
import { MUSICS, type Music } from '../../src/music/musics.ts';
import { createMatch, NOBODY, RATE, stepMatch, type Happening, type Match } from '../../src/sim/index.ts';

/** round: the first one, from its beginning to its end. end: the last seconds of a round that wins the match, and the celebration. steps: the steps of the piece one after another, without anybody. */
export interface Order { music: Music; what: 'round' | 'menu' | 'end' | 'steps'; stars: number; seed: number; seconds: number; /** Only the piece, only what people do, or only one kind of tone: to compare them */ only?: string }
/** Steps from the beginning of a match to the end of its first round, in seconds */
function lengthOf(stars: number, seed: number): number {
  const match = begin(stars, seed);
  for (let i = 0; i < 200 * RATE; i++) { stepMatch(match, []); if (match.round > 1) return i / RATE; }
  return 999;
}
/** Seconds of the first round with more than two */
function crowdOf(stars: number, seed: number): number {
  const match = begin(stars, seed);
  let i = 0;
  while (match.phase !== 'over' && match.world.stars.filter((s) => s.out === NOBODY).length > Math.min(2, stars - 1)) { stepMatch(match, []); i++; }
  return i / RATE;
}
const begin = (stars: number, seed: number) => createMatch(Array.from({ length: stars }, (_, place) => ({ place, bot: 'medium' as const })), { length: 'normal', map: null }, seed);

/** Five seconds before a round is over that wins the match */
function atTheEnd(stars: number, seed: number): Match {
  const first = begin(stars, seed), match = begin(stars, seed);
  let steps = 0;
  while (first.phase !== 'over') { stepMatch(first, []); steps++; }
  match.goal = 1;
  for (let i = 0; i < steps - 5 * RATE; i++) stepMatch(match, []);
  return match;
}
/** In words, for whoever listens */
function tell(e: Happening, match: Match): string | null {
  const name = (place: number): string => (place === NOBODY ? 'nobody' : `player ${place + 1}`), left = match.world.stars.filter((s) => s.out === NOBODY).length;
  switch (e.type) {
    case 'go': return 'the round begins';
    case 'take': return e.from === NOBODY ? `${name(e.star)} takes a sphere` : null;
    case 'ring': return `${name(e.star)} uses a RING`;
    case 'dash': return `${name(e.star)} dashes`;
    case 'out': return `${name(e.star)} is OUT, by ${name(e.by)}${left === 2 ? ': TWO LEFT' : ''}`;
    case 'win': return `${name(e.star)} has WON the round`;
    case 'done': return 'the match is won';
    default: return null;
  }
}

async function render({ music, what, stars, seed, seconds, only }: Order): Promise<{ sound: string; took: number; making: number; notes: number; told: string[] }> {
  const rate = 44100, context = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate), begun = performance.now(), told: string[] = [];
  // The tones are made once
  await MUSICS[music].prepare().all;
  const making = (performance.now() - begun) / 1000, { band, score } = MUSICS[music].begin(context, 4), fresh = score instanceof Score ? score : null, { play: order } = band;
  band.out.connect(context.destination);
  let notes = 0, step = '', taken = '', many = 0;
  const say = (at: number, text: string): void => { told.push(`${at.toFixed(1).padStart(5)}  ${text}`); };
  band.play = (n) => { notes++; return !only || [n.kind, ofPiece(n.kind as Kind) ? 'piece' : 'people'].includes(only) ? order.call(band, n) : { end: () => undefined, level: () => undefined }; };
  const match = { round: () => begin(stars, seed), end: () => atTheEnd(stars, seed), menu: () => null, steps: () => null }[what]();
  const list = [...STEPS, ALONE[0]!];
  if (what === 'steps' && fresh) fresh.show = (bar) => list[Math.min(list.length - 1, Math.floor(bar / 2))]!;
  const play = (i: number): void => {
    const at = i / RATE + 0.01;
    if (match) {
      const events = stepMatch(match, []);
      if (events.length) score.happened(at, events, match);
      for (const e of events) {
        const text = tell(e, match);
        if (!text) continue;
        // Many at once are one line
        if (e.type === 'take' && text === taken && told.length) { told[told.length - 1] = told.at(-1)!.replace(/( x\d+)?$/, ` x${++many}`); continue; }
        taken = e.type === 'take' ? text : ''; many = 1;
        say(at, text);
      }
    }
    if (what === 'menu' && (i === 300 || i === 340 || i === 600)) score.key(at, i === 600);
    if (what === 'steps' && i === Math.round(list.length * 2 * BAR * SIXTEENTH * RATE)) score.happened(at, [{ type: 'over' }], null);
    if (what === 'steps' && i > list.length * 2 * BAR * SIXTEENTH * RATE) return;
    if (i % 3 === 0) score.tick(at, match);
    const now = fresh?.['plays'].name ?? '';
    if (fresh && now !== step && fresh['phase'] !== 'ready' && fresh['phase'] !== 'over' && at + 0.3 >= fresh['barAt'] && (what !== 'round' || now !== 'menu')) { step = now; taken = ''; say(Math.max(at, fresh['barAt']), `-- the piece: ${now}`); }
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
  return { sound: btoa(text), took, making, notes, told: told.sort((a, b) => parseFloat(a) - parseFloat(b)) };
}
Object.assign(window, { render, lengthOf, crowdOf });
