/**
 * Which tone comes when: the music of the spheres, without any sound of its own. It reads the match, hears of what happens, and tells
 * somebody who can play (see play.ts) what to play. No clock and no Math.random(): the same round gives the same music.
 */
import { NOBODY, type Happening, type Match } from '../../sim/index.ts';
import { wayOf } from '../way.ts';

/**
 * bed: the chord below everything. drone: a planet that somebody holds on to. voice: a sphere that sounds by itself. touch: somebody has
 * done something. ring, low, air: what belongs to a ring, to being out and to a dash. key: the menu. bass, chord: only with a beat.
 */
export type Kind = 'bed' | 'drone' | 'voice' | 'touch' | 'ring' | 'low' | 'air' | 'key' | 'bass' | 'chord';
export interface Note {
  kind: Kind; /** Seconds */ at: number; /** As in MIDI, 69 is 440 Hz */ pitch: number; /** 0 to 1 */ loud: number;
  /** -1 left to 1 right */ pan: number;
  /** The place whose voice it is, or NOBODY */ who: number;
  /** How long it is meant to sound. Infinity: until it is ended. */ seconds: number;
}
export interface Held { end(at: number): void; level(at: number, loud: number): void }
export interface Band { play(note: Note): Held }

/** How a character moves. What it sounds like stands next to it in this folder. */
export interface Style {
  /** The lowest D, C ... of the key */
  key: number;
  /** Seconds between two steps of a beat, 0: everything comes when it likes */
  beat: number;
  /** Seconds between two gestures, in an empty and in a full sky */
  sparse: number; dense: number;
  /** Tones of a gesture at most, and seconds between them */
  gesture: number; apart: readonly [number, number];
  /** How long a tone of a sphere is, and how many of them may sound at once */
  length: readonly [number, number]; most: number;
  /** Loudness of the bed, and how many tones it has */
  bed: number; tones: number;
}

/** Steps of the major scale. Never two that are next to each other on a piano: whatever sounds together is soft. The first is the lowest. */
const CHORDS = {
  home: [0, 4, 7, 2, 9], six: [9, 0, 4, 7, 2], four: [5, 9, 0, 2, 7], two: [2, 5, 9, 0, 7], five: [7, 0, 2, 9, 5], three: [4, 7, 11, 2],
} as const;
type Chord = keyof typeof CHORDS;
const AFTER: Record<Chord, readonly Chord[]> = {
  home: ['six', 'four', 'three', 'two'], six: ['four', 'two', 'five', 'three'], four: ['home', 'five', 'six', 'two'], two: ['five', 'four', 'six'], five: ['home', 'six', 'four'], three: ['six', 'four'],
};
/** Seconds a chord stays */
export const STAYS = [16, 28] as const;
/** In the middle of the voice of each place, above the key. Neighbours at a table are far from each other. */
const VOICES: readonly number[] = [24, 31, 19, 28, 22, 34, 26, 16];
const PANS: readonly number[] = [-0.5, 0.35, -0.15, 0.55, -0.35, 0.15, -0.6, 0.45];
/** Seconds it looks ahead, so that a slow picture is not heard */
const AHEAD = 0.3;
/** A planet goes on sounding for so long once everybody has let go: whoever holds on again at once finds it still there */
const LINGER = 0.5;
const HIGHEST = 86;
const DRONES = 3, SPEAKERS = 3;

export class Score {
  private readonly style: Style;
  private readonly band: Band;
  private seed: number;
  private chord: Chord = 'home';
  private last: Chord = 'six';
  private until = -1;
  private bed: Held[] = [];
  private bedLevel = 0;
  private readonly drones = new Map<number, { held: Held; pitch: number; left: number }>();
  private sounding: { pitch: number; until: number }[] = [];
  private touches: number[] = [];
  private next = 0;
  private step = 0;
  private dim = -9;
  private match: Match | null = null;
  private speakers: number[] = [];
  private lately: number[] = [];

  constructor(style: Style, band: Band, seed: number) { this.style = style; this.band = band; this.seed = seed >>> 0; }

