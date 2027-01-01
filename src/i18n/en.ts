/** All visible text in English. Every other language has the same keys. */
export const en = {
  title: 'Sidera',
  how: ['In a field: hold on, let go.', 'Outside: dash. Nothing hurts you then.', 'Free spheres become yours. Those of others: out.'],
  press: 'Any key or button joins', tap: 'Tap a place to join', one: 'One more is needed',
  start: 'Start', hold: 'or hold your button', tapHold: 'Tap your button: another tail. Hold: start.', pressTail: 'Tap your button: another tail', tapTail: 'Tap your place: another tail', leave: 'Leave', leaves: (name: string) => `${name} leaves`, again: 'Again', change: 'Change',
  free: 'Free', computer: 'Computer',
  rows: { fill: 'Computer players', grade: 'Difficulty', mode: 'Mode', length: 'Length', map: 'Map', volume: 'Volume' },
  none: 'none', upTo: (n: number) => `up to ${n}`,
  grades: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
  lengths: { short: 'Short', normal: 'Normal', long: 'Long' },
  modes: { normal: 'Normal', billiards: 'Collision course' }, about: { normal: 'Free flight', billiards: 'It all bounces' },
  to: (length: string, points: number) => `${length}, to ${points}`,
  mixed: 'Always another',
  maps: {
    crown: 'Crown', twins: 'Twins', moons: 'Three moons', stones: 'Stepping stones', rings: 'Three rings', hole: 'Black hole', gate: 'The gate', wanderers: 'Wanderers', belt: 'The belt', unequal: 'Dwarf and giant',
    chain: 'The chain', carousel: 'Carousel', earth: 'Earth and moon',
  } as Record<string, string>,
  tails: { light: 'Tail of light', flames: 'Flames', sparks: 'Sparks', engraving: 'Engraving', fire: 'Fire', ribbon: 'Ribbon', stars: 'Constellation', hoops: 'Hoops' },
  stars: ['Vega', 'Rigel', 'Mira', 'Deneb', 'Altair', 'Sirius', 'Spica', 'Atria'],
  round: (n: number, map: string) => `Round ${n}: ${map}`,
  wins: (name: string) => `${name} wins the round`, nobody: 'Nobody is left', won: (name: string) => `${name} has won!`, goal: (n: number) => `Goal: ${n}`, near: 'Can win in the next round',
  plus: (n: number) => `+${n}`,
  menu: 'Menu', pause: 'Pause', goOn: 'Keep playing', close: 'Back', full: 'Full screen', window: 'Leave full screen', stop: 'Stop this match', games: 'Other games', ask: 'Stop this match?', yes: 'Yes, stop',
  choose: 'Choose', back: 'Back', less: 'Less', more: 'More', newer: 'New version', notThis: 'This key is not for playing',
  keys: { Space: 'Space', Enter: 'Enter', NumpadEnter: 'Num Enter', Backspace: 'Backspace', Escape: 'Esc', Delete: 'Del', Insert: 'Ins', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn' } as Record<string, string>,
  numpad: (key: string) => `Num ${key}`, tapping: 'Finger', phone: { ok: 'OK', back: 'Back' },
};
export type Texts = typeof en;
