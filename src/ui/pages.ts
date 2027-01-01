/** The pages, as elements. They only show what src/game.ts says. */
import { kindOfPad } from 'couchgames-sdk';
import type { Game, Item } from '../game.ts';
import type { Device, Label } from '../input.ts';
import type { Match } from '../sim/index.ts';
import { button, icon, sign, type PadPlace } from './icons.ts';
import { make } from './dom.ts';
import { titleAt } from './layout.ts';

const PLACES: readonly PadPlace[] = ['lower', 'right', 'left', 'upper'];
/** What is printed on the buttons, by their number. Nobody knows it of others: then only the place. */
const PRINTED = { nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '', '', 'L3', 'R3'], xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', '', '', 'LS', 'RS'], other: ['', '', '', '', 'L1', 'R1', 'L2', 'R2', '', '', 'L3', 'R3'] } as const;
const printed = (id: string, b: number): string => PRINTED[kindOfPad(id) || (/xbox|xinput|045e/i.test(id) ? 'xbox' : 'other')][b] ?? '';
const padButton = (id: string, b: number): Node[] => [...(b < 4 ? [button(PLACES[b]!)] : []), ...(printed(id, b) ? [make('b', {}, printed(id, b))] : [])];

export class Pages {
  private readonly game: Game;
  private readonly page: HTMLElement;
  private readonly cards: HTMLButtonElement[];
  private readonly corner: HTMLButtonElement;

