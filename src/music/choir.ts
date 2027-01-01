/** Strings and breath: nothing is struck, everything swells and goes over into the next. Many far away, more like a choir in a large church than an orchestra. */
import { both, type Character } from './make.ts';

/** Strings without their sharp top, and a mouth that sings o or a */
const STRINGS = [1, 0.5, 0.34, 0.22, 0.15, 0.1, 0.06, 0.035], OH = [1, 0.55, 0.16, 0.05, 0.02], AH = [0.8, 0.7, 0.45, 0.16, 0.06, 0.03];

export const choir: Character = {
  id: 'choir', room: 4, dark: 0.3, loud: 1.55,
  style: { key: 36, beat: 0, sparse: 3.6, dense: 1.5, gesture: 1, apart: [0.5, 0.9], length: [4, 7], most: 4, bed: 0.55, tones: 4 },
  bank: {
    bed: { from: 37, to: 77, step: 5, seconds: 7, held: { come: 5, leave: 2.6 } }, drone: { from: 42, to: 62, step: 5, seconds: 5, held: { come: 0.8, leave: 0.9 } },
    voice: { from: 53, to: 85, step: 4, seconds: 7 }, touch: { from: 53, to: 85, step: 4, seconds: 4 }, key: { from: 0, to: 0, step: 1, seconds: 0, like: ['touch', 0.6] },
    ring: { from: 55, to: 80, step: 5, seconds: 5 }, low: { from: 36, to: 36, step: 1, seconds: 6 }, air: { from: 58, to: 82, step: 8, seconds: 2.5 },
  },
  play(desk, { kind, at, pitch, loud, pan, who, seconds }) {
    const strings = desk.wave('strings', STRINGS), sung = who % 2 ? desk.wave('ah', AH) : desk.wave('oh', OH);
    /** Three who are never quite together */
    const three = (wave: PeriodicWave, wide: number) => [{ wave, cents: -wide, loud: 0.6 }, { wave, cents: wide * 0.8, loud: 0.6 }, { wave, cents: 1, loud: 0.5 }];
    const sing = (soft: number, come: number, fade: number) => both(
      desk.tone({ at, pitch, loud: loud * soft, pan, of: three(sung, 7), come, fade, below: 2000 + pitch * 8, to: 900, wet: 0.7, swing: [4.3 + (who % 4) * 0.2, 0.06] }),
      desk.breath({ at, pitch: pitch + 12, loud: loud * soft * 0.32, pan, come: come * 0.8, fade: fade * 0.7, narrow: 7, wet: 0.7 }),
    );
    switch (kind) {
      case 'bed': return desk.tone({ at, pitch, loud: loud * 0.07, pan, of: three(strings, 6), come: 5, fade: null, leave: 2.6, below: 620, wet: 0.65, swing: [0.09 + (pitch % 5) * 0.02, 0.25] });
      case 'drone': return desk.tone({ at, pitch, loud: loud * 0.065, pan, of: three(strings, 5), come: 0.8, fade: null, leave: 0.9, below: 800, wet: 0.55, swing: [0.35, 0.12] });
      case 'voice': return sing(0.13, seconds * 0.35, seconds * 0.22);
      case 'touch': return sing(0.17, 0.11, Math.min(0.9, seconds * 0.4));
      case 'ring': return desk.tone({ at, pitch, loud: loud * 0.12, pan, of: three(sung, 8), come: 0.25, fade: 1, below: 1900, to: 700, wet: 0.85 });
      case 'low': return desk.tone({ at, pitch, loud: loud * 0.22, pan, of: three(strings, 4), come: 0.35, fade: 1.3, below: 380, wet: 0.6 });
      case 'air': return desk.breath({ at, pitch: pitch + 12, loud: loud * 0.2, pan, come: 0.14, fade: 0.2, narrow: 1.4, wet: 0.7 });
      default: return sing(0.13, 0.05, 0.25);
    }
  },
};
