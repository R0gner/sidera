/** All visible text in English. Every other language has the same keys. */
export const en = {
  title: 'Sidera',
  how: ['In a field: hold on, let go.', 'Outside: dash. Nothing hurts you then.', 'Free spheres become yours. Those of others: out.'],
  /** Instead of the last one in the voyage */
  voyage: 'Thorns: out. One at the goal is enough.',
  press: 'Any key or button joins', tap: 'Tap a place to join', one: 'One more is needed',
  start: 'Start', hold: 'or hold your button', tapHold: 'Tap your button: another tail. Hold: start.', pressTail: 'Tap your button: another tail', tapTail: 'Tap your place: another tail', leave: 'Leave', leaves: (name: string) => `${name} leaves`, again: 'Again', change: 'Change', open: 'Open', other: 'Change settings',
  free: 'Free', computer: 'Computer',
  sides: ['Against each other', 'Together'],
  rows: { level: 'Level', fill: 'Computer players', grade: 'Difficulty', mode: 'Mode', length: 'Length', map: 'Map', volume: 'Volume', face: 'Typeface', design: 'Design', spheres: 'Spheres', music: 'Music' },
  none: 'none', upTo: (n: number) => `up to ${n} players`,
  grades: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
  lengths: { short: 'Short', normal: 'Normal', long: 'Long' },
  modes: { normal: 'Normal', billiards: 'Collision course' }, about: { normal: 'Free flight', billiards: 'It all bounces', voyage: 'The voyage' },
  to: (length: string, points: number) => `${length}, ${points} points`,
  mixed: 'Always another',
  maps: {
    crown: 'Crown', twins: 'Twins', moons: 'Three moons', stones: 'Stepping stones', rings: 'Three rings', hole: 'Black hole', gate: 'The gate', wanderers: 'Wanderers', belt: 'The belt', unequal: 'Dwarf and giant',
    chain: 'The chain', carousel: 'Carousel', earth: 'Earth and moon',
    wormhole: 'The wormhole', shortcut: 'The shortcut', neutron: 'The neutron star', lighthouses: 'Two lighthouses', eight: 'The eight', eights: 'Two eights',
  } as Record<string, string>,
  /** Ten levels each */
  worlds: ['Setting out', 'Wormholes', 'Clockwork', 'Collision course', 'The dark'],
  levels: { orbits: 'Orbits', streams: 'Streams', walls: 'Walls', ferries: 'Ferries', beacon: 'Beacon', pull: 'The pull', barrier: 'Barrier', fragments: 'Fragments', hunter: 'Hunter', storm: 'Storm',
    through: 'Through', sideways: 'Sideways', counter: 'Counter-flow', pairs: 'Two pairs', drifting: 'Drifting end', twice: 'Twice', crossroads: 'Crossroads', hold: 'Hold the door', follows: 'It comes too', snake: 'The snake',
    satellites: 'Moons', eightfold: 'The eight', gears: 'Gear wheels', lighthouse: 'Lighthouse', quick: 'Quick circle', blink: 'On and off', turnstile: 'Turnstile', twolights: 'Two lighthouses', works: 'Clockwork', clock: 'The clock',
    cushions: 'Bumpers', push: 'Push it', break: 'Break', clear: 'Clear the way', longshot: 'Long shot', pinball: 'Pinball', giveandtake: 'Give and take', loose: 'Slipping', table: 'Full table', colossus: 'The colossus',
    lantern: 'Lantern', twoholes: 'Two holes', flare: 'Flare', shadows: 'Shadows', slingshot: 'Slingshot', watch: 'Night watch', nightway: 'Through the night', wind: 'Solar wind', eclipse: 'Eclipse', collapse: 'The collapse' } as Record<string, string>,
  atLevel: (n: number, name: string) => `${n}: ${name}`, level: (n: number, name: string) => `Level ${n}: ${name}`, tries: (n: number) => `Try ${n}`, through: (tries: number) => (tries > 1 ? `Through at try ${tries}!` : 'Through at once!'), home: 'The voyage is done!',
  tails: { light: 'Tail of light', flames: 'Flames', sparks: 'Sparks', engraving: 'Engraving', fire: 'Fire', ribbon: 'Ribbon', stars: 'Constellation', hoops: 'Hoops' },
  comets: 'Comets', signKey: 'Tap your button: another sign', signTap: 'Tap your comet: another sign',
  signs: { none: 'No sign', arrow: 'Arrowhead', eye: 'Eye', rocket: 'Rocket', plane: 'Plane', fish: 'Fish', crescent: 'Crescent', star: 'Star', planet: 'Planet', bolt: 'Bolt', heart: 'Heart', paw: 'Paw', crown: 'Crown' },
  lab: 'Design lab', designs: { chart: 'Star chart', ship: 'Spaceship', poster: 'Poster', glow: 'Glowing' }, spheres: { plain: 'Plain', moons: 'Moons', globes: 'Globes', satellites: 'Satellites' }, faces: { jost: 'Clear', baloo: 'Round', oxanium: 'Angular', fell: 'Old print' }, musics: { before: 'As before', new: 'New' },
  stars: ['Vega', 'Rigel', 'Mira', 'Deneb', 'Altair', 'Sirius', 'Spica', 'Atria'],
  round: (n: number, map: string) => `Round ${n}: ${map}`,
  // Who has won a round, and who has won the match: one of them each time, src/said.ts. Everybody's name fits into each of them.
  wins: [
    (name) => `${name} wins the round`, (name) => `The round goes to ${name}`, (name) => `${name} is still shining`, (name) => `${name} holds the orbit`,
    (name) => `${name} stays in the sky`, (name) => `The sky belongs to ${name}`, (name) => `${name} has the hang of it`, (name) => `Clear skies for ${name}`,
    (name) => `Only ${name} still circles`, (name) => `One star remains: ${name}`, (name) => `No burning out for ${name}`, (name) => `It all revolves around ${name}`,
  ] as readonly ((name: string) => string)[],
  won: [
    (name) => `${name} has won!`, (name) => `${name} is the brightest star!`, (name) => `A new fixed star: ${name}!`, (name) => `The stars were with ${name}!`,
    (name) => `${name} reached the stars!`, (name) => `A constellation for ${name}!`, (name) => `Tonight ${name} shines!`, (name) => `A great orbit, ${name}!`,
  ] as readonly ((name: string) => string)[],
  nobody: 'Nobody is left', goal: (n: number) => `Goal: ${n}`, near: 'Can win in the next round',
  plus: (n: number) => `+${n}`,
  menu: 'Menu', pause: 'Pause', goOn: 'Keep playing', close: 'Back', full: 'Full screen', window: 'Leave full screen', stop: 'Stop this match', games: 'Other games', ask: 'Stop this match?', yes: 'Yes, stop',
  choose: 'Choose', back: 'Back', less: 'Less', more: 'More', newer: 'New version', notThis: 'This key is not for playing',
  keys: { Space: 'Space', Enter: 'Enter', NumpadEnter: 'Num Enter', Backspace: 'Backspace', Escape: 'Esc', Delete: 'Del', Insert: 'Ins', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn' } as Record<string, string>,
  numpad: (key: string) => `Num ${key}`, tapping: 'Finger', phone: { ok: 'OK', back: 'Back' },
};
export type Texts = typeof en;
