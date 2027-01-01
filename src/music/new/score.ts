/**
 * Which tone comes when. There is a piece (piece.ts), and how much of it plays follows the round. Every other tone is
 * somebody's doing: it is clear glass above the piece, falls onto its beat, and the piece steps back for it. It reads the match, hears of
 * what happens, and tells somebody who can play (see ../play.ts) what to play. No clock and no chance at all: the same round gives the same music.
 */
import { NOBODY, RATE, type Happening, type Match, type World } from '../../sim/index.ts';
import type { Held, Note as Ordered } from '../make.ts';
import { wayOf } from '../way.ts';
import { ALONE, answerOf, BAR, BEAT, CHORDS, HOME, HOMES, LADDER, MENU, patternOf, PULSE, SIXTEENTH, STEPS, TRIUMPH, WAITING, type Step } from './piece.ts';

/** Parts of the piece. bed: the chord below everything. bright: the pattern with a harder touch. heart and brush: the beat. */
const PIECE = ['bed', 'pulse', 'pattern', 'bright', 'bass', 'second', 'heart', 'brush'] as const;
/** touch and tap: the two kinds of glass of the players. ring: glass that rings for long. low: the stroke when somebody is out. air: a dash. knock: a planet. drone: who holds on to one. key: the menu. */
export type Kind = (typeof PIECE)[number] | 'touch' | 'tap' | 'ring' | 'low' | 'air' | 'knock' | 'drone' | 'key';
export const ofPiece = (kind: Kind): boolean => (PIECE as readonly Kind[]).includes(kind);
export type Note = Ordered<Kind>;
export interface Band {
  play(note: Note): Held;
  /** The piece, and nothing else, gets softer: to so much of it, and from then on it comes back in so many seconds */
  stepBack(at: number, to: number, until: number, back: number): void;
}

/** Seconds it looks ahead, so that a slow picture is not heard */
const AHEAD = 0.3;
/** What somebody does waits for the next sixteenth, but never longer than this. Then it comes at once, and is hardly behind the one before. */
export const WAIT = 0.1;
/** Whoever takes the next one within so many seconds climbs on */
const CLIMB = 1.6;
/** Seconds in which a ring takes its spheres: until then they belong to its run */
const RUN = 0.7;
/** A planet goes on sounding for so long once everybody has let go: whoever holds on again at once finds it still there */
const LINGER = 0.3;
const DRONES = 2, DRONE_TONES = [50, 57, 62, 66, 69] as const;
/** Sixteenths until the piece comes back after somebody is out, and until the last chord if the round is over with it */
export const HUSH = 12, ARRIVES = 6;

/**
 * How far a round is, 0 at its beginning and about 1 when it is full and dangerous: spheres that belong to somebody, seconds, and how many are
 * out already. FROM: where each step of the piece begins. A round of four has the pattern after 6 seconds, the bass after 11, and all of it after 35.
 */
export const GROWS = { spheres: 0.6 / 25, seconds: 0.4 / 50, out: 0.15 } as const, FROM = [0, 0.04, 0.16, 0.3, 0.45, 0.65] as const;
/** Bars each step stays at least, and bars until it gets closer with two left */
const STAYS = 2, CLOSER = 4;

const PANS: readonly number[] = [-0.5, 0.35, -0.15, 0.55, -0.35, 0.15, -0.6, 0.45];
type Phase = 'menu' | Match['phase'];

export class Score {
  private readonly band: Band;
  private match: Match | null = null;
  private phase: Phase = 'menu';
  /** When the next sixteenth comes, which one of its bar it is, and which bar. Bars count on from the beginning of the round. */
  private next = 0;
  private sixteenth = 0;
  private bar = 0;
  private barAt = -9;
  /** The bar that is heard, and the one before it */
  private heard: [number, number] = [0, 0];
  /** Of STEPS, or of ALONE */
  private step = 0;
  private since = 0;
  private alone = false;
  private far = 0;
  /** The round it grows with */
  private round: World | null = null;
  private plays: Step = MENU[0]!;
  private bed = new Map<number, Held>();
  /** Until then there is silence */
  private hush = -9;
  private readonly drones = new Map<number, { held: Held; pitch: number; left: number }>();
  private readonly climbs = new Map<number, { at: number; rung: number }>();
  private readonly runs = new Map<number, { until: number; next: number; rung: number }>();
  private lately: { at: number; pitch: number }[] = [];
  /** To listen to the steps one after another, without a round: which one plays in this bar */
  show: ((bar: number) => Step) | null = null;

