/** Glass and felt: a piano with cloth between hammer and string, and glasses that somebody strokes. Single tones and small gestures, when they like. */
import type { Character } from '../make.ts';
import type { Kind, Style } from './score.ts';

const FELT = [1, 0.42, 0.16, 0.09, 0.04, 0.02], BOWL = [1, 0.05, 0.1, 0.015];
/** Each place has its own touch: a little brighter or darker */
const touchOf = (who: number): number => (who < 0 ? 0.8 : 0.8 + ((who * 3) % 8) * 0.07);

export const glass: Character<Kind> & { style: Style } = {
  id: 'before', room: 3.4, dark: 0.35, loud: 0.8, beside: 1.9,
  style: { key: 38, beat: 0, sparse: 3.4, dense: 1, gesture: 3.4, apart: [0.24, 0.62], length: [3, 5], most: 6, bed: 0.5, tones: 3 },
  bank: {
    bed: { from: 39, to: 79, step: 5, seconds: 7, held: { come: 4, leave: 2.2 } }, drone: { from: 44, to: 64, step: 5, seconds: 5, held: { come: 0.7, leave: 0.8 } },
    voice: { from: 54, to: 90, step: 4, seconds: 5 }, touch: { from: 0, to: 0, step: 1, seconds: 0, like: ['voice', 1.25] }, key: { from: 0, to: 0, step: 1, seconds: 0, like: ['voice', 0.7] },
    ring: { from: 57, to: 82, step: 5, seconds: 5 }, low: { from: 38, to: 38, step: 1, seconds: 6 }, air: { from: 60, to: 84, step: 8, seconds: 2 },
  },
  play(desk, { kind, at, pitch, loud, pan, who, seconds }) {
    const felt = desk.wave('felt', FELT), bowl = desk.wave('bowl', BOWL), touch = touchOf(who);
    // High strings fade sooner
    const fade = 1.5 * 2 ** ((62 - pitch) / 24);
    const piano = (soft: number, come: number, long: number) => desk.tone({ at, pitch, loud: loud * soft, pan, of: [{ wave: felt, cents: -2 }, { wave: felt, cents: 2.5, loud: 0.6 }], come, fade: fade * long, below: 2300 * touch + pitch * 10, to: 600, wet: 0.5 });
    switch (kind) {
      case 'bed': return desk.tone({ at, pitch, loud: loud * 0.1, pan, of: [{ wave: bowl, cents: -3 }, { wave: bowl, cents: 4, loud: 0.8 }], come: 4, fade: null, leave: 2.2, below: 1200, wet: 0.7, swing: [0.11 + (pitch % 5) * 0.02, 0.22] });
      case 'drone': return desk.tone({ at, pitch, loud: loud * 0.085, pan, of: [{ wave: bowl }, { wave: bowl, cents: 5, loud: 0.5 }, { wave: 'sine', times: 2, loud: 0.16 }], come: 0.7, fade: null, leave: 0.8, below: 1400, wet: 0.6, swing: [0.3, 0.15] });
      case 'voice': return piano(0.2, 0.014, 1);
      case 'touch': return piano(0.25, 0.008, Math.min(1, seconds / 1.8));
      case 'ring': return desk.tone({ at, pitch, loud: loud * 0.16, pan, of: [{ wave: bowl }, { wave: 'sine', times: 2.005, loud: 0.3 }, { wave: 'sine', times: 3.01, loud: 0.08 }], come: 0.02, fade: 1.3, below: 2600, wet: 0.8 });
      case 'low': return desk.tone({ at, pitch, loud: loud * 0.26, pan, of: [{ wave: felt }, { wave: 'sine' }], come: 0.05, fade: 1.6, below: 500, to: 200, wet: 0.6 });
      case 'air': return desk.breath({ at, pitch: pitch + 12, loud: loud * 0.1, pan, come: 0.1, fade: 0.14, narrow: 1.6, wet: 0.6 });
      default: return piano(0.18, 0.01, 0.35);
    }
  },
};
