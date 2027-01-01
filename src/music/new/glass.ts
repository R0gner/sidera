/**
 * Glass and felt. The piece is a piano with cloth between hammer and string, dark and soft, and glasses that somebody strokes. What
 * people do is struck glass: clear, higher and nearer, so that it is never taken for the piece.
 */
import type { Character } from '../make.ts';
import { ofPiece, type Kind } from './score.ts';

const FELT = [1, 0.42, 0.16, 0.09, 0.04, 0.02], BOWL = [1, 0.05, 0.1, 0.015], DEEP = [1, 0.5, 0.3, 0.14, 0.06];

export const glass: Character<Kind> = {
  id: 'new', stepsBack: ofPiece, room: 3, dark: 0.35, loud: 0.76,
  // The most important first: these are made in this order
  bank: {
    pulse: { from: 62, to: 62, step: 1, seconds: 2.5 },
    touch: { from: 62, to: 90, step: 4, seconds: 3 }, tap: { from: 62, to: 90, step: 4, seconds: 2.2 },
    pattern: { from: 55, to: 73, step: 3, seconds: 3 }, bed: { from: 42, to: 62, step: 5, seconds: 6, held: { come: 0.9, leave: 0.7 } },
    air: { from: 74, to: 86, step: 6, seconds: 1.5 }, low: { from: 39, to: 47, step: 4, seconds: 5 }, bass: { from: 39, to: 51, step: 3, seconds: 3.5 },
    knock: { from: 42, to: 60, step: 6, seconds: 1.2 }, second: { from: 55, to: 61, step: 3, seconds: 4 }, ring: { from: 52, to: 88, step: 6, seconds: 4.5 },
    bright: { from: 55, to: 73, step: 3, seconds: 3 }, heart: { from: 41, to: 47, step: 3, seconds: 1 }, brush: { from: 98, to: 98, step: 1, seconds: 0.8 },
    drone: { from: 52, to: 68, step: 8, seconds: 5, held: { come: 0.35, leave: 0.5 } }, key: { from: 74, to: 86, step: 6, seconds: 1.5 },
  },
  play(desk, { kind, at, pitch, loud, pan }) {
    const felt = desk.wave('felt', FELT), bowl = desk.wave('bowl', BOWL), deep = desk.wave('deep', DEEP);
    // High strings fade sooner
    const fade = 2 ** ((62 - pitch) / 24);
    const piano = (soft: number, come: number, long: number, below: number, wet: number) => desk.tone({ at, pitch, loud: loud * soft, pan, of: [{ wave: felt, cents: -2 }, { wave: felt, cents: 2.5, loud: 0.6 }], come, fade: fade * long, below, to: 500, wet });
    // Struck: for a moment there are many high tones in it, then only the clear one
    const struck = (soft: number, times: number, strong: number, long: number) => desk.tone({ at, pitch, loud: loud * soft, pan, of: [{ wave: 'sine' }, { wave: 'sine', times: 2.002, loud: 0.14 }], bend: [times, strong, 0.06], come: 0.004, fade: fade * long, below: 5200, to: 2200, wet: 0.4 });
    switch (kind) {
      case 'bed': return desk.tone({ at, pitch, loud: loud * 0.032, pan, of: [{ wave: bowl, cents: -3 }, { wave: bowl, cents: 4, loud: 0.8 }], come: 1, fade: null, leave: 1, below: 1000, wet: 0.65, swing: [0.17 + (pitch % 5) * 0.03, 0.2] });
      case 'drone': return desk.tone({ at, pitch, loud: loud * 0.045, pan, of: [{ wave: bowl }, { wave: bowl, cents: 5, loud: 0.5 }, { wave: 'sine', times: 2, loud: 0.3 }], come: 0.5, fade: null, leave: 0.8, below: 1800, wet: 0.5, swing: [0.6, 0.18] });
      case 'pulse': return piano(0.18, 0.014, 0.42, 1100, 0.45);
      case 'pattern': return piano(0.1, 0.012, 0.8, 1500, 0.42);
      case 'bright': return piano(0.103, 0.006, 0.8, 3400, 0.42);
      case 'bass': return desk.tone({ at, pitch, loud: loud * 0.24, pan, of: [{ wave: deep }, { wave: 'sine', loud: 0.5 }], come: 0.025, fade: 0.75, below: 520, to: 220, wet: 0.15 });
      case 'second': return desk.tone({ at, pitch, loud: loud * 0.125, pan, of: [{ wave: bowl, cents: -4 }, { wave: bowl, cents: 4, loud: 0.8 }, { wave: 'sine', times: 3, loud: 0.1 }], come: 0.14, fade: 1, below: 1800, to: 900, wet: 0.6, swing: [4.6, 0.07] });
      case 'heart': return desk.tone({ at, pitch, loud: loud * 0.4, pan, of: [{ wave: 'sine' }, { wave: felt, loud: 0.3 }], bend: [0.5, 0.6, 0.03], come: 0.007, fade: 0.1, below: 420, to: 150, wet: 0.18 });
      case 'brush': return desk.breath({ at, pitch, loud: loud * 0.55, pan, come: 0.018, fade: 0.045, narrow: 0.7, wet: 0.35 });
      case 'touch': return struck(0.31, 3.01, 1.1, 0.95);
      case 'tap': return struck(0.34, 5.4, 2.4, 0.6);
      case 'ring': return desk.tone({ at, pitch, loud: loud * 0.12, pan, of: [{ wave: bowl }, { wave: 'sine', times: 2.005, loud: 0.3 }, { wave: 'sine', times: 3.01, loud: 0.08 }], come: 0.012, fade: 1.3, below: 3000, wet: 0.7 });
      case 'low': return desk.tone({ at, pitch, loud: loud * 0.27, pan, of: [{ wave: deep }, { wave: 'sine' }], come: 0.008, fade: 1.1, below: 700, to: 160, wet: 0.5 });
      case 'air': return desk.breath({ at, pitch: pitch + 6, loud: loud * 0.3, pan, come: 0.02, fade: 0.12, narrow: 1.3, wet: 0.45 });
      case 'knock': return desk.tone({ at, pitch, loud: loud * 0.34, pan, of: [{ wave: 'sine' }, { wave: felt, loud: 0.4 }], bend: [1.5, 0.8, 0.02], come: 0.004, fade: 0.075, below: 700, to: 200, wet: 0.3 });
      case 'key': return piano(0.18, 0.006, 0.3, 2600, 0.4);
    }
  },
};
