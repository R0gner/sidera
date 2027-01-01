/**
 * Everything that is pressed: keys, controllers, fingers and the mouse, all in the same form. One question for each picture, nothing that
 * was pressed since the last one gets lost. What a press does is decided in src/game.ts.
 */
import { asStandard, kindOfPad, pads, type Lobby, type Pad } from 'couchgames-sdk';

export type What = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'menu';
/** Of whoever has pressed last, for the hints. id: what the browser calls the controller. */
export type Device = { kind: 'keys' | 'phone' | 'finger' } | { kind: 'pad'; id: string };
/** What stands at a place: the key, or the button and which controller */
export type Label = { kind: 'key'; code: string; text: string } | { kind: 'button'; button: number; id: string; pad: number } | { kind: 'finger' } | { kind: 'phone' };
export interface Down {
  /** Who it is: one key, one button of one controller, one place to tap, or in a lobby a person */
  source: string;
  /** Exactly this key or button, for up */
  raw: string;
  label: Label;
  /** In menus it goes back, so holding it begins nothing */
  back: boolean;
}
export interface Said { downs: Down[]; ups: string[]; whats: What[]; /** Keys that nobody can play with */ refused: boolean }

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

function wayOf(pad: Pad): What | null {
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
  private readonly tilted = new Map<string, { way: What | null; next: number }>();
  private readonly phones: ReturnType<typeof pads> | null;
  private readonly lobby: Lobby | null;

  constructor(lobby: Lobby | null) {
    this.lobby = lobby;
    this.phones = lobby && pads(lobby);
    this.device = { kind: matchMedia('(pointer: coarse)').matches ? 'finger' : 'keys' };
    addEventListener('keydown', (e) => this.key(e));
    addEventListener('keyup', (e) => this.said.ups.push(`key:${e.code}`));
    addEventListener('blur', () => this.said.ups.push('all'));
    for (const over of ['pointerup', 'pointercancel'] as const) addEventListener(over, () => this.said.ups.push('tap'));
  }

  /** In a lobby the one at the keyboard, with everything that is pressed there. Otherwise every key is somebody else. */
  private atKeys(): string | null { return this.lobby?.seats.find((s) => s.input === 'keyboard')?.person ?? null; }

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
    this.said.downs.push({ source: person ? `person:${person}` : raw, raw, back: false, label: { kind: 'key', code: e.code, text: e.key.length === 1 ? e.key : e.code } });
  }

  /** A finger or the mouse: at its own place, or in a lobby for whoever sits at the keyboard with it */
  tap(place: number, kind: string): void {
    this.device = { kind: kind === 'mouse' ? 'keys' : 'finger' };
    const person = this.atKeys();
    if (this.lobby && !person) return;
    this.said.downs.push({ source: person ? `person:${person}` : `tap:${place}`, raw: 'tap', back: false, label: { kind: 'finger' } });
  }

  private controllers(): { pad: Pad; who: string; source: string | null; index: number }[] {
    if (this.lobby) return this.lobby.seats.flatMap(({ person, pad: index }) => { const pad = this.phones!.of(person); return pad ? [{ pad, who: `pad:${person}`, source: `person:${person}`, index: index ?? 0 }] : []; });
    let list: readonly (Gamepad | null)[] = [];
    try { list = Array.from(navigator.getGamepads()); } catch { /* not allowed here, the same as none */ }
    return list.flatMap((pad) => (pad?.connected ? [{ pad: { ...asStandard(pad), connected: true, id: pad.id } as Pad, who: `pad:${pad.index}`, source: null, index: pad.index }] : []));
  }

  /** now: milliseconds */
  ask(now: number): Said {
    for (const { pad, who, source, index } of this.controllers()) {
      const id = pad.id ?? '', before = this.held.get(who) ?? new Set<number>(), on = new Set<number>();
      pad.buttons.forEach((b, i) => { if (b.pressed || b.value > 0.5) on.add(i); });
      for (const b of on) {
        if (before.has(b)) continue;
        this.device = id ? { kind: 'pad', id } : { kind: 'phone' };
        const does = meaning(b, id), raw = `${who}:${b}`;
        if (does) this.said.whats.push(does);
        if (canPlayPad(b, id)) this.said.downs.push({ source: source ?? raw, raw, back: does === 'back', label: id ? { kind: 'button', button: b, id, pad: index + 1 } : { kind: 'phone' } });
      }
      for (const b of before) if (!on.has(b)) this.said.ups.push(`${who}:${b}`);
      this.held.set(who, on);
      const way = wayOf(pad), last = this.tilted.get(who);
      if (!way) { this.tilted.delete(who); continue; }
      const again = last?.way === way;
      if (again && now < last.next) continue;
      this.device = id ? { kind: 'pad', id } : { kind: 'phone' };
      this.said.whats.push(way);
      this.tilted.set(who, { way, next: now + (again ? NEXT : FIRST) });
    }
    const said = this.said;
    this.said = { downs: [], ups: [], whats: [], refused: false };
    return said;
  }
}
