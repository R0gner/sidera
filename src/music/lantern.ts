/** A small band late at night: an electric piano, a vibraphone and a round bass in a slow swaying beat of three. The only one of the three with a pulse. */
import type { Character } from './make.ts';

const ROUND = [1, 0.32, 0.1, 0.03];

export const lantern: Character = {
  id: 'lantern', room: 2, dark: 0.3, loud: 1.15,
  // 56 beats in a minute, as slow as a heart that rests
  style: { key: 39, beat: 1.07 / 3, sparse: 2.4, dense: 0.75, gesture: 1, apart: [0.3, 0.4], length: [2, 3], most: 5, bed: 0.4, tones: 2 },
  bank: {
    bed: { from: 40, to: 65, step: 5, seconds: 7, held: { come: 3, leave: 1.6 } }, drone: { from: 45, to: 65, step: 5, seconds: 5, held: { come: 0.5, leave: 0.6 } },
    bass: { from: 40, to: 52, step: 4, seconds: 3.5 }, chord: { from: 44, to: 76, step: 4, seconds: 4 },
    voice: { from: 56, to: 88, step: 4, seconds: 4 }, touch: { from: 0, to: 0, step: 1, seconds: 0, like: ['voice', 1.3] }, ring: { from: 0, to: 0, step: 1, seconds: 0, like: ['voice', 1] },
    key: { from: 0, to: 0, step: 1, seconds: 0, like: ['chord', 1.5] }, low: { from: 39, to: 39, step: 1, seconds: 5 }, air: { from: 60, to: 84, step: 8, seconds: 1.5 },
  },
  play(desk, { kind, at, pitch, loud, pan, who, seconds }) {
    const round = desk.wave('round', ROUND), own = who < 0 ? 0 : who % 4;
    /** Two bars of metal and a motor that lets them swing */
    const metal = (soft: number, come: number, fade: number) => desk.tone({ at, pitch, loud: loud * soft, pan, of: [{ wave: 'sine' }, { wave: 'sine', times: 4, loud: 0.05 + own * 0.015 }, { wave: round, times: 1, cents: 3, loud: 0.25 }], come, fade, below: 3000, to: 900, wet: 0.45, swing: [3.1 + own * 0.35, 0.22] });
    const electric = (soft: number, fade: number) => desk.tone({ at, pitch, loud: loud * soft, pan, of: [{ wave: 'sine' }], bend: [1, 1.1, 0.5], come: 0.012, fade, below: 1600, to: 600, wet: 0.35, swing: [1.9, 0.12] });
    switch (kind) {
      case 'bed': return desk.tone({ at, pitch: pitch + 12, loud: loud * 0.07, pan, of: [{ wave: round, cents: -4 }, { wave: round, cents: 5 }], come: 3, fade: null, leave: 1.6, below: 700, wet: 0.5, swing: [0.16, 0.25] });
      case 'drone': return desk.tone({ at, pitch, loud: loud * 0.085, pan, of: [{ wave: round, cents: -3 }, { wave: round, cents: 4 }], come: 0.5, fade: null, leave: 0.6, below: 650, wet: 0.4, swing: [0.935, 0.2] });
      case 'bass': return desk.tone({ at, pitch, loud: loud * 0.25, pan: 0, of: [{ wave: round }], come: 0.025, fade: seconds * 0.3, below: 520, to: 220, wet: 0.12 });
      case 'chord': return electric(0.11, 0.9);
      case 'voice': return metal(0.17, 0.012, 1);
      case 'touch': return metal(0.22, 0.007, Math.min(0.9, seconds * 0.5));
      case 'ring': return metal(0.17, 0.015, 1.5);
      case 'low': return desk.tone({ at, pitch, loud: loud * 0.3, pan, of: [{ wave: round }], come: 0.06, fade: 1.2, below: 400, to: 180, wet: 0.3 });
      case 'air': return desk.breath({ at, pitch: pitch + 10, loud: loud * 0.13, pan, come: 0.08, fade: 0.12, narrow: 1.3, wet: 0.4 });
      default: return electric(0.17, 0.3);
    }
  },
};