  constructor(game: Game, places: HTMLElement, page: HTMLElement) {
    this.game = game;
    this.page = page;
    this.cards = Array.from({ length: 8 }, () => make('button.place', { type: 'button' }));
    this.corner = make('button.corner', { type: 'button', ariaLabel: game.t.menu, onclick: () => { if (game.above) game.goOn(); else game.pause(); } }, icon('menu'));
    places.append(make('div.strip.first', {}, ...this.cards.slice(0, 4)), make('div.strip.second', {}, ...this.cards.slice(4)), this.corner);
    game.changed = () => this.show();
    addEventListener('pointerdown', (e) => {
      const at = e.target as Element | null;
      if (at?.closest('.corner, #page button')) return;
      const card = this.cards.findIndex((c) => c === at);
      game.tapped(e.clientX, e.clientY, card < 0 ? null : card, e.pointerType);
    });
    // Nothing keeps the focus of the browser: a key would press it once more
    addEventListener('mousedown', (e) => e.preventDefault());
    addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private key(label: Label): HTMLElement {
    const { t } = this.game;
    switch (label.kind) {
      case 'key': {
        const pad = /^Numpad(\d|Add|Subtract|Multiply|Divide|Decimal)/.test(label.code) && label.text.length === 1;
        return make('kbd', {}, pad ? t.numpad(label.text) : t.keys[label.code] ?? (label.text.length === 1 ? label.text.toUpperCase().slice(0, 1) : label.code));
      }
      case 'button': return make('kbd', {}, ...(label.unsure ? [button(null)] : padButton(label.id, label.button)), ` ${label.pad}`);
      case 'finger': return make('span.key', {}, icon('finger'));
      case 'phone': return make('kbd', {}, icon('hold'));
    }
  }
  private hint(what: 'ok' | 'back', device: Device): Node[] {
    const { t } = this.game;
    switch (device.kind) {
      case 'finger': return [];
      case 'keys': return [make('kbd', {}, t.keys[what === 'ok' ? 'Enter' : 'Escape']!)];
      case 'phone': return [make('kbd', {}, t.phone[what])];
      case 'pad': return device.unsure ? [] : [make('kbd', {}, ...padButton(device.id, what === 'ok' ? 0 : 2))];
    }
  }

  /** Every picture: only what moves */
  frame(): void {
    const { held, holder } = this.game;
    this.page.style.setProperty('--held', held.toFixed(3));
    this.cards.forEach((c, i) => c.style.setProperty('--held', i === holder ? held.toFixed(3) : '0'));
  }

  show(): void {
    const { game } = this, { layout, page, above, match } = game, body = document.body;
    body.className = [layout.sides ? 'sides' : 'ends', page, above ? 'above' : ''].join(' ').trim();
    body.style.setProperty('--strip', `${layout.strip}px`);
    body.style.setProperty('--corner', `${layout.corner}px`);
    this.places();
    this.page.replaceChildren(...this.content(match));
  }

  private places(): void {
    const { game } = this, { t, page, match, seats } = game, line = game.lineup;
    this.cards.forEach((card, i) => {
      const own = seats.all[i], player = page === 'home' ? line.find((p) => p.place === i) : match?.players.find((p) => p.place === i), look = game.who(i);
      const isOut = page === 'match' && match!.phase !== 'ready' && !match!.world.stars.some((s) => s.id === i && s.out < 0), away = !!game.lobby && own !== null && !game.lobby.group.people.find((p) => p.id === own?.person)?.here;
      card.className = ['place', player ? 'taken' : 'free', own ? 'person' : '', isOut ? 'out' : '', away ? 'away' : ''].join(' ');
      // In a match the whole picture is for tapping, see tapped() in src/game.ts
      card.disabled = page !== 'home';
      card.style.setProperty('--own', look.color);
      if (!player) { card.replaceChildren(...(page === 'home' && !game.lobby ? [icon('join')] : [])); card.ariaLabel = t.free; return; }
      card.ariaLabel = look.name;
      const name = make('span.name', {}, look.name);
      // In a match they are not seen, only read aloud
      if (page !== 'home') { card.replaceChildren(name); return; }
      card.replaceChildren(make('span.who', {}, sign(look.sign), name), own ? (game.lobby ? '' : this.key(own.label)) : icon('computer'));
    });
  }

  private row(item: Item, i: number): HTMLElement {
    const { game } = this, { t } = game, on = i === game.chosen && game.input.device.kind !== 'finger' ? ' on' : '', cls = `item${on}`;
    if (item.turn) {
      const turn = (by: 1 | -1) => make('button.turn', { type: 'button', ariaLabel: `${item.text}: ${by === 1 ? t.more : t.less}`, onclick: () => game.click(item.id, by) }, icon(by === 1 ? 'more' : 'less'));
      return make('div', { className: `${cls} row` }, make('span.label', {}, item.text), turn(-1), make('span.value', {}, item.value ?? ''), turn(1));
    }
    return make('button', { type: 'button', className: cls, onclick: () => game.click(item.id) }, item.text);
  }

  private content(match: Match | null): Node[] {
    const { game } = this, { t } = game;
    if (game.above) return [this.menu()];
    switch (game.page) {
      case 'home': return [this.home()];
      case 'done': return [make('div.sheet.done', {}, make('h1', {}, t.won(game.who(match!.winner).name)), this.standing(match!), make('div.choices', {}, ...game.items.map((it, i) => this.row(it, i))), make('p.hint', {}, game.input.device.kind === 'finger' ? '' : t.hold))];
      case 'match': {
        if (match!.phase === 'ready') return [this.title(match!)];
        if (match!.phase !== 'over') return [];
        const winner = match!.world.stars.find((s) => s.out < 0);
        return [make('div.sheet.over', {}, make('h2', {}, winner ? t.wins(game.who(winner.id).name) : t.nobody), this.standing(match!))];
      }
    }
  }

  private title({ round, world }: Match): HTMLElement {
    const { layout, t } = this.game, { x, y } = titleAt(layout, world.stars), title = make('p.title', {}, t.round(round, t.maps[world.map]!));
    title.style.left = `${x * 100}%`; title.style.top = `${y * 100}%`;
    return title;
  }
  private home(): HTMLElement {
    const { game } = this, { t, ready } = game, finger = game.input.device.kind === 'finger', people = game.seats.people.length;
    const how = make('ul.how', {}, ...t.how.map((text, i) => make('li', {}, icon((['hold', 'dash', 'sphere'] as const)[i]!), make('span', {}, text))));
    const go = ready ? make('button.start', { type: 'button', onclick: () => game.click('start') }, make('span', {}, t.start)) : make('p.prompt', {}, people ? t.one : finger ? t.tap : t.press);
    const under = game.wrongKey ? t.notThis : ready && !finger ? t.hold : '';
    return make('div.home', {}, make('div.left', {}, make('h1', {}, t.title), how, make('div.go', {}, go, make('p.hint', {}, under))), make('div.right', {}, ...game.items.map((it, i) => this.row(it, i))));
  }

  /** Who has how many points, and how far it is */
  private standing({ players, goal, phase }: Match): HTMLElement {
    const { game } = this, { t } = game;
    return make('div.standing', {}, make('p.goal', {}, t.goal(goal)), ...players.slice().sort((a, b) => b.points - a.points || a.place - b.place).map((p) => {
      const look = game.who(p.place), line = make('div.line', {}, sign(look.sign), make('span.name', {}, look.name), make('span.bar', {}, make('i')), make('span.won', {}, phase === 'over' && p.won ? t.plus(p.won) : ''), make('b', {}, `${p.points}`));
      line.style.setProperty('--own', look.color);
      line.style.setProperty('--part', `${Math.min(1, p.points / goal)}`);
      return line;
    }));
  }

  private menu(): HTMLElement {
    const { game } = this, { t, above } = game, { device } = game.input;
    const title = above === 'ask' ? t.ask : game.running ? t.pause : t.menu, hint = (what: 'ok' | 'back', text: string): Node[] => { const sign = this.hint(what, device); return sign.length ? [make('span', {}, ...sign, text)] : []; };
    return make('div.sheet.menu', {}, make('h2', {}, title), make('div.choices', {}, ...game.items.map((it, i) => this.row(it, i))), make('p.hint', {}, ...(game.items[game.chosen]?.press ? hint('ok', t.choose) : []), ...hint('back', t.back)));
  }
}
