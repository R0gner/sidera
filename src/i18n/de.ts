/** Aller sichtbare Text auf Deutsch. */
import type { Texts } from './en.ts';

export const de: Texts = {
  title: 'Sidera',
  how: ['Im Feld: festhalten, loslassen.', 'Draußen: Schub. Dann trifft dich nichts.', 'Freie Kugeln werden deine. Fremde: raus.'],
  voyage: 'Jede Kugel: raus. Einer im Ziel genügt.',
  press: 'Jede Taste macht mit', tap: 'Platz antippen und mitmachen', one: 'Es fehlt noch jemand',
  start: 'Los', hold: 'oder deine Taste halten', tapHold: 'Deine Taste tippen: anderer Schweif. Halten: los.', pressTail: 'Deine Taste tippen: anderer Schweif', tapTail: 'Deinen Platz antippen: anderer Schweif', leave: 'Raus', leaves: (name) => `${name} geht raus`, again: 'Noch einmal', change: 'Ändern', open: 'Öffnen', other: 'Einstellungen ändern',
  free: 'Frei', computer: 'Computer',
  sides: ['Gegeneinander', 'Gemeinsam'],
  rows: { level: 'Level', fill: 'Computergegner', grade: 'Schwierigkeit', mode: 'Modus', length: 'Länge', map: 'Karte', volume: 'Lautstärke', face: 'Schrift', design: 'Design', spheres: 'Kugeln', music: 'Musik' },
  none: 'keine', upTo: (n) => `bis ${n} Spieler`,
  grades: { easy: 'Leicht', medium: 'Mittel', hard: 'Schwer' },
  lengths: { short: 'Kurz', normal: 'Normal', long: 'Lang' },
  modes: { normal: 'Normal', billiards: 'Kollisionskurs' }, about: { normal: 'Freie Bahn', billiards: 'Alles prallt ab', voyage: 'Die Reise' },
  to: (length, points) => `${length}, ${points} Punkte`,
  mixed: 'Immer eine andere',
  maps: {
    crown: 'Krone', twins: 'Zwillinge', moons: 'Drei Monde', stones: 'Trittsteine', rings: 'Drei Ringe', hole: 'Schwarzes Loch', gate: 'Das Tor', wanderers: 'Wanderer', belt: 'Der Gürtel', unequal: 'Zwerg und Riese',
    chain: 'Die Kette', carousel: 'Karussell', earth: 'Erde und Mond',
  },
  levels: { orbits: 'Umlaufbahnen', streams: 'Ströme', walls: 'Mauern', ferries: 'Fähren', beacon: 'Leuchtfeuer', pull: 'Der Sog', barrier: 'Schranke', fragments: 'Bruchstücke', hunter: 'Jäger', storm: 'Sturm' },
  atLevel: (n, name) => `${n}: ${name}`, level: (n, name) => `Level ${n}: ${name}`, tries: (n) => `Versuch ${n}`, through: (tries) => (tries > 1 ? `Geschafft im ${tries}. Versuch!` : 'Auf Anhieb geschafft!'), home: 'Die Reise ist geschafft!',
  tails: { light: 'Lichtschweif', flames: 'Flammen', sparks: 'Funken', engraving: 'Kupferstich', fire: 'Feuer', ribbon: 'Band', stars: 'Sternbild', hoops: 'Reifen' },
  lab: 'Designlabor', designs: { chart: 'Sternkarte', ship: 'Raumschiff', poster: 'Plakat', glow: 'Leuchtend' }, spheres: { plain: 'Schlicht', moons: 'Monde', globes: 'Globen', satellites: 'Trabanten' }, faces: { jost: 'Klar', baloo: 'Rund', oxanium: 'Kantig', fell: 'Alter Druck' }, musics: { before: 'Bisher', new: 'Neu' },
  stars: ['Wega', 'Rigel', 'Mira', 'Deneb', 'Atair', 'Sirius', 'Spica', 'Atria'],
  round: (n, map) => `Runde ${n}: ${map}`,
  wins: [
    (name) => `${name} gewinnt die Runde`, (name) => `Die Runde geht an ${name}`, (name) => `${name} leuchtet noch`, (name) => `${name} hält die Umlaufbahn`,
    (name) => `${name} bleibt am Himmel`, (name) => `Der Himmel gehört ${name}`, (name) => `${name} hat den Bogen raus`, (name) => `Freie Bahn für ${name}`,
    (name) => `Nur ${name} kreist noch`, (name) => `Ein Stern bleibt: ${name}`, (name) => `${name} verglüht heute nicht`, (name) => `Alles dreht sich um ${name}`,
  ],
  won: [
    (name) => `${name} hat gewonnen!`, (name) => `${name} ist der hellste Stern!`, (name) => `Ein neuer Fixstern: ${name}!`, (name) => `Sternstunde für ${name}!`,
    (name) => `Alle Sterne für ${name}!`, (name) => `Ein Sternbild für ${name}!`, (name) => `Heute Nacht strahlt ${name}!`, (name) => `Steile Flugbahn, ${name}!`,
  ],
  nobody: 'Niemand ist übrig', goal: (n) => `Ziel: ${n}`, near: 'Kann in der nächsten Runde gewinnen',
  plus: (n) => `+${n}`,
  menu: 'Menü', pause: 'Pause', goOn: 'Weiterspielen', close: 'Zurück', full: 'Vollbild', window: 'Vollbild beenden', stop: 'Partie beenden', games: 'Andere Spiele', ask: 'Partie beenden?', yes: 'Ja, beenden',
  choose: 'Auswählen', back: 'Zurück', less: 'Weniger', more: 'Mehr', newer: 'Neue Version', notThis: 'Diese Taste ist nicht zum Spielen',
  keys: { Space: 'Leertaste', Enter: 'Enter', NumpadEnter: 'Num Enter', Backspace: 'Löschen', Escape: 'Esc', Delete: 'Entf', Insert: 'Einfg', Home: 'Pos 1', End: 'Ende', PageUp: 'Bild auf', PageDown: 'Bild ab' },
  numpad: (key) => `Num ${key}`, tapping: 'Finger', phone: { ok: 'OK', back: 'Zurück' },
};