  private random(): number { this.seed = (this.seed + 0x6d2b79f5) >>> 0; let t = this.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; }
  private between(a: number, b: number): number { return a + (b - a) * this.random(); }
  private pick<T>(list: readonly T[]): T { return list[Math.floor(this.random() * list.length)]!; }

  /** The tone of the chord that is nearest to this pitch */
  private near(pitch: number, tones: readonly number[] = CHORDS[this.chord]): number {
    let best = 0, least = 99;
    for (const tone of tones) { const at = pitch + ((((this.style.key + tone - pitch) % 12) + 18) % 12) - 6, far = Math.abs(at - pitch); if (far < least) { least = far; best = at; } }
    // Small speakers have nothing below that, and above it gets shrill
    return best < this.style.key ? best + 12 : best > HIGHEST ? best - 12 : best;
  }
  /** Every sphere has its tone in the voice of whoever it belongs to, and keeps it as long as the chord stays */
  private tone(who: number, sphere: number): number { return this.near(this.style.key + 12 + (who === NOBODY ? 33 : VOICES[who % 8]!) + ((sphere * 5) % 11) - 5); }
  private pan(who: number): number { return who === NOBODY ? this.between(-0.5, 0.5) : PANS[who % 8]!; }
  private play(kind: Kind, at: number, pitch: number, loud: number, who: number = NOBODY, seconds = 1, pan = this.pan(who)): Held { return this.band.play({ kind, at, pitch, loud, pan, who, seconds }); }

  private get stars() { return this.match?.world.stars.filter((s) => s.out === NOBODY) ?? []; }
  /** 0 to 1, how much is going on. The last two of several are nearly alone. */
  private get full(): number {
    const { match, stars } = this;
    if (!match || match.phase !== 'fly') return 0;
    const way = wayOf(match);
    if (way !== null) return way;
    const spheres = match.world.spheres.filter((s) => !s.coming && s.owner !== NOBODY).length, full = Math.min(1, 0.55 * Math.min(1, spheres / 20) + 0.45 * ((stars.length - 1) / 7));
    return this.alone ? full * 0.25 : full;
  }
  /** What a single tone may be loud: the more go on, the softer each, so that all of it stays as loud as before. Alone in the menus it may be more. */
  private room(less: number): number { return this.match ? 1 - less * this.full : 1.3; }
  private get alone(): boolean { return !!this.match && !this.match.world.trip && this.match.world.stars.length > 2 && this.stars.length <= 2; }

  // What goes on

  /** From time to time, at least every tenth of a second. match: null in the menus. */
  tick(at: number, match: Match | null): void {
    this.match = match;
    const to = at + AHEAD;
    if (to >= this.until) this.change(Math.max(at, this.until), this.pick(AFTER[this.chord].filter((c) => c !== this.last)));
    this.planets(at);
    this.bedded(at);
    if (this.next < at) this.next = at + 0.05;
    while (this.next < to) this.style.beat ? this.beat() : this.gesture();
  }

