/** Plays what src/music/score.ts says with the finished tones of src/music/make.ts. A tone is one source and two or three volumes, no more. */
import { choir } from './choir.ts';
import { glass } from './glass.ts';
import { lantern } from './lantern.ts';
import { make, type Character, type Made } from './make.ts';
import type { Band, Held, Kind, Note } from './score.ts';

export const CHARACTERS: readonly Character[] = [glass, choir, lantern];
const SILENT: Held = { end: () => undefined, level: () => undefined };
/** Half tones that a finished tone may be away. Farther only while the nearer ones are still being made. */
const FAR = 9;

export class Player implements Band {
  readonly out: GainNode;
  private readonly context: BaseAudioContext;
  private readonly character: Character;
  private readonly made = new Map<Kind, Map<number, AudioBuffer>>();

  constructor(context: BaseAudioContext, character: Character) { this.context = context; this.character = character; this.out = context.createGain(); }

  /** Makes all tones, one after another and the most important first, so that it can begin at once. gone: nobody needs them any more. */
  async prepare(): Promise<void> {
    const orders: { kind: Kind; pitch: number; what: Made; rank: number }[] = [], { bank } = this.character;
    (Object.entries(bank) as [Kind, Made][]).forEach(([kind, what], k) => {
      if (what.like) return;
      // Every third one first: with those everything can be played already
      for (let pitch = what.from, i = 0; pitch <= what.to; pitch += what.step, i++) orders.push({ kind, pitch, what, rank: (i % 3 === 1 ? 0 : 100) + k * 10 + i });
    });
    for (const { kind, pitch, what } of orders.sort((a, b) => a.rank - b.rank)) {
      const tone = await make(this.character, kind, pitch, what), tones = this.made.get(kind) ?? new Map<number, AudioBuffer>();
      this.made.set(kind, tones.set(pitch, tone));
    }
  }

  play({ kind, at, pitch, loud, pan, who }: Note): Held {
    const { context } = this, own = this.character.bank[kind];
    if (!own) return SILENT;
    const [from, times] = own.like ?? [kind, 1], what = this.character.bank[from]!, tones = this.made.get(from);
    if (!tones) return SILENT;
    // Every other place takes the next tone above and plays it slower: that makes its voice a little darker, and the others are a little brighter
    const wish = pitch + (who >= 0 ? (who % 2 ? 1.9 : -1.9) : 0), near = [...tones.keys()].reduce((best, p) => (Math.abs(p - wish) < Math.abs(best - wish) ? p : best));
    if (Math.abs(near - pitch) > FAR + 6) return SILENT;
    const source = context.createBufferSource(), level = context.createGain(), place = 'createStereoPanner' in context ? context.createStereoPanner() : null;
    source.buffer = tones.get(near)!; source.playbackRate.value = 2 ** ((pitch - near) / 12);
    level.gain.setValueAtTime(loud * times, 0);
    if (place) place.pan.value = pan;
    (place ? level.connect(place) : level).connect(this.out);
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
    return {
      end: (when) => { const then = Math.max(at, when); away.gain.setValueAtTime(1, then); away.gain.setTargetAtTime(0, then, leave); source.stop(then + leave * 7); },
      level: (when, much) => level.gain.setTargetAtTime(much * times, Math.max(at, when), 0.8),
    };
  }
}
