/** Rounds one after another until somebody has enough points. */
import { newMind, think } from './bot.ts';
import { MAPS } from './maps.ts';
import { LEVELS } from './levels.ts';
import { GLORY, goalOf, GRADES, landing, LENGTHS, MODES, MOST_PLAYERS, PAUSE, SKY, skyOf, VOYAGE, type Grade, type Versus } from './numbers.ts';
import { createRng, seedOf, shuffled } from './rng.ts';
import { NOBODY, type Happening, type Match, type Player, type Settings, type World } from './types.ts';
import { createVoyage, stepVoyage } from './voyage.ts';
import { createWorld, removeStar, stepWorld } from './world.ts';

export interface Seat { place: number; bot: Grade | null }
/** What is left of a match between two rounds. round: the last one, map: where it was. */
export interface Standing { settings: Settings; goal: number; round: number; map: string; deck: string[]; players: (Seat & { points: number; share: number })[] }

const playerOf = ({ place, bot }: Seat): Player => ({ place, bot, points: 0, won: 0, share: 0 });

export function createMatch(seats: readonly Seat[], settings: Settings, seed: number, shape: number = SKY.width / SKY.height): Match {
  const rng = createRng(seed);
  const match: Match = {
    settings, rng, shape, goal: goalOf(seats.length, settings.length), players: seats.map(playerOf), deck: [], round: 0, phase: 'ready', left: 0, past: 0,
    world: null as unknown as World, winner: NOBODY, minds: [],
  };
  if (settings.mode === 'voyage') { arrive(match, Math.max(0, LEVELS.findIndex((l) => l.id === settings.map))); return match; }
  nextRound(match);
  match.left = PAUSE.first;
  return match;
}

export const standingOf = ({ settings, goal, round, world, deck, players }: Match): Standing => ({ settings: { ...settings }, goal, round, map: world.map, deck: deck.slice(), players: players.map(({ place, bot, points, share }) => ({ place, bot, points, share })) });
/** Goes on with the next round */
export function resumeMatch({ settings, goal, round, map, deck, players }: Standing, seed: number, shape: number): Match {
  const match = createMatch(players, settings, seed, shape);
  Object.assign(match, { goal, round, deck: deck.slice(), players: players.map((p): Player => ({ ...playerOf(p), points: p.points, share: p.share })) });
  match.world.map = map;
  nextRound(match);
  return match;
}
/** Maybe from another version of the game. null: nothing that can go on here. */
export function checkedStanding(from: unknown): Standing | null {
  const isA = (v: unknown, least: number, most: number): v is number => Number.isInteger(v) && (v as number) >= least && (v as number) <= most, known = (id: unknown): boolean => MAPS.some((m) => m.id === id);
  const s = (typeof from === 'object' && from ? from : {}) as Partial<Record<keyof Standing, unknown>>, { length, map = null, mode } = (typeof s.settings === 'object' && s.settings ? s.settings : {}) as { length?: unknown; map?: unknown; mode?: unknown };
  const players = (Array.isArray(s.players) ? s.players : []) as Partial<Record<'place' | 'bot' | 'points' | 'share', unknown>>[];
  const right = players.length > 1 && players.length <= MOST_PLAYERS && players.every((p, i) => typeof p === 'object' && p && isA(p.place, 0, MOST_PLAYERS - 1) && players.findIndex((q) => q.place === p.place) === i && (p.bot === null || Object.keys(GRADES).includes(p.bot as string)) && isA(p.points, 0, 1e5) && typeof p.share === 'number' && p.share >= 0 && p.share < 1e7);
  if (!right || !Object.keys(LENGTHS).includes(length as string) || (map !== null && !known(map)) || !isA(s.goal, 1, 1e4) || !isA(s.round, 1, 1e5) || !Array.isArray(s.deck)) return null;
  const standing = { settings: { length, map, mode: MODES.includes(mode as Versus) ? mode : 'normal' } as Settings, goal: s.goal, round: s.round, map: String(s.map), deck: s.deck.filter((id, i, all): id is string => known(id) && all.indexOf(id) === i), players: players.map(({ place, bot, points, share }) => ({ place, bot, points, share })) as Standing['players'] };
  // Somebody has won already
  return leaderOf(standing) === NOBODY ? standing : null;
}

/** The next map: as from a deck that is shuffled again once all were there, and never the same twice in a row */
function draw(match: Match): string {
  if (match.settings.map) return match.settings.map;
  if (!match.deck.length) {
    const last = match.world?.map, deck = shuffled(match.rng, MAPS.map((m) => m.id));
    if (deck[0] === last) deck.push(deck.shift()!);
    match.deck = deck;
  }
  return match.deck.shift()!;
}

function nextRound(match: Match): void {
  match.round++;
  match.world = createWorld(draw(match), match.players.map((p) => p.place), seedOf(match.rng), skyOf(match.shape), match.settings.mode);
  match.minds = match.players.filter((p) => p.bot).map((p) => newMind(p.place, seedOf(match.rng)));
  match.phase = 'ready';
  match.left = PAUSE.ready;
  match.past = 0;
  for (const p of match.players) p.won = 0;
}

