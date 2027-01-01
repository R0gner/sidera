/** Plays what a score says with the finished tones of src/music/make.ts. A tone is one source and two or three volumes, no more. */
import { make, type Character, type Held, type Made, type Note } from './make.ts';

const SILENT: Held = { end: () => undefined, level: () => undefined };
/** Half tones that a finished tone may be away. Farther only while the nearer ones are still being made. */
const FAR = 9;

/** All tones of a character. They are made once, however often its music begins. */
export class Tones<K extends string> {
  readonly character: Character<K>;
  readonly made = new Map<K, Map<number, AudioBuffer>>();
  private making: { enough: Promise<void>; all: Promise<void> } | null = null;
  constructor(character: Character<K>) { this.character = character; }

  /** Makes them one after another, the most important first. enough: everything can be played, if not with its best tone yet. */
  prepare(): { enough: Promise<void>; all: Promise<void> } {
    if (this.making) return this.making;
    const orders: { kind: K; pitch: number; what: Made<K>; first: boolean; rank: number }[] = [];
    (Object.entries(this.character.bank) as [K, Made<K>][]).forEach(([kind, what], k) => {
      if (what.like) return;
      // Every third one first: with those everything can be played already
      for (let pitch = what.from, i = 0; pitch <= what.to; pitch += what.step, i++) { const first = i % 3 === 1 || what.from === what.to; orders.push({ kind, pitch, what, first, rank: (first ? 0 : 1000) + k * 10 + i }); }
    });
    const one = async (list: typeof orders): Promise<void> => {
      for (const { kind, pitch, what } of list.sort((a, b) => a.rank - b.rank)) {
        const tone = await make(this.character, kind, pitch, what), tones = this.made.get(kind) ?? new Map<number, AudioBuffer>();
        this.made.set(kind, tones.set(pitch, tone));
      }
    };
    const enough = one(orders.filter((o) => o.first));
    return this.making = { enough, all: enough.then(() => one(orders.filter((o) => !o.first))) };
  }
}

export class Player<K extends string> {
  readonly out: GainNode;
  /** What steps back for the rest goes through here */
  private readonly behind: GainNode;
  private readonly context: BaseAudioContext;
  private readonly tones: Tones<K>;
  private readonly holding = new Set<Held>();

  constructor(context: BaseAudioContext, tones: Tones<K>) { this.context = context; this.tones = tones; this.out = context.createGain(); this.behind = context.createGain(); this.behind.connect(this.out); }
  get made(): ReadonlyMap<K, ReadonlyMap<number, AudioBuffer>> { return this.tones.made; }

  /** The kinds that stepsBack() names get softer: to so much, and from then on they come back in so many seconds */
  stepBack(at: number, to: number, until: number, back: number): void {
    const { gain } = this.behind;
    gain.cancelScheduledValues(at);
    gain.setTargetAtTime(to, at, 0.03);
    // Out of silence it is there again at once
    gain.setTargetAtTime(1, back ? until : until - 0.06, back || 0.015);
  }
  /** Another music plays now: nothing of this one goes on */
  end(at: number): void { for (const held of this.holding) held.end(at); this.holding.clear(); this.out.disconnect(); }

  play({ kind, at, pitch, loud, pan, who }: Note<K>): Held {
    const { context } = this, { bank, beside = 0, stepsBack } = this.tones.character, own = bank[kind];
    if (!own) return SILENT;
    const [from, times] = own.like ?? [kind, 1], what = bank[from]!, tones = this.made.get(from);
    if (!tones) return SILENT;
    const wish = pitch + (who >= 0 ? (who % 2 ? beside : -beside) : 0), near = [...tones.keys()].reduce((best, p) => (Math.abs(p - wish) < Math.abs(best - wish) ? p : best));
    if (Math.abs(near - pitch) > FAR + 6) return SILENT;
    const source = context.createBufferSource(), level = context.createGain(), place = 'createStereoPanner' in context ? context.createStereoPanner() : null;
    source.buffer = tones.get(near)!; source.playbackRate.value = 2 ** ((pitch - near) / 12);
    level.gain.setValueAtTime(loud * times, 0);
    if (place) place.pan.value = pan;
    (place ? level.connect(place) : level).connect(stepsBack?.(kind) ? this.behind : this.out);
    const nodes: AudioNode[] = [source, level, ...(place ? [place] : [])];
    source.onended = () => { for (const n of nodes) n.disconnect(); };
    if (!what.held) { source.connect(level); source.start(at); return SILENT; }
    const shape = context.createGain(), { come, leave } = what.held;
    nodes.push(shape);
    // Comes like a breath: slowly first. Ended early, it goes on from where it is.
    shape.gain.setValueAtTime(0, 0); shape.gain.setValueAtTime(0, at); shape.gain.linearRampToValueAtTime(0.35, at + come * 0.5); shape.gain.linearRampToValueAtTime(1, at + come);
    const away = context.createGain();
    nodes.push(away);
    source.loop = true; source.connect(shape).connect(away).connect(level); source.start(at, (at * 1.7) % source.buffer!.duration);
    const held: Held = {
      end: (when) => { const then = Math.max(at, when); this.holding.delete(held); away.gain.setValueAtTime(1, then); away.gain.setTargetAtTime(0, then, leave); source.stop(then + leave * 7); },
      level: (when, much) => level.gain.setTargetAtTime(much * times, Math.max(at, when), 0.8),
    };
    this.holding.add(held);
    return held;
  }
}
