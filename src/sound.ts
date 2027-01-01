/** A few plain tones made in code, until the music of the spheres comes (issue 4). Everybody has a note of their own, all in one key. */
import type { Happening, World } from './sim/index.ts';

const NOTES: readonly number[] = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
interface Tone { from: number; to?: number; seconds: number; loud: number; wave?: OscillatorType; after?: number }

export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private volume = 0;

  constructor() {
    // Browsers only allow it after the first press
    const wake = (): void => {
      if (!this.context) {
        const Kind = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Kind) return;
        this.context = new Kind();
        this.out = this.context.createGain();
        this.out.connect(this.context.destination);
        this.loud(this.volume);
      }
      if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
    };
    for (const e of ['keydown', 'pointerdown'] as const) addEventListener(e, wake);
    addEventListener('gamepadconnected', wake);
  }

  /** 0 to 5 */
  loud(volume: number): void {
    this.volume = volume;
    if (this.out) this.out.gain.value = (volume / 5) ** 2 * 0.5;
  }

  private tone({ from, to = from, seconds, loud, wave = 'sine', after = 0 }: Tone): void {
    const { context, out } = this;
    if (!context || !out || context.state !== 'running' || !this.volume) return;
    const at = context.currentTime + after, source = context.createOscillator(), gain = context.createGain();
    source.type = wave;
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + seconds);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loud, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + seconds);
    source.connect(gain).connect(out);
    source.start(at);
    source.stop(at + seconds + 0.02);
  }

  /** In a menu: something was chosen, or the next one */
  menu(big: boolean): void { this.tone({ from: big ? 523.25 : 392, seconds: big ? 0.16 : 0.07, loud: 0.25, wave: 'triangle' }); }

  happened(events: readonly Happening[], world: World | null): void {
    for (const e of events) {
      switch (e.type) {
        // A large planet sounds low
        case 'hold': this.tone({ from: 560 / Math.sqrt(world!.planets[e.planet]!.size), seconds: 0.45, loud: 0.3 }); break;
        case 'release': this.tone({ from: 300, to: 380, seconds: 0.14, loud: 0.18 }); break;
        case 'dash': this.tone({ from: 220, to: 440, seconds: 0.25, loud: 0.2, wave: 'triangle' }); break;
        case 'refused': this.tone({ from: 130, seconds: 0.08, loud: 0.22 }); break;
        // What is handed on comes with one sound, and not with one for each sphere
        case 'take': if (e.from < 0 && e.star >= 0) this.tone({ from: NOTES[e.star]!, seconds: 0.35, loud: 0.25 }); break;
        case 'bump': this.tone({ from: 180, to: 150, seconds: 0.14, loud: 0.22 }); break;
        case 'ring': for (let i = 0; i < 3; i++) this.tone({ from: NOTES[e.star]! * (1 + i / 4), seconds: 0.5, loud: 0.15, after: i * 0.09 }); break;
        case 'out': this.tone({ from: NOTES[e.star]! / 2, seconds: 0.7, loud: 0.28 }); this.tone({ from: NOTES[e.star]! / 3, seconds: 1, loud: 0.28, after: 0.18 }); break;
        case 'go': this.tone({ from: 587.33, seconds: 0.4, loud: 0.2 }); break;
        case 'win': [523.25, 659.25, 783.99].forEach((from, i) => this.tone({ from, seconds: 0.7, loud: 0.22, after: 0.5 + i * 0.16 })); break;
        default:
      }
    }
  }
}