/** A level, from its beginning. again: the same one once more, and that goes quickly. */
function arrive(match: Match, level: number, again = false): void {
  const lit = again && !!match.world.trip?.lit;
  match.round = level + 1;
  match.tries = again ? match.tries! + 1 : 1;
  match.world = createVoyage(LEVELS[level]!.id, match.players.map((p) => p.place), 1, skyOf(match.shape), lit);
  match.phase = 'ready'; match.left = again ? VOYAGE.again : VOYAGE.ready; match.past = 0; match.early = [];
}
/** On the way into the first circle: who has pressed by now, or nobody as long as it does not count yet */
function landed(match: Match, pressed: readonly number[], events: Happening[]): readonly number[] {
  const isNew = match.tries === 1, from = isNew ? VOYAGE.lands : VOYAGE.seen, early = match.early!;
  if (match.past > from) return pressed;
  if (isNew) { for (const p of pressed) if (!early.includes(p)) early.push(p); } else for (const star of pressed) events.push({ type: 'refused', star });
  return match.past < from ? [] : early.splice(0);
}
/** All out: the level begins again. Somebody at the goal: the next one, and after the last one it is celebrated. */
function stepLevel(match: Match, pressed: readonly number[], events: Happening[]): void {
  const { world } = match, level = match.round - 1;
  if (match.phase === 'ready' || match.phase === 'fly') {
    // The sky never waits. What is called ready is only that its name stands there.
    match.past++;
    stepVoyage(world, match.phase === 'ready' ? landed(match, pressed, events) : pressed, events);
    if (match.phase === 'ready' && --match.left <= 0) { match.phase = 'fly'; events.push({ type: 'go' }); }
    if (!world.over) return;
    match.past = 0;
    match.phase = 'over'; match.left = world.reached === NOBODY ? VOYAGE.lost : VOYAGE.won;
    events.push({ type: 'over' });
    return;
  }
  stepVoyage(world, pressed, events);
  match.past++;
  if (--match.left > 0) return;
  if (world.reached !== NOBODY && level === LEVELS.length - 1) { match.winner = world.reached!; match.phase = 'done'; match.past = 0; events.push({ type: 'done' }); return; }
  arrive(match, world.reached === NOBODY ? level : level + 1, world.reached === NOBODY);
  events.push({ type: 'ready' });
}

/** One for everybody whom one has outlived, and one more for the last one. Whoever went out in the same step is neither before nor after. */
export function pointsOf(world: Pick<World, 'stars'>, place: number): number {
  const at = (out: number): number => (out === NOBODY ? Infinity : out), own = world.stars.find((s) => s.id === place);
  if (!own) return 0;
  return world.stars.filter((s) => at(s.out) < at(own.out)).length + Number(own.out === NOBODY);
}

function count(match: Match): void {
  const most = match.world.stars.length;
  for (const p of match.players) {
    p.won = pointsOf(match.world, p.place);
    p.points += p.won;
    if (match.world.stars.some((s) => s.id === p.place)) p.share += (100 * p.won) / most;
  }
}

/** Whoever has enough and more than all others, or NOBODY: then another round decides */
export function leaderOf(match: { players: readonly Pick<Player, 'place' | 'points'>[]; goal: number }): number {
  const most = Math.max(...match.players.map((p) => p.points)), first = match.players.filter((p) => p.points === most);
  return most >= match.goal && first.length === 1 ? first[0]!.place : NOBODY;
}

/** Goes on by one step. pressed: the places of the people who have pressed since the last one, computer players press by themselves. */
export function stepMatch(match: Match, pressed: readonly number[]): Happening[] {
  const events: Happening[] = [];
  switch (match.phase) {
    case 'ready':
      if (match.settings.mode === 'voyage') { stepLevel(match, pressed, events); return events; }
      // Whoever presses now looks for their star, so it shows itself
      for (const star of pressed) events.push({ type: 'refused', star });
      if (--match.left <= 0) { match.phase = 'fly'; events.push({ type: 'go' }); }
      return events;
    case 'fly': {
      if (match.settings.mode === 'voyage') { stepLevel(match, pressed, events); return events; }
      const { world } = match, all = pressed.slice();
      for (const mind of match.minds) if (think(world, mind, match.players.find((p) => p.place === mind.place)!.bot!)) all.push(mind.place);
      stepWorld(world, all, events);
      if (!world.over) return events;
      count(match);
      match.phase = 'over';
      match.left = leaderOf(match) === NOBODY ? PAUSE.over : PAUSE.last;
      events.push({ type: 'over' });
      return events;
    }
    case 'over': {
      if (match.settings.mode === 'voyage') { stepLevel(match, pressed, events); return events; }
      stepWorld(match.world, pressed, events);
      match.past++;
      const most = Math.max(...match.players.map((p) => p.won));
      for (let n = 0; n < most; n++) if (landing(n, most) === match.past) events.push({ type: 'count', n });
      if (--match.left > 0) return events;
      match.winner = leaderOf(match);
      if (match.winner !== NOBODY) { match.phase = 'done'; match.past = 0; events.push({ type: 'done' }); return events; }
      nextRound(match);
      events.push({ type: 'ready' });
      return events;
    }
    case 'done':
      if (++match.past === GLORY.table) events.push({ type: 'table' });
      return events;
  }
}

/** Plays from the next round on, with as many points as whoever has the fewest */
export function joinMatch(match: Match, seat: Seat): void {
  if (match.players.length >= MOST_PLAYERS || match.players.some((p) => p.place === seat.place)) return;
  match.players.push({ ...playerOf(seat), points: Math.min(...match.players.map((p) => p.points)) });
}
/** With fewer than two there is nothing left to play, whoever calls this looks for it */
export function leaveMatch(match: Match, place: number): Happening[] {
  const events: Happening[] = [];
  if (match.phase === 'fly' || (match.phase === 'ready' && match.settings.mode === 'voyage')) removeStar(match.world, place, events);
  if (match.phase === 'ready' && match.settings.mode !== 'voyage') match.world.stars = match.world.stars.filter((s) => s.id !== place);
  match.players = match.players.filter((p) => p.place !== place);
  match.minds = match.minds.filter((m) => m.place !== place);
  return events;
}