  constructor(band: Band) { this.band = band; }

  private play(kind: Kind, at: number, pitch: number, loud: number, pan = 0, who: number = NOBODY): Held { return this.band.play({ kind, at, pitch, loud, pan, who }); }
  /** The first sixteenth from then on */
  private onBeat(at: number): number { return this.next + Math.ceil((at - this.next) / SIXTEENTH - 1e-6) * SIXTEENTH; }
  /** When somebody's tone comes */
  private soon(at: number): number { const beat = this.onBeat(at); return beat - at <= WAIT ? beat : at; }
  private get stars() { return this.match?.world.stars.filter((s) => s.out === NOBODY) ?? []; }

  // The piece

  /** From time to time, at least every tenth of a second. match: null in the menus. */
  tick(at: number, match: Match | null): void {
    this.match = match;
    // Long silent, or only chosen now
    if (this.next < at - 1) { this.next = at; this.sixteenth = 0; }
    this.enter(at, match?.phase ?? 'menu');
    if (this.phase === 'fly' && match!.world !== this.round) this.join();
    this.planets(at);
    switch (this.phase) {
      case 'ready': this.countIn(at, at + match!.left / RATE); return;
      case 'over': return;
      default:
    }
    while (this.next < at + AHEAD) {
      if (this.sixteenth === 0) this.begin();
      // Whoever could not look for a while goes on where the beat is now
      if (this.next > at - 0.02) this.sound(this.next);
      this.next += SIXTEENTH;
      this.sixteenth = (this.sixteenth + 1) % BAR;
      if (!this.sixteenth) this.bar++;
    }
  }
  private enter(at: number, phase: Phase): void {
    const before = this.phase;
    if (phase === before) return;
    this.phase = phase;
    if (phase === 'ready') { this.next = at; this.bar = 0; this.sixteenth = 0; this.lay(at, WAITING, 0.6); return; }
    // Out of a round that was not finished, or of its end
    if (phase === 'menu' && before !== 'done' && before !== 'fly') { this.next = Math.max(this.next, at + 0.05); this.bar = 0; this.sixteenth = 0; }
  }
  /** It comes into a round that goes on already: with the step that fits, and from the next bar on */
  private join(): void {
    this.fresh();
    const { tick, stars } = this.match!.world, outs = stars.filter((s) => s.out !== NOBODY).map((s) => s.out);
    this.grow();
    const bars = (from: number): number => (tick - from) / RATE / (BAR * SIXTEENTH);
    this.step = this.alone ? Math.min(ALONE.length - 1, Math.floor(bars(Math.max(...outs)) / CLOSER)) : FROM.filter((from) => this.far >= from).length - 1;
    this.since = this.bar;
  }
  /** Nothing is known of a round yet */
  private fresh(): void {
    this.round = this.match?.world ?? null;
    this.step = 0; this.since = this.bar; this.far = 0; this.alone = false; this.hush = -9;
    this.climbs.clear(); this.runs.clear();
  }
  /** Before a round the pulse comes alone, so that the round begins on a beat */
  private countIn(at: number, go: number): void {
    const beat = BEAT * SIXTEENTH;
    for (let k = Math.min(4, Math.floor((go - this.next) / beat)); k > 0; k--) {
      const when = go - k * beat;
      if (when < this.next - 0.02) continue;
      if (when > at + AHEAD) return;
      this.play('pulse', Math.max(at, when), PULSE, 0.3 + 0.08 * (4 - k));
      this.next = when + beat / 2;
    }
  }
  /** Long tones that are in both chords simply stay */
  private lay(at: number, pitches: readonly number[], loud: number): void {
    for (const [pitch, held] of this.bed) { if (loud && pitches.includes(pitch)) held.level(at, loud); else { held.end(at); this.bed.delete(pitch); } }
    if (loud) pitches.forEach((pitch, i) => { if (!this.bed.has(pitch)) this.bed.set(pitch, this.play('bed', at, pitch, loud, [0, -0.3, 0.3][i])); });
  }
  /** How far the round is. It never goes back, whatever happens to the spheres. */
  private grow(): void {
    const { match } = this, { world } = match!, owned = world.spheres.filter((s) => s.owner >= 0).length, all = world.stars.length, left = this.stars.length;
    // In a voyage nobody is against anybody, so it does not get closer with two left
    const way = wayOf(match!);
    this.far = Math.max(this.far, way ?? owned * GROWS.spheres + (world.tick / RATE) * GROWS.seconds + (1 - left / all) * GROWS.out);
    const alone = way === null && all > 2 && left <= 2;
    if (alone && !this.alone) { this.alone = true; this.step = 0; this.since = this.bar; return; }
    const wants = this.alone ? this.step + Number(this.bar - this.since >= CLOSER) : this.step + Number(this.bar - this.since >= STAYS && this.far >= (FROM[this.step + 1] ?? Infinity));
    const step = Math.min(wants, (this.alone ? ALONE : STEPS).length - 1);
    if (step !== this.step) { this.step = step; this.since = this.bar; }
  }
  /** A bar begins. Only here anything joins in or goes. */
  private begin(): void {
    if (this.phase === 'fly' && this.match) this.grow();
    this.plays = this.show?.(this.bar) ?? (this.phase === 'fly' ? (this.alone ? ALONE : STEPS)[this.step]! : MENU[Math.floor(this.bar / CHORDS.length) % MENU.length]!);
    this.barAt = this.next; this.heard = [this.bar, this.heard[0]];
    const bar = this.bar % CHORDS.length;
    // The D stays from chord to chord. Once in eight bars it comes anew: the first time it may not have been made yet.
    if (!bar) this.lay(this.next, [], 0);
    this.lay(this.next, CHORDS[bar]!.bed, this.plays.bed);
  }
  private sound(at: number): void {
    const { plays, sixteenth, bar } = this, chord = CHORDS[bar % CHORDS.length]!, eighth = Math.floor(sixteenth / 2), onBeat = sixteenth % BEAT === 0;
    if (sixteenth % 2) {
      const answer = plays.answer ? answerOf(bar, eighth) : null;
      if (answer !== null) this.play(plays.bright ? 'bright' : 'pattern', at, chord.over[answer]!, plays.answer!, 0.45);
      return;
    }
    if (onBeat || plays.close) this.play('pulse', at, PULSE, plays.pulse * (sixteenth === 0 ? 1 : onBeat ? 0.8 : 0.5));
    const tone = plays.pattern ? patternOf(bar)[eighth]! : null;
    // The top is what one hums, so it is a little louder
    if (tone !== null) this.play(plays.bright ? 'bright' : 'pattern', at, chord.over[tone]!, plays.pattern! * (tone === 4 ? 1.15 : onBeat ? 0.95 : 0.78), -0.25 + tone * 0.06);
    if (plays.bass) {
      if (plays.close) { if (onBeat) this.play('bass', at, chord.bass[0]![1], plays.bass * (sixteenth === 0 ? 1 : 0.7)); }
      else for (const [when, pitch, loud] of chord.bass) if (when === eighth) this.play('bass', at, pitch, plays.bass * loud);
    }
    if (plays.second) for (const [when, pitch, loud] of chord.second) if (when === eighth) this.play('second', at, pitch, plays.second * loud, 0.2);
    if (plays.heart && onBeat) {
      if (sixteenth % 12 === 0) this.play('heart', at, chord.bass[0]![1], plays.heart * (sixteenth ? 0.75 : 1));
      else this.play('brush', at, 98, plays.heart * 0.6, 0.15);
    }
  }

