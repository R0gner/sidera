/**
 * Everything that is pressed: keys, controllers, fingers and the mouse, all in the same form. One question for each picture, nothing that
 * was pressed since the last one gets lost. What a press does is decided in src/game.ts.
 */
import { asStandard, kindOfPad, pads, type Lobby, type Pad } from 'couchgames-sdk';

export type What = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'menu';
/** Of whoever has pressed last, for the hints. id: what the browser calls the controller. */
export type Device = { kind: 'keys' | 'phone' | 'finger' } | { kind: 'pad'; id: string; /** Nobody knows which button is where, see Down */ unsure: boolean };
/** What stands at a place: the key, or the button and which controller */
export type Label = { kind: 'key'; code: string; text: string } | { kind: 'button'; button: number; id: string; pad: number; unsure: boolean } | { kind: 'finger' } | { kind: 'phone' };
export interface Down {
  /** When it was pressed, in milliseconds of the page. Pictures can be late, this is not. */
  at: number;
  /** Who it is: one key, one button of one controller, one place to tap, or in a lobby a person */
  source: string;
  /** Exactly this key or button, for up */
  raw: string;
  label: Label;
  /** In menus it goes back, so holding it begins nothing */
  back: boolean;
  /** The left button of a controller: on the first page whoever plays with it leaves */
  leaves: boolean;
  /** The browser does not know this controller (Firefox, with some): its numbers say nothing about the places, so every button is for playing. */
  unsure: boolean;
}
export interface Said { downs: Down[]; ups: { raw: string; at: number }[]; whats: What[]; /** Keys that nobody can play with */ refused: boolean }

const WAYS: Readonly<Record<string, What>> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
/** What the browser or the system needs */
const TAKEN = /^(Escape|Tab|Arrow.*|Meta.*|Control.*|Alt.*|Shift.*|OS.*|F\d+|ContextMenu|PrintScreen|ScrollLock|Pause|CapsLock|NumLock|Fn.*|Browser.*|Launch.*|Audio.*|Media.*|Power|Sleep|WakeUp|)$/;
export const canPlay = (code: string): boolean => !TAKEN.test(code);

const LOWER = 0, RIGHT = 1, LEFT = 2, SELECT = 8, START = 9, CROSS = 12, HOME = 16, TILTED = 0.6, FIRST = 380, NEXT = 130;
const CROSSED: readonly What[] = ['up', 'down', 'left', 'right'];
/**
 * In menus the lower button confirms and the left one goes back, whatever is printed on them, and the right one does what people of this
 * controller are used to. A phone has "OK" and "Back". As in every game of the lobby: docs/controls.md of Couchgames.
 */
export function meaning(button: number, id: string): What | null {
  if (button === START) return 'menu';
  if (button === LOWER) return 'ok';
  if (button === RIGHT) return id && kindOfPad(id) === 'nintendo' ? 'ok' : 'back';
  return button === LEFT && id ? 'back' : null;
}
/** Of a controller everything is for playing but the cross, which chooses, and what opens the menu. A phone has one large button, and "Back" is none. */
export const canPlayPad = (button: number, id: string): boolean => button !== START && button !== SELECT && button < HOME && !(button >= CROSS && button < CROSS + 4) && !(button === RIGHT && !id);

/** So far a button that is pressed little by little has to go, of the way that is left from where it rests */
const PRESSED = 0.55, NEUTRAL = 0.35;
/**
 * What is pressed on one controller. Triggers and sticks of some rest somewhere else than at 0. That never counts: a button has to go
 * beyond where it rests, and a stick has to have been in its middle before. The first press, with which a browser shows a controller at
 * all, counts.
 */
export class Feel {
  private readonly rest: number[] = [];
  private calm = false;
  read(pad: Pick<Pad, 'buttons' | 'axes'>): { on: Set<number>; way: What | null } {
    const on = new Set<number>();
    pad.buttons.forEach((b, i) => {
      const value = b.value || (b.pressed ? 1 : 0), rest = this.rest[i] = Math.min(this.rest[i] ?? 1, value < 1 ? value : this.rest[i] ?? 0);
      if (value > rest + (1 - rest) * PRESSED) on.add(i);
    });
    this.calm ||= Math.max(Math.abs(pad.axes[0] ?? 0), Math.abs(pad.axes[1] ?? 0)) < NEUTRAL;
    return { on, way: wayOf(this.calm ? pad : { ...pad, buttons: pad.buttons, axes: [] }) };
  }
}

function wayOf(pad: Pick<Pad, 'buttons' | 'axes'>): What | null {
  for (let i = 0; i < 4; i++) if (pad.buttons[CROSS + i]?.pressed) return CROSSED[i]!;
  const x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0;
  if (Math.max(Math.abs(x), Math.abs(y)) < TILTED) return null;
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'left' : 'right';
  return y < 0 ? 'up' : 'down';
}

export class Input {
  device: Device;
  private said: Said = { downs: [], ups: [], whats: [], refused: false };
  private readonly held = new Map<string, Set<number>>();
  private readonly feels = new Map<string, Feel>();
  private readonly tilted = new Map<string, { way: What | null; next: number }>();
  private readonly phones: ReturnType<typeof pads> | null;
  private readonly lobby: Lobby | null;

