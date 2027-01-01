/**
 * Makes the tones of a character, each of them once, with the room around it. That takes oscillators, filters and echoes, too much for
 * an old phone while it plays. So it happens once at the beginning, into memory, and src/music/play.ts only starts finished tones.
 */

/** A tone as a score orders it, of one of the kinds that its music has */
export interface Note<K extends string> { kind: K; /** Seconds */ at: number; /** As in MIDI, 69 is 440 Hz */ pitch: number; loud: number; pan: number; who: number }
export interface Held { end(at: number): void; level(at: number, loud: number): void }

export interface Character<K extends string> {
  id: string;
  /** Seconds the room goes on sounding, and how dark it is: what is left of the highs after a second */
  room: number; dark: number;
  /** All of it together, so that the characters are equally loud */
  loud: number;
  /** Which tones are made: the lowest and the highest, the steps between them, and how many seconds. All others are one of these, played a little quicker or slower. */
  bank: Partial<Record<K, Made<K>>>;
  /** Every other place takes a finished tone that is so many half tones higher, and the others a lower one: that makes their voices different */
  beside?: number;
  /** Kinds that step back for the others, see stepBack() of the player */
  stepsBack?: (kind: K) => boolean;
  play(desk: Desk<K>, note: Note<K> & { seconds: number }): Held;
}
/** like: takes the tones of another kind, so many times as loud. come, leave: of tones that are held, in seconds: those go round in memory. */
export interface Made<K extends string> { from: number; to: number; step: number; seconds: number; held?: { come: number; leave: number }; like?: readonly [K, number] }

export const hertz = (pitch: number): number => 440 * 2 ** ((pitch - 69) / 12);
/** So many times the fading until nothing is left of a tone: 52 dB less, and it was soft already */
const LONG = 6;
const ROOMS = new Map<string, AudioBuffer>();
const SILENT: Held = { end: () => undefined, level: () => undefined };

/** One tone. Nothing in it begins or ends at once: a jump would be a click. */
export interface Tone {
  at: number; pitch: number; loud: number; pan: number;
  /** Oscillators: which harmonics (or a plain shape), how far beside the pitch in cents, and how loud */
  of: readonly { wave: PeriodicWave | OscillatorType; cents?: number; times?: number; loud?: number }[];
  /** Seconds to come, and until a third of it is left. fade: null: it stays until it is ended. */
  come: number; fade: number | null;
  /** Seconds until a third is left once it is ended */
  leave?: number;
  /** Everything above gets softer: from, and where it goes to while it fades */
  below: number; to?: number;
  /** How much of it goes into the room, 0 to 1 */
  wet: number;
  /** Slowly swings in loudness: so many times a second, so deep */
  swing?: readonly [number, number];
  /** Another tone that bends this one: so many times as high, so strong, and seconds until a third is left */
  bend?: readonly [number, number, number];
}

export class Desk<K extends string> {
  readonly context: BaseAudioContext;
  readonly out: GainNode;
  private readonly character: Character<K>;
  private readonly dry: GainNode;
  private readonly wet: GainNode;
  private noise: AudioBuffer | null = null;
  private readonly waves = new Map<string, PeriodicWave>();

  constructor(context: BaseAudioContext, character: Character<K>) {
    this.context = context; this.character = character;
    const sum = context.createGain(), low = context.createBiquadFilter(), high = context.createBiquadFilter(), room = context.createConvolver();
    this.out = context.createGain(); this.dry = context.createGain(); this.wet = context.createGain();
    sum.gain.value = character.loud;
    // What a television cannot play anyway only costs loudness, and the top is round
    low.type = 'highpass'; low.frequency.value = 45; low.Q.value = 0.5;
    high.type = 'highshelf'; high.frequency.value = 4200; high.gain.value = -4;
    room.buffer = ROOMS.get(character.id) ?? this.room(character.room, character.dark); ROOMS.set(character.id, room.buffer);
    this.dry.connect(sum); this.wet.connect(room).connect(sum);
    sum.connect(low).connect(high).connect(this.out);
  }