  private change(at: number, chord: Chord): void {
    const { style } = this;
    this.last = this.chord; this.chord = chord;
    this.until = at + (style.beat ? Math.round(this.between(...STAYS) / (style.beat * 12)) * style.beat * 12 : this.between(...STAYS));
    for (const held of this.bed) held.end(at);
    const tones = CHORDS[chord], low = style.key + tones[0];
    // Wide apart: the lowest, something in the middle, and one above it
    const pitches = [low, this.near(low + 12 + this.pick([5, 7, 10])), this.near(style.key + 25 + this.pick([0, 3, 7]), tones.slice(1)), this.near(style.key + 33 + this.pick([0, 3]), tones.slice(1))];
    this.bedLevel = this.level(at);
    this.bed = [...new Set(pitches)].slice(0, style.tones).map((pitch, i) => this.play('bed', at, pitch, this.bedLevel * (i ? 0.75 : 1), NOBODY, Infinity, [0, -0.3, 0.35, 0][i]!));
    for (const [planet, drone] of this.drones) {
      const pitch = this.near(drone.pitch);
      if (pitch === drone.pitch) continue;
      drone.held.end(at);
      this.drones.set(planet, { held: this.play('drone', at, pitch, 0.8 * this.room(0.42), NOBODY, Infinity, 0), pitch, left: drone.left });
    }
    this.speakers = [];
  }
  /** Below many tones the bed gets softer, so that all of it together stays as loud as before. After somebody is out it holds its breath. */
  private level(at: number): number { return this.style.bed * (this.alone ? 0.7 : this.room(0.42)) * (at - this.dim < 1.6 ? 0.45 : 1); }
  private bedded(at: number): void {
    const level = this.level(at);
    if (Math.abs(level - this.bedLevel) < 0.04) return;
    this.bedLevel = level;
    this.bed.forEach((held, i) => held.level(at, level * (i ? 0.75 : 1)));
  }
  /** Planets sound while somebody holds on to them, large ones low. Never more than three: whoever holds on to a fourth one hears those. */
  private planets(at: number): void {
    const planets = this.match?.world.planets ?? [], held = new Set(this.match?.phase === 'fly' ? this.stars.filter((s) => s.hold !== NOBODY).map((s) => s.hold) : []);
    for (const [planet, drone] of this.drones) {
      if (held.has(planet)) { drone.left = Infinity; continue; }
      if (drone.left === Infinity) drone.left = at + LINGER;
      if (at >= drone.left || !this.match) { drone.held.end(at); this.drones.delete(planet); }
    }
    for (const planet of held) {
      if (this.drones.has(planet) || this.drones.size >= DRONES) continue;
      const pitch = this.near(this.style.key + 12 + Math.max(-7, Math.min(14, 12 - 9 * Math.log2(planets[planet]!.size / 1.25))) );
      // The same tone twice only gets louder
      if ([...this.drones.values()].some((d) => d.pitch === pitch)) continue;
      this.drones.set(planet, { held: this.play('drone', at, pitch, 0.8 * this.room(0.42), NOBODY, Infinity, Math.max(-0.6, Math.min(0.6, planets[planet]!.x / (this.match!.world.sky.width / 2) - 1))), pitch, left: Infinity });
    }
  }

  // Spheres that sound by themselves

  /** Three of all stars at most have something to say at a time. In the menus it is anybody. */
  private speaker(): { who: number; sphere: number } {
    const spheres = this.match?.world.spheres.filter((s) => !s.coming) ?? [], stars = this.stars.map((s) => s.id);
    if (!stars.length || this.match!.phase !== 'fly') return { who: Math.floor(this.random() * 8), sphere: Math.floor(this.random() * 11) };
    this.speakers = this.speakers.filter((s) => stars.includes(s));
    if (!this.speakers.length || this.random() < 0.12) this.speakers = stars.map((s) => ({ s, by: this.random() })).sort((a, b) => a.by - b.by).slice(0, SPEAKERS).map(({ s }) => s);
    const who = this.pick(this.speakers), own = spheres.filter((s) => s.owner === who && !this.lately.includes(s.id)), free = spheres.filter((s) => s.owner === NOBODY);
    if (own.length) { const { id } = this.pick(own); this.lately = [id, ...this.lately].slice(0, 4); return { who, sphere: id }; }
    return free.length ? { who: NOBODY, sphere: this.pick(free).id } : { who, sphere: 0 };
  }
  private voice(at: number, who: number, sphere: number, loud: number): void {
    const { style } = this;
    this.sounding = this.sounding.filter((s) => s.until > at);
    if (this.sounding.length >= style.most) return;
    let pitch = this.tone(who, sphere);
    // Not twice the same at once, and no close neighbours
    if (this.sounding.some((s) => Math.abs(s.pitch - pitch) < 3)) pitch = this.near(pitch + (this.random() < 0.5 ? 5 : -5));
    if (this.sounding.some((s) => Math.abs(s.pitch - pitch) < 2)) return;
    const seconds = this.between(...style.length);
    this.sounding.push({ pitch, until: at + seconds * 0.7 });
    this.play('voice', at, pitch, loud, who, seconds);
  }
  private gesture(): void {
    const { style, full } = this, { who, sphere } = this.speaker(), many = 1 + Math.floor(this.random() * style.gesture * (0.45 + 0.55 * full));
    let at = this.next;
    for (let i = 0; i < many; i++) { this.voice(at, who, sphere + i * 3, this.between(0.45, 0.8) * this.room(0.52) * (1 - i * 0.12)); at += this.between(...style.apart); }
    const mean = style.sparse + (style.dense - style.sparse) * Math.sqrt(full);
    this.next = at + mean * this.between(0.5, 1.5) * (this.alone ? 1.3 : 1) + (this.random() < 0.1 ? mean : 0);
  }
  /** Twelve steps are a bar: four slow beats of three */
  private beat(): void {
    const { style, full } = this, at = this.next, place = this.step % 12, bar = Math.floor(this.step / 12), tones = CHORDS[this.chord], low = style.key + tones[0];
    // A little late now and then, as by hand
    const hand = (): number => at + this.between(0, 0.018);
    if (place === 0) this.play('bass', hand(), low, 0.8, NOBODY, 3, 0);
    if (place === 8 && this.random() < 0.3 + 0.3 * full) this.play('bass', hand(), this.near(low + 7), 0.5, NOBODY, 1.4, 0);
    if ((place === 3 || (place === 9 && bar % 2)) && this.random() < (this.alone ? 0.35 : 0.75)) {
      const from = this.pick([12, 15, 17]) - tones[0], loud = this.between(0.4, 0.6);
      [0, 5, 10].map((up) => this.near(low + from + up, tones.slice(1))).filter((p, i, all) => all.indexOf(p) === i).forEach((pitch, i) => this.play('chord', hand() + i * 0.022, pitch, loud, NOBODY, 2.5, i * 0.25 - 0.25));
    }
    const mean = style.sparse + (style.dense - style.sparse) * Math.sqrt(full);
    if (this.random() < (style.beat / mean) * (place % 3 === 2 ? 1.7 : place % 3 ? 0.5 : 0.8)) { const { who, sphere } = this.speaker(); this.voice(hand(), who, sphere, this.between(0.45, 0.8) * this.room(0.52)); }
    this.step++;
    this.next += style.beat;
  }