  // What people do

  /** Planets sound while somebody holds on to them, large ones low: quiet, and in tones that fit to every chord */
  private planets(at: number): void {
    const planets = this.match?.world.planets ?? [], held = new Set(this.phase === 'fly' ? this.stars.filter((s) => s.hold !== NOBODY).map((s) => s.hold) : []);
    for (const [planet, drone] of this.drones) {
      if (held.has(planet)) { drone.left = Infinity; continue; }
      if (drone.left === Infinity) drone.left = at + LINGER;
      if (at >= drone.left || this.phase !== 'fly') { drone.held.end(at); this.drones.delete(planet); }
    }
    for (const planet of held) {
      if (this.drones.has(planet) || this.drones.size >= DRONES) continue;
      const { size, x } = planets[planet]!, pitch = nearest(DRONE_TONES, 62 - 9 * Math.log2(size / 1.25));
      // The same tone twice only gets louder
      if ([...this.drones.values()].some((d) => d.pitch === pitch)) continue;
      this.drones.set(planet, { held: this.play('drone', at, pitch, 0.6, Math.max(-0.6, Math.min(0.6, x / (this.match!.world.sky.width / 2) - 1))), pitch, left: Infinity });
    }
  }
  /** A tone in the voice of a place. What comes together is never the same tone, and each is a little softer. */
  private voice(at: number, who: number, rung: number, loud: number): void {
    const top = LADDER.length - 1;
    this.lately = this.lately.filter((n) => n.at > at - 0.25);
    let here = Math.max(0, Math.min(top, rung));
    const taken = (r: number): boolean => this.lately.some((n) => Math.abs(n.at - at) < 0.04 && n.pitch === LADDER[r]);
    for (let tries = 0; tries <= top && taken(here); tries++) here = here ? here - 1 : top;
    const pitch = LADDER[here]!, among = this.lately.length;
    this.lately.push({ at, pitch });
    this.play(who % 2 === 1 ? 'tap' : 'touch', at, pitch, loud / (1 + 0.25 * among), who === NOBODY ? 0 : PANS[who % 8]!, who);
  }
  private back(at: number, to: number, seconds: number): void { if (at >= this.hush) this.band.stepBack(at, to, at + seconds, 0.3); }