  /** A room made of noise that fades and gets darker, a little different on both sides */
  private room(seconds: number, dark: number): AudioBuffer {
    const rate = this.context.sampleRate, length = Math.round(seconds * rate), buffer = this.context.createBuffer(2, length, rate);
    for (const side of [0, 1]) {
      const data = buffer.getChannelData(side);
      let seed = 77 + side * 1000, a = 0, b = 0;
      for (let i = 0; i < length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const t = i / rate, open = 0.6 * dark ** t + 0.02;
        a += open * (seed / 2 ** 31 - 1 - a); b += open * (a - b);
        // It swells for a moment: no single echo can be heard
        data[i] = b * Math.min(1, t / 0.035) * 10 ** ((-3 * t) / seconds) * (1 - i / length) / Math.sqrt(open);
      }
    }
    return buffer;
  }
  /** A tone made of harmonics, each as loud as the list says */
  wave(name: string, harmonics: readonly number[]): PeriodicWave {
    let wave = this.waves.get(name);
    if (!wave) { wave = this.context.createPeriodicWave(new Float32Array(harmonics.length + 1), new Float32Array([0, ...harmonics])); this.waves.set(name, wave); }
    return wave;
  }
  private end(pan: number, wet: number): { into: GainNode; free: () => void } {
    const { context } = this, into = context.createGain(), dry = context.createGain(), send = context.createGain();
    dry.gain.value = 1 - wet * 0.6; send.gain.value = wet;
    // Old browsers have none: then it is in the middle
    const place = 'createStereoPanner' in context ? context.createStereoPanner() : null;
    if (place) { place.pan.value = pan; into.connect(place); }
    (place ?? into).connect(dry).connect(this.dry); (place ?? into).connect(send).connect(this.wet);
    return { into, free: () => { for (const node of [into, place, dry, send]) node?.disconnect(); } };
  }