  constructor(lobby: Lobby | null) {
    this.lobby = lobby;
    this.phones = lobby && pads(lobby);
    this.device = { kind: matchMedia('(pointer: coarse)').matches ? 'finger' : 'keys' };
    addEventListener('keydown', (e) => this.key(e));
    addEventListener('keyup', (e) => this.said.ups.push({ raw: `key:${e.code}`, at: e.timeStamp }));
    addEventListener('blur', (e) => this.said.ups.push({ raw: 'all', at: e.timeStamp }));
    for (const over of ['pointerup', 'pointercancel'] as const) addEventListener(over, (e) => this.said.ups.push({ raw: 'tap', at: e.timeStamp }));
  }

  /** In a lobby the one at the keyboard, with everything that is pressed there. Otherwise every key is somebody else. */
  atKeys(): string | null { return this.lobby?.seats.find((s) => s.input === 'keyboard')?.person ?? null; }

  private key(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const way = WAYS[e.code];
    if (canPlay(e.code) || way || e.code === 'Tab' || e.code === 'Escape') e.preventDefault();
    if (way) this.said.whats.push(way);
    if (e.repeat) return;
    this.device = { kind: 'keys' };
    if (e.code === 'Escape') { this.said.whats.push('menu'); return; }
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') this.said.whats.push('ok');
    if (!canPlay(e.code)) { this.said.refused ||= !way; return; }
    const raw = `key:${e.code}`, person = this.atKeys();
    if (this.lobby && !person) return;
    this.said.downs.push({ at: e.timeStamp, source: person ? `person:${person}` : raw, raw, back: false, leaves: false, unsure: false, label: { kind: 'key', code: e.code, text: e.key.length === 1 ? e.key : e.code } });
  }

  /** A finger or the mouse: at its own place, or in a lobby for whoever sits at the keyboard with it */
  tap(place: number, kind: string): void {
    this.device = { kind: kind === 'mouse' ? 'keys' : 'finger' };
    const person = this.atKeys();
    if (this.lobby && !person) return;
    this.said.downs.push({ at: performance.now(), source: person ? `person:${person}` : `tap:${place}`, raw: 'tap', back: false, leaves: false, unsure: false, label: { kind: 'finger' } });
  }

  /** What each controller of this browser is called, by its number */
  names(): Map<number, string> { return new Map(this.lobby ? [] : this.controllers().map(({ index, pad }) => [index, pad.id ?? ''])); }

  private controllers(): { pad: Pad; who: string; source: string | null; index: number; unsure: boolean }[] {
    if (this.lobby) return this.lobby.seats.flatMap(({ person, pad: index }) => { const pad = this.phones!.of(person); return pad ? [{ pad, who: `pad:${person}`, source: `person:${person}`, index: index ?? 0, unsure: false }] : []; });
    let list: readonly (Gamepad | null)[] = [];
    try { list = Array.from(navigator.getGamepads()); } catch { /* not allowed here, the same as none */ }
    return list.flatMap((pad) => {
      if (!pad?.connected) return [];
      const { buttons, axes, mapping } = asStandard(pad);
      return [{ pad: { buttons, axes, mapping, connected: true, id: pad.id } as Pad, who: `pad:${pad.index}`, source: null, index: pad.index, unsure: mapping !== 'standard' }];
    });
  }

  /** Another page is there: a direction that is still held from the one before counts again once it was let go */
  rest(): void { for (const t of this.tilted.values()) t.next = Infinity; }

  /** now: milliseconds */
  ask(now: number): Said {
    for (const { pad, who, source, index, unsure } of this.controllers()) {
      const key = `${who} ${pad.id ?? ''}`, feel = this.feels.get(key) ?? new Feel(), { on, way } = feel.read(pad), id = pad.id ?? '', before = this.held.get(who) ?? new Set<number>();
      this.feels.set(key, feel);
      for (const b of on) {
        if (before.has(b)) continue;
        this.device = id ? { kind: 'pad', id, unsure } : { kind: 'phone' };
        const does = meaning(b, id), raw = `${who}:${b}`;
        if (does) this.said.whats.push(does);
        if (unsure || canPlayPad(b, id)) this.said.downs.push({ at: performance.now(), source: source ?? raw, raw, back: does === 'back' && !unsure, leaves: b === LEFT && !!id && !unsure, unsure, label: id ? { kind: 'button', button: b, id, pad: index + 1, unsure } : { kind: 'phone' } });
      }
      for (const b of before) if (!on.has(b)) this.said.ups.push({ raw: `${who}:${b}`, at: performance.now() });
      this.held.set(who, on);
      const last = this.tilted.get(who);
      if (!way) { this.tilted.delete(who); continue; }
      const again = last?.way === way;
      if (again && now < last.next) continue;
      this.device = id ? { kind: 'pad', id, unsure } : { kind: 'phone' };
      this.said.whats.push(way);
      this.tilted.set(who, { way, next: now + (again ? NEXT : FIRST) });
    }
    const said = this.said;
    this.said = { downs: [], ups: [], whats: [], refused: false };
    return said;
  }
}