  private take(at: number, who: number, from: number): void {
    const run = this.runs.get(who);
    if (run && at < run.until) {
      // As many tones as it takes spheres, until the ladder ends
      if (run.rung >= LADDER.length) return;
      const when = Math.max(this.soon(at), run.next);
      this.voice(when, who, run.rung, 0.75);
      // Of very many the last ones come quicker
      run.next = when + SIXTEENTH / (run.rung > 6 ? 2 : 1); run.rung++;
      return;
    }
    // What somebody else has lost goes over with the sound of that, and not with one for each sphere
    if (from !== NOBODY) return;
    const climb = this.climbs.get(who), rung = climb && at - climb.at < CLIMB ? climb.rung + 1 : HOMES[who % 8]!, when = this.soon(at);
    this.climbs.set(who, { at, rung: Math.min(rung, LADDER.length - 1) });
    this.voice(when, who, rung, this.phase === 'over' ? 0.45 : 0.85);
    this.back(when, 0.52, 0.25);
  }
  /**
   * The strongest moment. The piece stops, a deep stroke, the voice of whoever is out falls, and between its tones that of whoever did it
   * rises. Then the piece comes back with its next chord. If that was the end of the round, the chord is the one it has been waiting for.
   */
  private out(at: number, who: number, by: number, over: boolean): void {
    const again = at < this.hush, chord = CHORDS[this.heard[this.barAt > at ? 1 : 0]! % CHORDS.length]!, length = over ? ARRIVES : HUSH;
    this.play('low', at, chord.bass[0]![1], again ? 0.65 : 1);
    const beat = this.onBeat(at), down = HOMES[who % 8]!, up = by === NOBODY ? 0 : HOMES[by % 8]! - 3, apart = over ? 1 : 2;
    [0, 1, 3, 4].forEach((rungs, i) => this.voice(i ? beat + i * apart * SIXTEENTH : at, who, down - rungs, 0.8 - i * 0.12));
    if (by !== NOBODY && by !== who) [0, 1, 2, 3].forEach((rungs) => this.voice(beat + (over ? 2 + rungs : 5 + rungs * 2) * SIXTEENTH, by, up + rungs, 0.55 + rungs * 0.1));
    const comes = again && !over ? Math.max(this.hush, beat + ARRIVES * SIXTEENTH) : beat + length * SIXTEENTH;
    // A bar that had not begun yet is the next one
    if (!again && this.sixteenth && this.barAt <= at) this.bar++;
    this.hush = comes; this.next = comes; this.sixteenth = 0;
    this.lay(at, [], 0);
    this.band.stepBack(at, 0, comes, 0);
  }
  /** All tones of a chord, from below, one just after the other */
  private open(at: number, pitches: readonly number[], loud: number, apart = 0.025): void { pitches.forEach((pitch, i) => this.play('ring', at + i * apart, pitch, loud * (i ? 1 : 0.9), ((i * 2) % 5) * 0.2 - 0.4)); }

