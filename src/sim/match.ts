/** Rounds one after another until somebody has enough points. */
import { newMind, think } from './bot.ts';
import { MAPS } from './maps.ts';
import { GLORY, goalOf, landing, MOST_PLAYERS, PAUSE, SKY, skyOf, type Grade } from './numbers.ts';
import { createRng, seedOf, shuffled } from './rng.ts';
import { NOBODY, type Happening, type Match, type Player, type Settings, type World } from './types.ts';
import { createWorld, removeStar, stepWorld } from './world.ts';

export interface Seat { place: number; bot: Grade | null }

const playerOf = ({ place, bot }: Seat): Player => ({ place, bot, points: 0, won: 0, share: 0 });

export function createMatch(seats: readonly Seat[], settings: Settings, seed: number, shape: number = SKY.width / SKY.height): Match {
  const rng = createRng(seed);
  const match: Match = {
    settings, rng, shape, goal: goalOf(seats.length, settings.length), players: seats.map(playerOf), deck: [], round: 0, phase: 'ready', left: 0, past: 0,
    world: null as unknown as World, winner: NOBODY, minds: [],
  };
  nextRound(match);
  match.left = PAUSE.first;
  return match;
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
  match.world = createWorld(draw(match), match.players.map((p) => p.place), seedOf(match.rng), skyOf(match.shape));
  match.minds = match.players.filter((p) => p.bot).map((p) => newMind(p.place, seedOf(match.rng)));
  match.phase = 'ready';
  match.left = PAUSE.ready;
  match.past = 0;
  for (const p of match.players) p.won = 0;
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
export function leaderOf(match: Pick<Match, 'players' | 'goal'>): number {
  const most = Math.max(...match.players.map((p) => p.points)), first = match.players.filter((p) => p.points === most);
  return most >= match.goal && first.length === 1 ? first[0]!.place : NOBODY;
}

/** Goes on by one step. pressed: the places of the people who have pressed since the last one, computer players press by themselves. */
export function stepMatch(match: Match, pressed: readonly number[]): Happening[] {
  const events: Happening[] = [];
  switch (match.phase) {
    case 'ready':
      // Whoever presses now looks for their star, so it shows itself
      for (const star of pressed) events.push({ type: 'refused', star });
      if (--match.left <= 0) { match.phase = 'fly'; events.push({ type: 'go' }); }
      return events;
    case 'fly': {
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
  if (match.phase === 'fly') removeStar(match.world, place, events);
  if (match.phase === 'ready') match.world.stars = match.world.stars.filter((s) => s.id !== place);
  match.players = match.players.filter((p) => p.place !== place);
  match.minds = match.minds.filter((m) => m.place !== place);
  return events;
}