  // What happens

  /** Of much at once only the first is heard clearly, the others are in it */
  private touch(at: number, who: number, pitch: number, loud: number, seconds = 1.6): void {
    this.touches = this.touches.filter((t) => t > at - 0.5);
    if (this.touches.length > 3) return;
    const part = (loud * this.room(0.52)) / (1 + 0.5 * this.touches.length);
    this.touches.push(at);
    this.play('touch', at, pitch, part, who, seconds);
  }
  happened(at: number, events: readonly Happening[], match: Match | null): void {
    this.match = match ?? this.match;
    for (const e of events) {
      switch (e.type) {
        // What is handed on comes with one sound, and not with one for each sphere
        case 'take': if (e.from < 0 && e.star >= 0) this.touch(at, e.star, this.tone(e.star, e.sphere), 0.75); break;
        // Two tones upwards and a breath
        case 'dash': {
          const from = this.near(this.style.key + 12 + VOICES[e.star % 8]! - 4);
          this.touch(at, e.star, from, 0.5, 0.7); this.touch(at + 0.09, e.star, this.near(from + 7), 0.6, 1);
          this.play('air', at, from, 0.6, e.star, 0.5);
          break;
        }
        // Gone here and there again: upwards, or downwards from the orange end
        case 'through': { const from = this.near(this.style.key + 12 + VOICES[e.star % 8]! - 4); (e.mouth ? [12, 0] : [0, 12]).forEach((up, i) => this.touch(at + i * 0.1, e.star, this.near(from + up), 0.5, 0.9)); break; }
        case 'refused': this.play('key', at, this.near(this.style.key + 12), 0.35, e.star, 0.3); break;
        case 'push': this.touch(at, e.star, this.near(this.style.key + 19), 0.4, 0.6); break;
        case 'cushion': this.touch(at, e.star, this.near(this.style.key + 7), 0.25 + 0.3 * e.hard, 0.6); break;
        case 'flare': this.play('low', at, this.near(this.style.key), 0.4, NOBODY, 2, 0); this.play('air', at, this.near(this.style.key + 12), 0.4, NOBODY, 0.8); break;
        case 'meet': this.touch(at, e.star, this.near(this.style.key + 26), 0.1 + 0.3 * e.hard, 0.4); break;
        case 'bump': this.touch(at, e.star, this.near(this.style.key + 14), 0.6, 0.8); break;
        // There it is, for whoever is quick
        case 'whole': this.play('ring', at, this.near(this.style.key + 26), 0.3, NOBODY, 3, 0); break;
        // The whole chord opens, from below
        case 'ring': for (let i = 0; i < 4; i++) this.play('ring', at + i * 0.13, this.near(this.style.key + 21 + i * 6), 0.6 - i * 0.07, e.star, 3, -0.45 + i * 0.3); break;
        // Three tones downwards in the voice of whoever it was, a low one below, and the bed holds its breath
        case 'out': {
          const top = this.near(this.style.key + 12 + VOICES[e.star % 8]! - 2);
          [0, -5, -10].forEach((down, i) => this.play('touch', at + i * 0.3, this.near(top + down), 0.62 - i * 0.1, e.star, 2.2));
          this.play('low', at + 0.1, this.near(this.style.key), 0.7, NOBODY, 4, 0);
          this.dim = at;
          break;
        }
        case 'go': this.play('ring', at, this.near(this.style.key + 24), 0.45, NOBODY, 3, -0.2); this.play('ring', at + 0.16, this.near(this.style.key + 31), 0.45, NOBODY, 3, 0.2); break;
        // The beacon shines for everybody, a barrier goes, and of the pieces of the goal the last one is the highest
        case 'beacon': [14, 19, 26, 31].forEach((up, i) => this.play('ring', at + i * 0.13, this.near(this.style.key + up), 0.55 - i * 0.06, e.star, 3, -0.45 + i * 0.3)); break;
        case 'open': [19, 26].forEach((up, i) => this.play('ring', at + i * 0.13, this.near(this.style.key + up), 0.4, e.star, 2)); break;
        case 'fragment': [0, 5].forEach((up, i) => this.play('ring', at + i * 0.13, this.near(this.style.key + 31 - e.left * 5 + up), 0.5, e.star, 2.5)); break;
        // Points arrive, each a little higher than the one before
        case 'count': this.play('touch', at, this.style.key + 24 + [0, 2, 4, 7, 9, 12, 14, 16][e.n % 8]!, 0.5, NOBODY, 1.2, 0); break;
        // The match is won: a full chord from the lowest up, and a small melody that climbs to the top
        case 'done': {
          this.change(at, 'home'); this.next = at + 5.5;
          this.play('low', at, this.style.key, 0.8, NOBODY, 5, 0);
          [0, 7, 12, 16, 19, 24, 28].forEach((up, i) => this.play('ring', at + i * 0.07, this.style.key + up + (up ? 0 : 12), 0.5, NOBODY, 5, i * 0.16 - 0.48));
          ([[24, 0.9], [28, 1.2], [31, 1.5], [33, 2.1], [31, 2.4], [28, 2.7], [31, 3], [36, 3.6]] as const).forEach(([up, after]) => this.play('ring', at + after, this.style.key + up, 0.6, match?.winner ?? NOBODY, 3, 0));
          [12, 19, 28].forEach((up, i) => this.play('ring', at + 3.6 + i * 0.05, this.style.key + up, 0.45, NOBODY, 5, i * 0.4 - 0.4));
          break;
        }
        // It comes home
        case 'over': this.change(at + 0.35, 'home'); this.next = Math.max(this.next, at + 2.5); break;
        case 'win': case 'reach': [12, 19, 24, 28].forEach((up, i) => this.play('ring', at + 0.6 + i * 0.24, this.style.key + up, 0.6, e.star, 4, i * 0.25 - 0.375)); break;
        default:
      }
    }
  }
  /** In a menu: something was chosen, or the next one */
  key(at: number, big: boolean): void { this.play('key', at, this.near(this.style.key + (big ? 31 : 24)), big ? 0.7 : 0.45, NOBODY, big ? 1.2 : 0.6, 0); if (big) this.play('key', at + 0.08, this.near(this.style.key + 36), 0.5, NOBODY, 1.2, 0); }
}