  happened(at: number, events: readonly Happening[], match: Match | null): void {
    this.match = match ?? this.match;
    const over = events.some((e) => e.type === 'over');
    for (const e of events) {
      switch (e.type) {
        case 'take': if (e.star >= 0) this.take(at, e.star, e.from); break;
        case 'ring':
          this.runs.set(e.star, { until: at + RUN, next: 0, rung: 1 });
          this.play('ring', at, LADDER[0]!, 0.8, PANS[e.star % 8]!, e.star);
          this.back(at, 0.42, 0.9);
          break;
        // Only air, and at once. The piece makes a little room for it, or in double time nobody would hear it.
        case 'dash': this.play('air', at, LADDER[HOMES[e.star % 8]!]!, 0.9, PANS[e.star % 8]!, e.star); this.back(at, 0.6, 0.18); break;
        // Gone here and there again: air, and their voice from far below to far above, or from above if they went in at the orange end
        case 'through': { const from = this.onBeat(at), home = HOMES[e.star % 8]!; this.play('air', at, LADDER[home]!, 0.5, PANS[e.star % 8]!, e.star); (e.mouth ? [3, -1] : [-1, 3]).forEach((rungs, i) => this.voice(from + i * SIXTEENTH, e.star, home + rungs, 0.6)); break; }
        // Before a round whoever presses hears their own voice. In it nothing happens yet, and it sounds like that.
        case 'refused':
          if (this.match?.phase === 'ready') this.voice(at, e.star, HOMES[e.star % 8]!, 0.6);
          else this.play('knock', at, 62, 0.25, PANS[e.star % 8]!, e.star);
          break;
        case 'bump': this.play('knock', at, 57, 0.6, PANS[e.star % 8]!, e.star); break;
        // Off a sphere that flies away: a small knock, and quietly the voice of whoever it was
        case 'push': { const when = this.soon(at); this.play('knock', when, 62, 0.35, PANS[e.star % 8]!, e.star); this.voice(when, e.star, HOMES[e.star % 8]! - 1, 0.35); break; }
        // Springy things and balls knock higher the harder they are met
        case 'cushion': this.play('knock', at, 50, 0.3 + 0.35 * e.hard, PANS[e.star % 8]!, e.star); break;
        // Light that comes as a wave: low, and air above it
        case 'flare': this.play('low', at, 38, 0.3); this.play('air', at, LADDER[2]!, 0.35); break;
        case 'meet': this.play('knock', at, 69, 0.12 + 0.35 * e.hard, PANS[e.star % 8]!, e.star); break;
        // The larger the lower. The edge of the sky says nothing.
        case 'bounce': if (e.planet !== NOBODY) this.play('knock', at, nearest([42, 45, 50, 54, 57], 55 - 8 * Math.log2((this.match?.world.planets[e.planet]?.size ?? 3) / 2.5)), 0.6, PANS[e.star % 8]!, e.star); break;
        case 'out': this.out(at, e.star, e.by, over); break;
        case 'go': this.start(at); break;
        // It opens and comes to rest. Nobody is left: only the chord.
        case 'over': {
          const arrives = Math.max(at + 0.1, this.hush), won = this.stars.length > 0;
          this.phase = 'over';
          this.lay(arrives, HOME.bed, 0.8);
          this.play('low', arrives, HOME.low, won ? 0.55 : 0.35);
          this.open(arrives, HOME.chord, won ? 0.48 : 0.3);
          break;
        }
        // Through the goal: one voice climbs as high as it goes
        case 'reach': { const from = this.onBeat(at); [0, 2, 4, 6].forEach((rungs, i) => this.voice(from + i * 2 * SIXTEENTH, e.star, HOMES[e.star % 8]! + rungs, 0.75)); break; }
        // The beacon shines for everybody: glass opens upwards. A barrier goes: two of them. A piece of the goal: the more, the higher.
        case 'beacon': this.open(this.soon(at), [LADDER[0]!, LADDER[3]!, LADDER[5]!, LADDER[7]!], 0.55, SIXTEENTH); this.back(at, 0.42, 0.9); break;
        case 'open': this.play('knock', at, 57, 0.4, PANS[e.star % 8]!, e.star); this.open(this.soon(at), [LADDER[2]!, LADDER[4]!], 0.45, SIXTEENTH); break;
        case 'fragment': { const from = this.onBeat(at), up = HOMES[e.star % 8]! - e.left; [0, 2, ...(e.left ? [] : [4])].forEach((rungs, i) => this.voice(from + i * SIXTEENTH, e.star, up + rungs, 0.75)); this.back(at, 0.52, 0.4); break; }
        // Points arrive, each a little higher than the one before
        case 'count': this.voice(at, NOBODY, 3 + e.n, 0.5); break;
        case 'done': this.triumph(at, match?.winner ?? NOBODY); break;
        default:
      }
    }
  }
  /** Every round begins quietly again, with the first bar */
  private start(at: number): void {
    this.phase = 'fly'; this.next = at; this.sixteenth = 0; this.bar = 0;
    this.fresh();
    this.open(at, [66, 78], 0.4, SIXTEENTH);
  }
  /** The match is won: the tune of the piece in the voice of the winner, and it arrives */
  private triumph(at: number, who: number): void {
    this.phase = 'done';
    this.lay(at, HOME.bed, 0.8);
    this.play('low', at, HOME.low, 0.7);
    TRIUMPH.chords.forEach(([when, chord], i) => this.open(at + when * SIXTEENTH, chord, i === 3 ? 0.55 : 0.42));
    TRIUMPH.melody.forEach(([when, pitch]) => {
      this.play(who % 2 === 1 ? 'tap' : 'touch', at + when * SIXTEENTH, pitch, 0.8, 0, who);
      this.play('ring', at + when * SIXTEENTH, pitch, 0.3, 0, who);
    });
    this.play('low', at + 36 * SIXTEENTH, HOME.low, 0.7);
    // Then it goes on quietly, as in the menus
    this.next = at + 3 * BAR * SIXTEENTH; this.sixteenth = 0; this.bar = 0;
  }
  /** In a menu: something was chosen, or the next one */
  key(at: number, big: boolean): void { this.play('key', at, big ? 81 : 74, big ? 0.7 : 0.45); if (big) this.play('key', at + 0.08, 86, 0.5); }
}
const nearest = (tones: readonly number[], pitch: number): number => tones.reduce((best, t) => (Math.abs(t - pitch) < Math.abs(best - pitch) ? t : best));
