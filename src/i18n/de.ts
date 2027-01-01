/** Aller sichtbare Text auf Deutsch. */
import type { Texts } from './en.ts';

export const de: Texts = {
  title: 'Sidera',
  how: ['Im Feld: festhalten, loslassen.', 'Draußen: Schub. Dann trifft dich nichts.', 'Freie Kugeln werden deine. Fremde: raus.'],
  press: 'Jede Taste macht mit', tap: 'Platz antippen und mitmachen', one: 'Es fehlt noch jemand',
  start: 'Los', hold: 'oder deine Taste halten', again: 'Noch einmal', change: 'Ändern',
  free: 'Frei', computer: 'Computer',
  rows: { fill: 'Computergegner', grade: 'Schwierigkeit', length: 'Länge', map: 'Karte', volume: 'Lautstärke' },
  none: 'keine', upTo: (n) => `bis ${n}`,
  grades: { easy: 'Leicht', medium: 'Mittel', hard: 'Schwer' },
  lengths: { short: 'Kurz', normal: 'Normal', long: 'Lang' },
  to: (length, points) => `${length}, bis ${points}`,
  mixed: 'Immer eine andere',
  maps: {
    crown: 'Krone', twins: 'Zwillinge', moons: 'Drei Monde', stones: 'Trittsteine', rings: 'Drei Ringe', hole: 'Schwarzes Loch', gate: 'Das Tor', wanderers: 'Wanderer', belt: 'Der Gürtel', unequal: 'Zwerg und Riese',
    chain: 'Die Kette', carousel: 'Karussell',
  },
  stars: ['Wega', 'Rigel', 'Mira', 'Deneb', 'Atair', 'Sirius', 'Spica', 'Atria'],
  round: (n, map) => `Runde ${n}: ${map}`,
  wins: (name) => `${name} gewinnt die Runde`, nobody: 'Niemand ist übrig', won: (name) => `${name} hat gewonnen!`, goal: (n) => `Ziel: ${n}`, near: 'Kann in der nächsten Runde gewinnen',
  plus: (n) => `+${n}`,
  menu: 'Menü', pause: 'Pause', goOn: 'Weiterspielen', close: 'Zurück', full: 'Vollbild', window: 'Vollbild beenden', stop: 'Partie beenden', games: 'Andere Spiele', ask: 'Partie beenden?', yes: 'Ja, beenden',
  choose: 'Auswählen', back: 'Zurück', less: 'Weniger', more: 'Mehr', notThis: 'Diese Taste ist nicht zum Spielen',
  keys: { Space: 'Leertaste', Enter: 'Enter', NumpadEnter: 'Num Enter', Backspace: 'Löschen', Escape: 'Esc', Delete: 'Entf', Insert: 'Einfg', Home: 'Pos 1', End: 'Ende', PageUp: 'Bild auf', PageDown: 'Bild ab' },
  numpad: (key) => `Num ${key}`, tapping: 'Finger', phone: { ok: 'OK', back: 'Zurück' },
};
