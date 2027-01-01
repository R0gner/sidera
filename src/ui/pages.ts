/** The pages, as elements. They only show what src/game.ts says. */
import { kindOfPad } from 'couchgames-sdk';
import type { Game, Item } from '../game.ts';
import type { Device, Label } from '../input.ts';
import { GLORY, laidIn, leaderOf, LEVELS, NOBODY, RATE, WORLD, type Match } from '../sim/index.ts';
import { portrait, sampler } from '../view/draw.ts';
import { rowsOf } from '../view/tally.ts';
import { gloryAt } from '../view/triumph.ts';
import { button, icon, type PadPlace } from './icons.ts';
import { dress, make, settle } from './dom.ts';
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
  private readonly outs: HTMLButtonElement[];
  private readonly news: HTMLElement;
  private readonly corner: HTMLButtonElement;
  /** How much smaller the line of whoever has won the match has to be to fit */
  private fits = 1;
  /** Which page stands there. Only another one comes anew, otherwise what stands there changes. */
  private shown = '';
  /** The table, with what moves in it. left, top: where a line stands. from, wide: its bar. off: where points fly off. */
  private lines: { place: number; comet: HTMLCanvasElement; line: HTMLElement; bar: HTMLElement; mark: HTMLElement; coming: HTMLElement; points: HTMLElement; dots: HTMLElement[]; sparks: HTMLElement[]; left: number; top: number; from: number; wide: number; off: number }[] = [];

  constructor(game: Game, places: HTMLElement, page: HTMLElement) {
    this.game = game;
    this.page = page;
    this.cards = Array.from({ length: 8 }, () => make('button.place', { type: 'button' }));
    this.outs = this.cards.map((_, i) => make('button.leave', { type: 'button', onclick: () => game.leave(i) }, icon('close')));
    const slots = this.cards.map((card, i) => make('div.slot', {}, card, this.outs[i]!));
    this.news = make('p.news', { role: 'status' });
    this.corner = make('button.corner', { type: 'button', ariaLabel: game.t.menu, onclick: () => { if (game.above) game.goOn(); else game.pause(); } }, icon('menu'));
    places.append(make('div.strip.first', {}, ...slots.slice(0, 4)), make('div.strip.second', {}, ...slots.slice(4)), this.corner, this.news);
    game.changed = () => this.show();
    addEventListener('pointerdown', (e) => {
      const at = e.target as Element | null;
      if (at?.closest('.corner, .leave, #page button')) return;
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
  private hint(what: 'ok' | 'back' | 'turn', device: Device): Node[] {
    const { t } = this.game;
    if (what === 'turn') return device.kind === 'finger' || (device.kind === 'pad' && device.unsure) ? [] : [make('kbd', {}, icon('less'), icon('more'))];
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
    this.moving();
    if (this.game.above === 'lab') this.sampled();
  }
  private sampled(): void { const { game } = this, sample = this.page.querySelector<HTMLCanvasElement>('.sample'); if (sample) sampler(sample, game.options.design, game.options.spheres, (i) => game.who(i), game.clock); }
  /** What comes after a round and after a match, in steps of the match */
  private moving(): void {
    const { game } = this, { match, page, past } = game;
    if (!match || game.above || match.phase === 'fly' || match.phase === 'ready') return;
    const sheet = this.page.querySelector<HTMLElement>('.sheet'), since = match.phase === 'over' ? past - 0.45 * RATE : past - GLORY.table;
    if (sheet) sheet.style.opacity = Math.min(1, Math.max(0, since / (0.35 * RATE))).toFixed(2);
    this.count(match);
    if (page !== 'done') return;
    const name = this.page.querySelector<HTMLElement>('.glory'), { name: y, size } = gloryAt(innerWidth, innerHeight, past / RATE);
    if (name) Object.assign(name.style, { top: `${y}px`, fontSize: `${size * this.fits}px`, opacity: Math.min(1, Math.max(0, past / RATE - 0.4) / 0.5).toFixed(2) });
  }

  show(): void {
    const { game } = this, { layout, page, above, match } = game, body = document.body;
    dress(game.options.design, game.options.face);
    body.className = [layout.sides ? 'sides' : 'ends', page, above ? 'above' : '', game.options.design].join(' ').trim();
    body.style.setProperty('--strip', `${layout.strip}px`);
    body.style.setProperty('--corner', `${layout.corner}px`);
    this.places();
    this.news.textContent = game.news ? game.t.newer : '';
    const { lines } = this, places = (): string => this.lines.map((l) => l.place).join(), before = places();
    this.lines = [];
    const content = this.content(match), shown = [page, above, match?.round, match?.phase].join(' ');
    // Of a table that stays count() still has hold of its parts
    if (shown === this.shown && places() === before) { settle(this.page, content); this.lines = lines; } else this.page.replaceChildren(...content);
    this.shown = shown;
    this.measure();
    game.spots = Array.from(this.page.querySelectorAll('.item'), (e) => e.getBoundingClientRect());
    const sways = above === 'comets', comets = sways ? Array.from(this.page.querySelectorAll<HTMLElement>('.mate[data-place]'), (e) => [Number(e.dataset['place']), e] as const) : page === 'home' && !above ? this.cards.map((card, place) => [place, card] as const) : [];
    game.shown = comets.flatMap(([place, card]) => { const at = card.querySelector('.comet')?.getBoundingClientRect(); return at ? [{ place, x: at.left + at.width / 2, y: at.top + at.height / 2, wide: at.width, sways }] : []; });
    this.moving();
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
      this.outs[i]!.hidden = page !== 'home' || !own || !!game.lobby;
      this.outs[i]!.ariaLabel = t.leaves(look.name);
      if (!player) { settle(card, page === 'home' && !game.lobby ? [icon('join')] : []); card.ariaLabel = t.free; return; }
      card.ariaLabel = page === 'home' ? `${look.name}, ${t.tails[look.tail]}` : look.name;
      const name = make('span.name', {}, look.name);
      // In a match they are not seen, only read aloud
      if (page !== 'home') { settle(card, [name]); return; }
      settle(card, [make('span.comet'), name, ...(own ? (game.lobby ? [] : [this.key(own.label)]) : [icon('computer')])]);
    });
  }

  private row(item: Item, i: number): HTMLElement {
    const { game } = this, { t } = game, on = i === game.chosen && game.input.device.kind !== 'finger' && game.above !== 'comets' ? ' on' : '', cls = `item${on}`;
    if (item.halves) { const { texts, at } = item.halves; return make('div', { className: `${cls} switch` }, ...texts.map((text, k) => { const half = make('button', { type: 'button', className: `half${k === at ? ' at' : ''}`, onclick: () => game.click(item.id, k ? 1 : -1) }, text); half.ariaPressed = `${k === at}`; return half; })); }
    if (item.turn) {
      const turn = (by: 1 | -1) => make('button.turn', { type: 'button', ariaLabel: `${item.text}: ${by === 1 ? t.more : t.less}`, onclick: () => game.click(item.id, by) }, icon(by === 1 ? 'more' : 'less'));
      return make('div', { className: `${cls} row` }, make('span.label', {}, item.text, ...(item.note ? [make('span.note', {}, item.note)] : [])), turn(-1), make('span.value', {}, item.value ?? ''), turn(1));
    }
    if (item.into) return make('button', { type: 'button', className: `${cls} row into`, onclick: () => game.click(item.id) }, make('span.label', {}, item.text), ...(item.id === 'levels' ? this.marks(game.options.level) : []), make('span.turn', {}, icon('more')));
    return make('button', { type: 'button', className: cls, onclick: () => game.click(item.id) }, item.text);
  }

  private content(match: Match | null): Node[] {
    const { game } = this, { t } = game;
    if (game.above === 'comets') return [this.comets()];
    if (game.above === 'levels') return [this.levels()];
    if (game.above) return [this.menu()];
    switch (game.page) {
      case 'home': return [this.home()];
      case 'done': return [make('h1.glory', {}, match!.settings.mode === 'voyage' ? t.home : (t.won[game.said.match] ?? t.won[0]!)(game.who(match!.winner).name)), ...(game.items.length ? [make('div.sheet.done', {}, ...(match!.settings.mode === 'voyage' ? [make('h2', {}, `${t.levels[match!.world.map]}: ${t.through(match!.tries!)}`)] : [this.standing(match!)]), make('div.choices', {}, ...game.items.map((it, i) => this.row(it, i))), make('p.hint', {}, game.input.device.kind === 'finger' ? '' : t.hold))] : [])];
      case 'match': {
        if (match!.settings.mode === 'voyage') return match!.phase === 'fly' ? [] : [this.level(match!)];
        if (match!.phase === 'ready') return [this.title(match!)];
        if (match!.phase !== 'over') return [];
        const winner = match!.world.stars.find((s) => s.out < 0);
        return [make('div.sheet.over', {}, make('h2', {}, winner ? (t.wins[game.said.round] ?? t.wins[0]!)(game.who(winner.id).name) : t.nobody), this.standing(match!))];
      }
    }
  }

  /** Where one begins and where one wants to get to nothing stands. So it is always at the same place in a level, also when it is tried again. */
  private level({ round, world, phase, tries }: Match): HTMLElement {
    const { t } = this.game, { goal } = laidIn(world.map, world.sky), isDone = (world.reached ?? NOBODY) !== NOBODY, again = tries! + Number(phase === 'over');
    return this.titled(isDone ? t.through(tries!) : again > 1 ? t.tries(again) : t.level(round, t.levels[world.map]!), [world.planets[0]!, goal]);
  }
  private title({ round, world }: Match): HTMLElement { return this.titled(this.game.t.round(round, this.game.t.maps[world.map]!), world.stars); }
  private titled(text: string, free: readonly { x: number; y: number }[]): HTMLElement {
    const { x, y } = titleAt(this.game.layout, free, text.length), title = make('p.title', {}, text);
    title.style.left = `${x * 100}%`; title.style.top = `${y * 100}%`;
    return title;
  }
  private home(): HTMLElement {
    const { game } = this, { t, ready } = game, finger = game.input.device.kind === 'finger', people = game.seats.people.length;
    // The last line is another one in the voyage. Both are there and only one is to be seen, so that nothing moves when one goes over to the other side.
    const { together } = game.options, last = [t.how[2]!, t.voyage].map((text, i) => make('span', together === !!i ? {} : { className: 'off', ariaHidden: 'true' }, text));
    const how = make('ul.how', {}, ...t.how.map((text, i) => make('li', {}, icon((['hold', 'dash', 'sphere'] as const)[i]!), i < 2 ? make('span', {}, text) : make('span.either', {}, ...last))));
    const go = ready ? make('button.start', { type: 'button', onclick: () => game.click('start') }, make('span', {}, t.start)) : make('p.prompt', {}, people ? t.one : finger ? t.tap : t.press);
    const { device } = game.input, mine = device.kind === 'pad' && !device.unsure && !game.lobby && game.seats.people.some((s) => s.label.kind === 'button' && s.label.id === device.id);
    const tails = !people ? '' : finger ? t.tapTail : ready ? t.tapHold : t.pressTail, own = [...(tails ? [make('span', {}, tails)] : []), ...(mine ? [make('span', {}, button('left'), t.leave)] : [])];
    // For a moment something else may stand there. The longest keeps its room, so that nothing moves from row to row.
    const other = game.wrongKey ? [t.notThis] : people && !finger && game.items[game.chosen]?.into ? [make('span', {}, make('kbd', {}, icon('more')), t.open)] : null;
    const under = other && own.length ? [make('div.either', {}, make('div', { className: 'off', ariaHidden: 'true' }, ...own), make('div', {}, ...other))] : other ?? own;
    return make('div.home', {}, make('div.left', {}, make('h1', {}, t.title), how, make('div.go', {}, go, make('p.hint', {}, ...under))), ...game.items.flatMap((it, i) => (it.halves ? [this.row(it, i)] : [])), make('div.right', {}, ...game.items.flatMap((it, i) => (it.into || it.halves ? [] : [this.row(it, i)])), ...this.rooms()), make('div.more', {}, ...game.items.flatMap((it, i) => (it.into && it.id !== 'levels' ? [this.row(it, i)] : []))));
  }

  /** A mark for each level of the world one is in, and it leads to all of them */
  private marks(level: string): Node[] {
    const { done } = this.game.options, from = Math.floor(LEVELS.findIndex((l) => l.id === level) / WORLD) * WORLD;
    return LEVELS.slice(from, from + WORLD).map((l, k) => make('i', { className: ['mark', (from + k + 1) % WORLD ? '' : 'boss', done.includes(l.id) ? 'done' : '', l.id === level ? 'at' : ''].filter(Boolean).join(' ') }));
  }
  /** Every world is a row of its levels, and the last one of each is larger. Above them stands which one is chosen. */
  private levels(): HTMLElement {
    const { game } = this, { t, items, chosen } = game, finger = game.input.device.kind === 'finger', { done, level } = game.options, at = items[finger ? items.findIndex((it) => it.id === level) : chosen];
    const one = (id: string, n: number): HTMLElement => {
      const i = items.findIndex((it) => it.id === id), boss = n % WORLD === 0 ? ' boss' : '';
      if (i < 0) return make('span', { className: `level${boss}`, ariaHidden: 'true' }, make('i.mark'));
      const e = make('button', { type: 'button', className: `item level${boss}${done.includes(id) ? ' done' : ''}${id === level ? ' at' : ''}${!finger && i === chosen ? ' on' : ''}`, onclick: () => game.click(id) }, make('b', {}, `${n}`));
      e.ariaLabel = items[i]!.text;
      return e;
    };
    const worlds = t.worlds.map((name, w) => make('div.world', {}, make('span.name', {}, name), make('div.ten', {}, ...LEVELS.slice(w * WORLD, (w + 1) * WORLD).map((l, k) => one(l.id, w * WORLD + k + 1)))));
    return make('div.levels', {}, make('h2', {}, at && at.id !== 'back' ? at.text : t.rows.level), ...worlds, ...items.flatMap((it, i) => (it.id === 'back' ? [this.row(it, i)] : [])));
  }

  /** What is not there keeps its place, so that nothing moves: five rows, whatever is played. Of the voyage one sees how far one has got, and comes to all of its levels. */
  private rooms(): HTMLElement[] {
    const { game } = this, { together } = game.options, room = (...inside: Node[]): HTMLElement => make('div.room', { ariaHidden: 'true' }, ...inside);
    if (!together) return game.items.some((it) => it.id === 'grade') ? [] : [room()];
    return [...game.items.flatMap((it, i) => (it.id === 'levels' ? [this.row(it, i)] : [])), room(), room(), room()];
  }

  /** Who has how many points, and how far it is. What changes while they arrive is set in count(). */
  private standing(match: Match): HTMLElement {
    const { game } = this, { t } = game;
    this.lines = rowsOf(match, this.past(match), match.phase === 'done' ? match.winner : leaderOf(match)).map(({ place }) => {
      const look = game.who(place), { won } = match.players.find((p) => p.place === place)!, dots = match.phase === 'over' ? Array.from({ length: won }, () => make('i.dot')) : [], sparks = match.phase === 'over' && place === leaderOf(match) ? Array.from({ length: 10 }, () => make('span.spark', {}, icon('near'))) : [];
      const comet = make('canvas.comet', { ariaHidden: 'true' }), bar = make('i'), mark = make('span.near', { ariaLabel: t.near }, icon('near')), coming = make('span.won'), points = make('b'), line = make('div.line', {}, comet, make('span.name', {}, look.name), make('span.bar', {}, bar), mark, coming, points, ...dots, ...sparks);
      line.style.setProperty('--own', look.color);
      return { place, comet, line, bar, mark, coming, points, dots, sparks, left: 0, top: 0, from: 0, wide: 0, off: 0 };
    });
    const table = make('div.standing', {}, make('p.goal', {}, t.goal(match.goal)), ...this.lines.map((l) => l.line));
    table.style.setProperty('--rows', `${Math.ceil(this.lines.length / 2)}`);
    return table;
  }
  private past(match: Match): number { return match.phase === 'over' ? this.game.past : Infinity; }
  /** Where everything is that flies and glides, once it stands in the page */
  private measure(): void {
    const name = this.page.querySelector<HTMLElement>('.glory');
    if (name) { name.style.fontSize = `${gloryAt(innerWidth, innerHeight, 0).size}px`; this.fits = Math.min(1, (name.clientWidth - 1) / name.scrollWidth); }
    for (const l of this.lines) {
      const bar = l.bar.parentElement!;
      portrait(l.comet, l.place, (i) => this.game.who(i), this.game.options.design);
      Object.assign(l, { left: l.line.offsetLeft, top: l.line.offsetTop, from: bar.offsetWidth ? bar.offsetLeft : l.points.offsetLeft, wide: bar.offsetWidth, off: l.coming.offsetLeft + l.coming.offsetWidth / 2 });
    }
  }
  /** Every picture after a round */
  private count(match: Match): void {
    const { t } = this.game, rows = rowsOf(match, this.past(match), match.phase === 'done' ? match.winner : leaderOf(match));
    rows.forEach((row, i) => {
      const l = this.lines[i], old = this.lines[row.from];
      if (!l || !old) return;
      const set = (e: HTMLElement, text: string): void => { if (e.textContent !== text) e.textContent = text; }, back = 1 - row.glide, end = l.from + l.wide * row.part;
      set(l.points, `${row.shown}`); set(l.coming, row.coming && match.phase === 'over' ? t.plus(row.coming) : '');
      l.bar.style.transform = `scaleX(${row.part.toFixed(4)})`;
      // Whoever climbs passes above the others, and whoever falls beneath them. From one column to the other nobody flies across the rest: gone there, and here again.
      const glides = back > 0 && back < 1, falls = glides && row.from < i, across = old.left !== l.left, far = across ? (back > 0.5 ? 1 : 0) : back;
      l.line.style.transform = far ? `translate(${((old.left - l.left) * far).toFixed(1)}px, ${((old.top - l.top) * far).toFixed(1)}px)` : '';
      l.line.style.zIndex = row.burst > 0 && row.burst < 1 ? '3' : !glides ? '' : falls || across ? '0' : row.from > i ? '2' : '1';
      l.line.style.background = glides ? 'var(--night)' : '';
      l.line.style.opacity = !glides ? '' : across ? Math.abs(1 - 2 * back).toFixed(2) : falls ? (1 - 0.8 * Math.sin(back * Math.PI)).toFixed(2) : '';
      l.mark.style.opacity = row.near.toFixed(2);
      l.mark.ariaHidden = row.near ? 'false' : 'true';
      l.dots.forEach((dot, k) => { const way = row.flying[k]; dot.style.opacity = way === undefined ? '0' : '1'; if (way !== undefined) dot.style.transform = `translate(${(l.off + (end - l.off) * way).toFixed(1)}px, ${(-Math.sin(way * Math.PI) * 9).toFixed(1)}px)`; });
      const out = row.burst * (2 - row.burst);
      l.bar.classList.toggle('full', row.burst > 0);
      l.sparks.forEach((spark, k) => { const a = (k / l.sparks.length) * Math.PI * 2, far = 8 + 46 * out; spark.style.opacity = row.burst > 0 && row.burst < 1 ? (1 - row.burst ** 3).toFixed(2) : '0'; spark.style.transform = `translate(${(end + Math.cos(a) * far).toFixed(1)}px, ${(Math.sin(a) * far).toFixed(1)}px)`; });
    });
  }

  /** Everybody who plays, large, and a press of their own button brings the next sign */
  private comets(): HTMLElement {
    const { game } = this, { t, seats, input: { device } } = game, finger = device.kind === 'finger', free = seats.all.indexOf(null), back = this.hint('back', device);
    const mates = seats.people.map((s) => { const { name } = game.who(s.place), e = make('button.mate', { type: 'button', ariaLabel: `${name}, ${t.signs[s.sign]}`, onclick: () => game.sign(s.place) }, make('span.comet'), make('span.name', {}, name, ...(game.lobby ? [] : [this.key(s.label)])), make('span.quiet', {}, t.signs[s.sign])); e.dataset['place'] = `${s.place}`; return e; });
    // Fingers have no button of their own: there they join here as well
    if (finger && !game.lobby && free >= 0) mates.push(make('button.mate', { type: 'button', ariaLabel: t.free, onclick: () => game.input.tap(free, 'touch') }, icon('join')));
    return make('div.comets', {}, make('h1', {}, t.comets), make('div.mates', {}, ...mates), make('p.hint', {}, make('span', {}, finger ? t.signTap : mates.length ? t.signKey : t.press), ...(back.length ? [make('span', {}, ...back, ...(back[0]!.textContent === t.back ? [] : [t.back]))] : [])), ...game.items.map((it, i) => this.row(it, i)));
  }
  private menu(): HTMLElement {
    const { game } = this, { t, above } = game, { device } = game.input;
    const title = above === 'ask' ? t.ask : above === 'lab' ? t.lab : game.running ? t.pause : t.menu, item = game.items[game.chosen];
    // The button back of a phone is called just that: no word twice
    const hint = (what: 'ok' | 'back' | 'turn', text: string): HTMLElement[] => { const sign = this.hint(what, device); return sign.length ? [make('span', {}, ...sign, ...(sign[0]!.textContent === text ? [] : [text]))] : []; };
    // What the chosen one does. Both take the same place, so that nothing beside them moves.
    const does = [...(game.items.some((it) => it.press) ? hint('ok', t.choose) : []), ...(game.items.some((it) => it.turn) ? hint('turn', t.change) : [])];
    does.forEach((e, i) => e.classList.toggle('off', i === (item?.turn ? 0 : 1)));
    return make('div', { className: `sheet menu ${above}` }, make('h2', {}, title), ...(above === 'lab' ? [make('canvas.sample', { ariaHidden: 'true' })] : []), make('div.choices', {}, ...game.items.map((it, i) => this.row(it, i))), make('p.hint', {}, ...(does.length ? [make('span.does', {}, ...does)] : []), ...hint('back', t.back)));
  }
}