  tone(t: Tone): Held {
    const { context } = this, { at, come, fade } = t, { into, free } = this.end(t.pan, t.wet), f = hertz(t.pitch);
    const shape = context.createGain(), level = context.createGain(), filter = context.createBiquadFilter(), nodes: AudioNode[] = [shape, level, filter], sources: OscillatorNode[] = [];
    filter.type = 'lowpass'; filter.Q.value = 0.3; seldom(filter.frequency); filter.frequency.setValueAtTime(t.below, at);
    shape.gain.setValueAtTime(0, 0); shape.gain.setValueAtTime(0, at); shape.gain.linearRampToValueAtTime(1, at + come);
    level.gain.setValueAtTime(t.loud, 0);
    if (fade !== null) { shape.gain.setTargetAtTime(0, at + come, fade); if (t.to) filter.frequency.setTargetAtTime(t.to, at + come, fade * 0.7); }
    filter.connect(shape).connect(level).connect(into);
    const source = (wave: PeriodicWave | OscillatorType, frequency: number): OscillatorNode => {
      const o = context.createOscillator();
      if (typeof wave === 'string') o.type = wave as OscillatorType; else o.setPeriodicWave(wave);
      o.frequency.value = frequency; o.start(at); sources.push(o);
      return o;
    };
    for (const { wave, cents = 0, times = 1, loud = 1 } of t.of) {
      const o = source(wave, f * times), part = context.createGain();
      o.detune.value = cents; part.gain.value = loud; nodes.push(part);
      o.connect(part).connect(filter);
      if (t.bend) { const [high, strong, gone] = t.bend, by = source('sine', f * high), much = context.createGain(); much.gain.setValueAtTime(strong * f, at); much.gain.setTargetAtTime(strong * f * 0.12, at, gone); by.connect(much).connect(o.frequency); nodes.push(much); }
    }
    if (t.swing) { const by = source('sine', 1), much = context.createGain(); by.frequency.value = t.swing[0]; much.gain.value = t.loud * t.swing[1]; by.connect(much).connect(level.gain); nodes.push(much); }
    const stop = (when: number): void => { for (const o of sources) o.stop(when); };
    sources[0]!.onended = () => { for (const n of [...nodes, ...sources]) n.disconnect(); free(); };
    if (fade !== null) { stop(at + come + fade * LONG); return SILENT; }
    return {
      end: (when) => { const gone = t.leave ?? 1; into.gain.setValueAtTime(1, Math.max(at, when)); into.gain.setTargetAtTime(0, Math.max(at, when), gone); stop(Math.max(at, when) + gone * LONG); },
      level: (when, loud) => level.gain.setTargetAtTime(loud, Math.max(at, when), 0.8),
    };
  }
  /** Breath: noise around a pitch. fade: null: until it is ended. */
  breath(t: { at: number; pitch: number; loud: number; pan: number; come: number; fade: number | null; narrow: number; wet: number; leave?: number }): Held {
    const { context } = this, { at, come, fade } = t, { into, free } = this.end(t.pan, t.wet);
    if (!this.noise) {
      this.noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
      const data = this.noise.getChannelData(0);
      let seed = 5;
      for (let i = 0; i < data.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; data[i] = seed / 2 ** 31 - 1; }
      // Its end goes over into its beginning
      for (let i = 0, n = 4000; i < n; i++) { const p = i / n, j = data.length - n + i; data[j] = data[j]! * Math.sqrt(1 - p) + (i ? data[i]! : 0) * Math.sqrt(p); }
    }
    const from = context.createBufferSource(), filter = context.createBiquadFilter(), shape = context.createGain();
    from.buffer = this.noise; from.loop = true; from.loopStart = 4000 / context.sampleRate; from.loopEnd = this.noise.duration;
    filter.type = 'bandpass'; filter.frequency.value = hertz(t.pitch); filter.Q.value = t.narrow;
    shape.gain.setValueAtTime(0, 0); shape.gain.setValueAtTime(0, at); shape.gain.linearRampToValueAtTime(t.loud, at + come);
    if (fade !== null) shape.gain.setTargetAtTime(0, at + come, fade);
    from.connect(filter).connect(shape).connect(into);
    from.start(at, (t.pitch * 0.37) % 2);
    from.onended = () => { for (const n of [from, filter, shape]) n.disconnect(); free(); };
    if (fade !== null) { from.stop(at + come + fade * LONG); return SILENT; }
    return { end: (when) => { const gone = t.leave ?? 1; into.gain.setValueAtTime(1, Math.max(at, when)); into.gain.setTargetAtTime(0, Math.max(at, when), gone); from.stop(Math.max(at, when) + gone * LONG); }, level: () => undefined };
  }
  play(note: Note<K> & { seconds: number }): Held { return this.character.play(this, note); }
}
/** Worked out a few hundred times a second instead of for every single sample: a filter that moves is what costs most, and nobody hears it */
function seldom(param: AudioParam): void { try { param.automationRate = 'k-rate'; } catch { /* then it costs more */ } }

/** Half of what a recording has: nothing in this music is as high as that */
export const FINE = 22050;
/** Seconds in which the end of a held tone goes over into its beginning, and after which the room is as full as it gets */
const OVER = 1.5, FULL = 4;

/** One finished tone. A held one can go round without a seam. */
export async function make<K extends string>(character: Character<K>, kind: K, pitch: number, { seconds, held }: Made<K>): Promise<AudioBuffer> {
  const all = held ? FULL + seconds + OVER : seconds, context = new OfflineAudioContext(2, Math.ceil(all * FINE), FINE), desk = new Desk(context, character);
  desk.out.connect(context.destination);
  desk.play({ kind, at: 0, pitch, loud: 1, pan: 0, who: Math.round(pitch), seconds: held ? Infinity : 1.8 });
  const made = await context.startRendering();
  if (!held) {
    // What is left of the tail at the end goes softly
    const last = Math.round(0.6 * FINE);
    for (const side of [0, 1]) { const data = made.getChannelData(side); for (let i = 0; i < last; i++) data[data.length - 1 - i]! *= i / last; }
    return made;
  }
  const length = Math.round(seconds * FINE), from = Math.round(FULL * FINE), over = Math.round(OVER * FINE), loop = context.createBuffer(2, length, FINE);
  for (const side of [0, 1]) {
    const data = made.getChannelData(side), to = loop.getChannelData(side);
    for (let i = 0; i < length; i++) { const part = i / over; to[i] = part < 1 ? data[from + i]! * Math.sqrt(part) + data[from + length + i]! * Math.sqrt(1 - part) : data[from + i]!; }
  }
  return loop;
}
