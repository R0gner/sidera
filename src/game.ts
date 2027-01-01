/** What is on: the first page, a match, its end, and the menu above all of them. Presses come from src/input.ts, the pages are in src/ui/pages.ts. */
import type { Lobby } from 'couchgames-sdk';
import { FullScreen } from './fullscreen.ts';
import type { Texts } from './i18n/index.ts';
import { keep, takeKept, type Kept } from './kept.ts';
import { Input, type Down, type What } from './input.ts';
import { MUSIC_IDS } from './music/musics.ts';
import { FILLS, load, openLevels, save, type Options } from './options.ts';
import { colorsOf, Seats, type Sitting } from './seats.ts';
import { createMatch, GLORY, goalOf, GRADES, joinMatch, leaderOf, leaveMatch, LENGTHS, LEVELS, MAPS, MODES, NOBODY, RATE, resumeMatch, standingOf, stepMatch, WORLD, type Grade, type Happening, type Length, type Match } from './sim/index.ts';
import { another, type Said } from './said.ts';
import type { Sound } from './sound.ts';
import { anyTail, nextSign, nextTail, signHabits, tailHabits, whoIs } from './tails.ts';
import { layoutOf, placesAt, shapeIn, type Layout } from './ui/layout.ts';
import { allLetters } from './ui/dom.ts';
import { toward, type Spot, type Way } from './ui/ways.ts';
import type { Update } from './update.ts';
import { draw, type Looks, type Margin, type Shown } from './view/draw.ts';
import { TAIL_NAMES } from './view/figure.ts';
import { COLORS, DESIGNS, FACE_IDS } from './view/look.ts';
import { Scene } from './view/scene.ts';
import { SPHERE_LOOKS } from './view/spheres.ts';

/** Seconds: held for so long it begins, tapped is less than that. Clicks count this long after a page has come. */
const HELD = 0.6, TAPPED = 0.45, OPEN = 0.5;
/** After a pause everything stands still for a moment, and once no person is left in the sky they see that for so long */
const AGAIN = 0.8, LEFT = 1.6;
/** The first page is quiet if nobody has pressed anything for so long, and that there is a new version is said for so long */
const QUIET = 1.5, NEWS = 5;

export type Page = 'home' | 'match' | 'done';
export type Above = 'menu' | 'lab' | 'comets' | 'levels' | 'ask' | null;
/** One thing of a page that can be chosen. turn: another value, with left and right. */
export interface Item { id: string; text: string; value?: string; /** What the value means, in one short line */ note?: string; /** Two things that are both always to be seen, left and right, and which one it is */ halves?: { texts: readonly string[]; at: 0 | 1 }; press?: () => void; turn?: (by: 1 | -1) => void; /** A way to another page, on a page where presses belong to whoever plays: right leads there as well */ into?: true }

export class Game {
  page: Page = 'home';
  above: Above = null;
  match: Match | null = null;
  chosen = 0;
  /** What could be chosen when the page was shown last */
  private rows: readonly string[] = [];
  /** 0 to 1, how far the button that begins is held, and by whom */
  held = 0;
  holder: number | null = null;
  refused = 0;
  layout: Layout;
  readonly options: Options = load();
  readonly seats = new Seats();
  readonly input: Input;
  readonly scene = new Scene();
  readonly t: Texts;
  readonly lobby: Lobby | null;
  /** Is called whenever something of the pages is another */
  changed: () => void = () => undefined;
  /** What the design lab or the comets were opened from */
  private from: Above = null;
  private readonly screen = new FullScreen(() => this.show());
  private readonly sound: Sound;
  private readonly canvas: HTMLCanvasElement;
  private holding: { raw: string; source: string; since: number; /** In milliseconds of the page */ at: number } | null = null;
  private pending: number[] = [];
  private behind = 0;
  /** Seconds in which nothing goes on, after a pause and in tests */
  still = 0;
  private opened = 0;
  private alone = 0;
  private now = 0;
  private pressed = 0;
  /** When anybody has pressed anything */
  private touched = 0;
  private result = '';
  /** Which of the words for whoever has won */
  said: Said = { round: -1, match: -1 };
  private looks: Looks[] = [];
  /** Where the things lie that can be chosen, in their order, says src/ui/pages.ts as well */
  spots: Spot[] = [];
  /** Where the comets of the places are on the first page, says src/ui/pages.ts */
  shown: Shown[] = [];
  private readonly tails = tailHabits();
  private readonly signs = signHabits();
  /** Those of computer players */
  private chance = COLORS.map(anyTail);

  /** In tests it is asked to look at once */
  readonly update: Update;
  /** This page is on its way out */
  private leaving = false;
  /** It was loaded for a new version, and it is said for a moment */
  private renewed = false;
  news = false;

  constructor(canvas: HTMLCanvasElement, t: Texts, sound: Sound, lobby: Lobby | null, update: Update) {
    this.update = update; this.canvas = canvas; this.t = t; this.sound = sound; this.lobby = lobby;
    this.input = new Input(lobby);
    this.layout = layoutOf(innerWidth, innerHeight, true);
    const kept = takeKept();
    if (kept) Object.assign(this.options, kept.options);
    sound.loud(this.options.volume); sound.choose(this.options.music);
    if (kept) this.seats.again(kept.seats, !!lobby);
    if (lobby) {
      this.seats.group(lobby.group.people);
      this.seats.people.forEach((s) => { if (!kept?.seats.some((k) => k.source === s.source)) this.dress(s); });
      lobby.on('group', () => this.group(lobby));
    }
    if (kept) { this.chance = kept.chance; this.said = kept.said; }
    this.named();
    if (kept) this.goesOn(kept);
    addEventListener('gamepaddisconnected', (e) => { if (this.page === 'match' && this.seats.people.some((s) => s.source.startsWith(`pad:${e.gamepad.index}:`))) this.pause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.page === 'match') this.pause(); });
  }

  /** Name, colour and tail of a place */
  who(place: number): Looks { return this.looks[place]!; }
  private named(): void {
    const people = this.seats.all.map((s) => this.lobby?.group.people.find((p) => p.id === s?.person) ?? null), colors = colorsOf(people.map((p) => p?.color ?? null));
    this.looks = people.map((p, i) => ({ color: colors[i]!, name: p?.name ?? this.t.stars[i]!, tail: this.seats.all[i]?.tail ?? this.chance[i]!, sign: this.seats.all[i]?.sign ?? 'none' }));
  }
  private dress(s: Sitting): void { s.tail = this.tails.of(whoIs(s)); s.sign = this.signs.of(whoIs(s)); }
  /** A tap of their own button: the next tail. After the last one the place is free again, in a lobby nobody leaves here. */
  private another(s: Sitting): void {
    const next = nextTail(s.tail);
    // Whoever comes again begins with the first one
    s.tail = next ?? TAIL_NAMES[0]!;
    this.tails.keep(whoIs(s), s.tail);
    this.sound.menu(false);
    if (!next && !this.lobby) { this.leave(s.place); return; }
    this.named(); this.show();
  }
  /** On the page with the comets: the next sign in the head */
  sign(place: number): void {
    const s = this.seats.all[place];
    if (!s || this.above !== 'comets') return;
    s.sign = nextSign(s.sign); this.signs.keep(whoIs(s), s.sign);
    this.sound.menu(false); this.named(); this.show();
  }
  leave(place: number): void { this.seats.leave(place); this.holding = null; this.named(); this.show(); }
  /** Everybody who would play, people and computer players */
  get lineup(): { place: number; bot: Grade | null }[] { return this.seats.filled(this.options.together ? 0 : this.options.fill, this.options.grade); }
  get ready(): boolean { return this.seats.people.length > 0 && (this.options.together || this.lineup.length > 1); }
  get running(): boolean { return this.page === 'match'; }
  /** Seconds since the page is there, for what moves on the pages */
  get clock(): number { return this.now; }
  /** Seconds since somebody who plays has pressed something */
  get idle(): number { return this.now - this.pressed; }

  /** The sky of a round stays as it is, the next one has the shape the window has then */
  private show(): void {
    if (this.match) this.match.shape = shapeIn(innerWidth, innerHeight);
    this.layout = layoutOf(innerWidth, innerHeight, this.page === 'home', this.match?.world.sky);
    // Rows come and go, as the difficulty with the last computer player: the choice stays with its own, or goes to the next one above that is still there
    const rows = this.items.map((it) => it.id), own = this.rows.slice(0, this.chosen + 1).reverse().find((id) => rows.includes(id));
    this.chosen = own === undefined ? Math.max(0, Math.min(this.chosen, rows.length - 1)) : rows.indexOf(own);
    this.rows = rows;
    this.changed();
  }
  /** What stands at the edge of the sky, behind everything that moves */
  private get margin(): Margin {
    const { layout, match } = this, { width, height, corner } = layout, at = placesAt(layout);
    const taps = match?.phase === 'ready' ? this.seats.people.filter((s) => s.source.startsWith('tap:')) : [];
    return { size: Math.max(20, Math.min(height * 0.03, width * 0.022)), menu: this.above ? null : { x: width - corner / 2, y: corner / 2 }, taps: taps.map(({ place }) => ({ ...at[place]!, place })) };
  }
  private open(page: Page, above: Above = null): void {
    this.page = page; this.above = above; this.chosen = above === 'levels' ? openLevels(this.options.done).indexOf(this.options.level) : 0; this.rows = []; this.holding = null; this.held = 0; this.opened = this.now; this.pending = []; this.input.rest();
    // The next SDK tells the lobby whether something would be lost by leaving
    (this.lobby as { playing?(on: boolean): void } | null)?.playing?.(page === 'match');
    this.show();
  }
  resized(): void { this.show(); }

  // What can be chosen

  private set(change: Partial<Options>): void { Object.assign(this.options, change); save(this.options); this.sound.loud(this.options.volume); this.sound.choose(this.options.music); }
  get items(): Item[] {
    const { t, options: o } = this, round = <T>(list: readonly T[], at: T, by: number): T => list[(list.indexOf(at) + by + list.length) % list.length]!;
    if (this.above === 'ask') return [{ id: 'on', text: t.goOn, press: () => this.goOn() }, { id: 'stop', text: t.yes, press: () => this.home() }];
    // Everything that can look or sound another way for a while, a row for each
    if (this.above === 'lab') return [
      { id: 'design', text: t.rows.design, value: t.designs[o.design], turn: (by) => this.set({ design: round(DESIGNS, o.design, by) }) },
      { id: 'spheres', text: t.rows.spheres, value: t.spheres[o.spheres], turn: (by) => this.set({ spheres: round(SPHERE_LOOKS, o.spheres, by) }) },
      { id: 'face', text: t.rows.face, value: t.faces[o.face], turn: (by) => this.set({ face: round(FACE_IDS, o.face, by) }) },
      { id: 'music', text: t.rows.music, value: t.musics[o.music], turn: (by) => this.set({ music: round(MUSIC_IDS, o.music, by) }) },
      { id: 'back', text: t.back, press: () => this.backTo('lab') },
    ];
    // All that can be chosen, and then the way back
    if (this.above === 'levels') return [...openLevels(o.done).map((id): Item => ({ id, text: t.atLevel(LEVELS.findIndex((l) => l.id === id) + 1, t.levels[id]!), press: () => { this.set({ level: id }); this.backTo('levels'); } })), { id: 'back', text: t.back, press: () => this.backTo('levels') }];
    if (this.above === 'comets') return [{ id: 'back', text: t.back, press: () => this.backTo('comets') }];
    if (this.above === 'menu') {
      const full = this.screen.can && !this.lobby && this.input.device.kind !== 'pad';
      return [
        { id: 'on', text: this.running ? t.goOn : t.close, press: () => this.goOn() },
        { id: 'volume', text: t.rows.volume, value: `${o.volume}`, turn: (by) => this.set({ volume: Math.min(5, Math.max(0, o.volume + by)) }) },
        { id: 'lab', text: t.lab, press: () => this.intoLab() },
        ...(full ? [{ id: 'full', text: this.screen.on ? t.window : t.full, press: () => this.screen.toggle() }] : []),
        ...(this.running ? [{ id: 'stop', text: t.stop, press: () => this.open('match', 'ask') }] : []),
        ...(this.lobby ? [{ id: 'games', text: t.games, press: () => this.lobby!.leave() }] : []),
      ];
    }
    // First it is celebrated, and nobody presses that away by accident
    if (this.page === 'done' && this.match!.past < GLORY.table) return [];
    if (this.page === 'done') return [{ id: 'again', text: t.again, press: () => { if (!this.renew(true)) this.start(); } }, { id: 'change', text: t.other, press: () => { if (!this.renew()) this.home(); } }];
    if (this.page === 'match') return [];
    const maps: (string | null)[] = [null, ...MAPS.map((m) => m.id)];
    const sides: Item = { id: 'sides', text: t.sides.join(', '), halves: { texts: t.sides, at: o.together ? 1 : 0 }, turn: (by) => { this.set({ together: by === 1 }); this.named(); } };
    const ways: Item[] = [{ id: 'comets', text: t.comets, press: () => { this.from = this.above; this.open(this.page, 'comets'); }, into: true }, { id: 'lab', text: t.lab, press: () => this.intoLab(), into: true }];
    if (o.together) return [sides, { id: 'level', text: t.rows.level, value: t.atLevel(LEVELS.findIndex((l) => l.id === o.level) + 1, t.levels[o.level]!), note: t.about.voyage, turn: (by) => this.set({ level: round(openLevels(o.done), o.level, by) }) }, { id: 'levels', text: t.worlds[Math.floor(LEVELS.findIndex((l) => l.id === o.level) / WORLD)]!, press: () => { this.from = null; this.open(this.page, 'levels'); }, into: true }, ...ways];
    return [
      sides,
      // How one plays comes first. The difficulty is the last row, and only there while a computer player is, so nothing moves when it comes or goes.
      { id: 'mode', text: t.rows.mode, value: t.modes[o.mode], note: t.about[o.mode], turn: (by) => this.set({ mode: round(MODES, o.mode, by) }) },
      { id: 'length', text: t.rows.length, value: t.to(t.lengths[o.length], goalOf(Math.max(2, this.lineup.length), o.length)), turn: (by) => this.set({ length: round(Object.keys(LENGTHS) as Length[], o.length, by) }) },
      { id: 'map', text: t.rows.map, value: o.map ? t.maps[o.map]! : t.mixed, turn: (by) => this.set({ map: round(maps, o.map, by) }) },
      { id: 'fill', text: t.rows.fill, value: o.fill ? t.upTo(o.fill) : t.none, turn: (by) => this.set({ fill: round(FILLS, o.fill, by) }) },
      ...(this.lineup.some((p) => p.bot) ? [{ id: 'grade', text: t.rows.grade, value: t.grades[o.grade], turn: (by: 1 | -1) => this.set({ grade: round(Object.keys(GRADES) as Grade[], o.grade, by) }) }] : []),
      ...ways,
    ];
  }

  // From page to page

  start(): void {
    if (!this.ready) return;
    const { length, map, mode, together, level } = this.options;
    this.match = createMatch(this.lineup, { length, ...(together ? { map: level, mode: 'voyage' } : { map, mode }) }, Math.floor(Math.random() * 2 ** 32), shapeIn(innerWidth, innerHeight));
    this.result = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    this.behind = this.still = this.alone = 0;
    this.sound.menu(true);
    this.open('match');
  }
  /** Loads the page anew if there is a newer version. Whoever plays goes on where they were: with the next round, or with another match. */
  private renew(again = false): boolean {
    const { match, seats, options, chance, result, said } = this, between = match?.phase === 'over' && match.settings.mode !== 'voyage' ? { standing: standingOf(match), result } : null;
    if (this.leaving || !this.update.begin() || !keep({ seats: seats.people, options, chance, match: between, again, full: this.screen.on, said })) return false;
    this.leaving = true;
    location.reload();
    return true;
  }
  /** After that */
  private goesOn({ match, again, full }: Kept): void {
    this.news = this.renewed = true;
    setTimeout(() => { this.news = false; this.changed(); }, NEWS * 1000);
    if (full) this.screen.back();
    this.sound.wake();
    if (again) { this.start(); return; }
    if (!match) return;
    // In a lobby somebody may have come or gone meanwhile
    const { standing } = match, people = this.seats.people;
    standing.players = standing.players.filter((p) => p.bot || people.some((s) => s.place === p.place));
    const came = people.filter((s) => !standing.players.some((p) => p.place === s.place && !p.bot)), fewest = Math.min(...standing.players.map((p) => p.points));
    standing.players = [...standing.players.filter((p) => !came.some((s) => s.place === p.place)), ...came.map((s) => ({ place: s.place, bot: null, points: fewest, share: 0 }))];
    if (!people.length || standing.players.length < 2) return;
    this.match = resumeMatch(standing, Math.floor(Math.random() * 2 ** 32), shapeIn(innerWidth, innerHeight));
    this.result = match.result;
    this.open('match');
  }
  home(): void { this.match = null; this.chance = COLORS.map(anyTail); this.named(); this.open('home'); }
  pause(): void { if (this.above) return; this.open(this.page, 'menu'); }
  private intoLab(): void { this.from = this.above; this.sound.ready(); allLetters(); this.open(this.page, 'lab'); }
  /** Back to where one has come from */
  private backTo(id: 'lab' | 'comets' | 'levels'): void { this.open(this.page, this.from); this.chosen = this.items.findIndex((it) => it.id === id); this.show(); }
  goOn(): void { this.still = AGAIN; this.open(this.page); }

  /** Somebody has come or left in the lobby */
  private group(lobby: Lobby): void {
    const { came, left } = this.seats.group(lobby.group.people), { match } = this;
    came.forEach((place) => this.dress(this.seats.all[place]!));
    this.named();
    if (match && this.page === 'match') {
      const events = left.flatMap((place) => leaveMatch(match, place));
      for (const place of came) {
        // A computer player makes room
        if (match.players.some((p) => p.place === place)) events.push(...leaveMatch(match, place));
        joinMatch(match, { place, bot: null });
      }
      this.happened(events);
      if (match.players.length < (match.settings.mode === 'voyage' ? 1 : 2) || !this.seats.people.length) { this.home(); return; }
    }
    this.show();
  }

  // Presses

  /** A finger or a click, somewhere. Whoever taps belongs to the nearest place at which somebody taps. */
  tapped(x: number, y: number, place: number | null, kind: string): void {
    if (this.above) return;
    if (this.page === 'match') {
      const taps = this.seats.people.filter((s) => s.source.startsWith('tap:')), at = placesAt(this.layout), far = (i: number): number => Math.hypot(at[i]!.x - x, at[i]!.y - y);
      const own = taps.map((s) => s.place).sort((a, b) => far(a) - far(b))[0];
      if (own !== undefined || this.lobby) this.input.tap(own ?? 0, kind);
      return;
    }
    if (place !== null && this.page === 'home') {
      const there = this.seats.all[place];
      if (this.lobby) { if (there && there.person === this.input.atKeys()) this.input.tap(place, kind); return; }
      // Somebody with a key or a controller gets another tail like that as well
      if (there && !there.source.startsWith('tap:')) { this.another(there); return; }
      this.input.tap(place, kind);
    }
  }
  /** A click or a tap on something of a page */
  click(id: string, by?: 1 | -1): void {
    if (this.now - this.opened < OPEN && !by) return;
    if (id === 'start') { if (!this.lobby) this.screen.begin(); this.pressed = this.now; this.start(); return; }
    const i = this.items.findIndex((it) => it.id === id);
    if (i < 0) return;
    this.chosen = i;
    this.does(by ? (by === 1 ? 'right' : 'left') : 'ok');
  }
  private choose(way: Way): void {
    const to = toward(this.spots, this.chosen, way);
    if (to === this.chosen) return;
    this.chosen = to; this.sound.menu(false);
  }
  private does(what: What): void {
    const { items } = this, item = items[this.chosen];
    switch (what) {
      case 'up': case 'down': if (items.length) this.choose(what); break;
      case 'left': case 'right': if (what === 'right' && item?.into) { this.does('ok'); return; } if (!item?.turn) { this.choose(what); break; } item.turn(what === 'left' ? -1 : 1); this.sound.menu(false); break;
      case 'ok': if (item?.press) { this.sound.menu(true); item.press(); } break;
      case 'back': case 'menu': if (this.above === 'lab' || this.above === 'comets' || this.above === 'levels') { this.backTo(this.above); return; } if (this.above) this.goOn(); else this.pause(); return;
    }
    this.show();
  }

  private down(d: Down): void {
    this.touched = this.now;
    if (this.renewed) this.seats.sorted(this.input.names());
    const own = this.seats.of(d.source);
    if (own) this.pressed = this.now;
    if (this.page === 'match') { if (own) this.pending.push(own.place); return; }
    if (this.above === 'comets' && own) { own.label = d.label; if (!(this.lobby && d.back)) this.sign(own.place); return; }
    if (d.leaves && !this.lobby && this.page === 'home') { const last = this.lastOf(d.source); if (last) this.leave(last.place); return; }
    if (own) { own.label = d.label; if (!(this.lobby && d.back)) this.holding = { raw: d.raw, source: d.source, since: this.now, at: d.at }; return; }
    if (this.page !== 'home' || this.lobby) return;
    const place = d.source.startsWith('tap:') ? Number(d.source.slice(4)) : undefined;
    if (this.seats.join(d.source, d.label, place)) { this.dress(this.seats.of(d.source)!); this.named(); this.sound.happened([{ type: 'take', star: this.seats.of(d.source)!.place, sphere: 0, x: 0, y: 0, from: NOBODY }], null); this.show(); }
  }
  private up({ raw, at }: { raw: string; at: number }): void {
    const { holding } = this;
    if (!holding || (raw !== holding.raw && raw !== 'all')) return;
    // Let go and pressed again between two pictures: that was the end of the press before
    if (raw !== 'all' && at < holding.at) return;
    this.holding = null;
    const own = this.seats.of(holding.source), long = (at - holding.at) / 1000;
    // A picture can take longer than somebody holds, then pressing and letting go come at once
    if (raw !== 'all' && long >= HELD) { this.begins(); return; }
    // Held for a while and let go nevertheless: nothing
    if (own && raw !== 'all' && this.page === 'home' && long < TAPPED) this.another(own);
  }
  /** Whoever plays with this controller, and of more than one the last who has come */
  private lastOf(source: string): Sitting | undefined { const pad = source.slice(0, source.lastIndexOf(':') + 1); return this.seats.people.filter((s) => s.source.startsWith(pad)).sort((a, b) => b.since - a.since)[0]; }

  /** passed: seconds since the last picture. What is held counts all of them, also where pictures are slow. Of the game not everything comes at once. */
  frame(passed: number): void {
    if (this.leaving) return;
    const seconds = Math.min(0.05, passed);
    this.now += passed;
    const { downs, ups, whats: said, refused } = this.input.ask(this.now * 1000), before = this.input.device;
    // Where nobody knows which button is Start, the one that may be it belongs to whoever plays with it or wants to join
    const whats = downs.some((d) => d.unsure && (this.page === 'home' || this.seats.of(d.source))) && !this.above ? said.filter((w) => w !== 'menu') : said;
    if (this.lobby?.paused) { this.paint(seconds, 0); return; }
    if (refused && this.page === 'home' && !this.above) { this.refused = this.now; this.show(); setTimeout(() => this.show(), 2100); }
    const { above, page } = this;
    if (whats.length || ups.length) this.touched = this.now;
    for (const what of whats) {
      if (this.above !== above || this.page !== page) break;
      // With the comets every button belongs to whoever plays with it, and only going back is left
      if (above === 'comets' && ((what !== 'back' && what !== 'menu') || (what === 'back' && !this.lobby && downs.some((d) => this.seats.of(d.source))))) continue;
      // On these pages whoever plays has nothing but their button: it joins, and held it begins. In a lobby going back opens the menu.
      // Somebody who does not play with this button may press what is chosen: otherwise they would join instead
      const opens = what === 'ok' && !above && page === 'home' && !!this.items[this.chosen]?.into && !downs.some((d) => this.seats.of(d.source));
      const only = !above && !opens && (what === 'ok' || (what === 'back' && (!this.lobby || page === 'match')));
      if (!only && !(page === 'match' && !above && what !== 'menu')) this.does(what);
    }
    if (this.page === page && this.above === above && (!above || above === 'comets')) for (const d of downs) this.down(d);
    for (const up of ups) this.up(up);
    this.hold();
    if (this.page === 'home' && !this.above && !this.holding && this.now - this.touched > QUIET && this.update.due && this.renew()) return;
    if (this.input.device !== before) this.show();
    this.paint(seconds, this.page !== 'home' && !this.above ? seconds : 0);
  }
  /** Steps since the round was over or the match was won, with the part until the next one */
  get past(): number { return (this.match?.past ?? 0) + Math.min(1, this.behind); }
  private hold(): void {
    const { holding } = this, held = holding ? Math.min(1, (this.now - holding.since - 0.1) / (HELD - 0.1)) : 0;
    this.held = Math.max(0, held);
    this.holder = holding ? this.seats.of(holding.source)?.place ?? null : null;
    if (held === 1) this.begins();
  }
  private begins(): void {
    this.holding = null;
    if (this.page === 'home') { this.start(); return; }
    this.sound.menu(true);
    this.items[this.chosen]?.press?.();
  }
  /** Whether what had to be pressed longer than two seconds ago is still shown */
  get wrongKey(): boolean { return this.refused > 0 && this.now - this.refused < 2; }

  private paint(seconds: number, played: number): void {
    const { match } = this;
    if (match) this.play(match, played);
    // In the design lab one hears the music as it would be in the round that waits behind it
    this.sound.frame(this.page === 'match' && (!this.above || (this.above === 'lab' && match?.phase === 'fly')) ? match : null);
    draw(this.canvas, match && this.scene.picture(match, Math.min(1, this.behind), seconds), this.layout.sky, (place) => this.who(place), match && this.margin, match?.phase === 'done' ? { width: innerWidth, height: innerHeight, seconds: this.past / RATE, winner: match.winner, others: match.players.map((p) => p.place).filter((p) => p !== match.winner), together: match.settings.mode === 'voyage' } : null, this.page === 'home' && (!this.above || this.above === 'comets') ? this.shown : [], this.now, this.options);
  }
  private play(match: Match, seconds: number): void {
    this.still -= seconds;
    if (!seconds || this.still > 0) return;
    this.behind += seconds * RATE;
    while (this.behind >= 1 && this.match === match) {
      this.behind--;
      this.step(match);
    }
    // No person is left: the others play it out, and nobody has to wait for it
    const isIn = match.players.some((p) => !p.bot && match.world.stars.some((s) => s.id === p.place && s.out === NOBODY));
    this.alone = match.phase === 'fly' && !isIn ? this.alone + seconds : 0;
    if (this.alone > LEFT) for (let i = 0; i < 300 * RATE && match.phase === 'fly'; i++) this.step(match, true);
  }
  /** After this round there is another one. In a voyage it is the next level, which is chosen already. */
  private goes({ settings, world, round, players, goal }: Match): boolean { return settings.mode === 'voyage' ? (world.reached ?? NOBODY) !== NOBODY && round < LEVELS.length : leaderOf({ players, goal }) === NOBODY; }
  private step(match: Match, unseen = false): void {
    // The points have arrived, and the next round would begin: that one comes in the new version
    if (match.phase === 'over' && match.left <= 1 && this.goes(match) && this.update.due && this.renew(match.settings.mode === 'voyage')) return;
    if (this.leaving) return;
    this.scene.before(match);
    const events = stepMatch(match, this.pending);
    this.pending = [];
    this.happened(unseen ? events.filter((e) => ['over', 'ready', 'go', 'done', 'table', 'reach'].includes(e.type)) : events);
  }
  /** For tests: so many steps at once */
  skip(steps: number): void { for (let i = 0; i < steps && this.match; i++) this.step(this.match, true); }

  private happened(events: readonly Happening[]): void {
    const { match } = this;
    if (!match || !events.length) return;
    this.scene.happened(events, match);
    this.sound.happened(events, match);
    if (events.some((e) => e.type === 'reach')) this.reached(match);
    if (events.some((e) => e.type === 'over')) this.said.round = another(this.t.wins.length, this.said.round);
    if (events.some((e) => e.type === 'done')) this.said.match = another(this.t.won.length, this.said.match);
    if (events.some((e) => e.type === 'over' || e.type === 'done')) void this.update.look();
    if (events.some((e) => e.type === 'done')) { this.finished(match); this.open('done'); return; }
    if (events.some((e) => ['out', 'over', 'ready', 'go', 'table'].includes(e.type))) this.show();
  }
  /** A level is done: that is kept, and the next one is chosen. After the last one it begins with the first again. */
  private reached({ round }: Match): void { const { id } = LEVELS[round - 1]!, done = LEVELS.map((l) => l.id).filter((l) => l === id || this.options.done.includes(l)); this.set({ done, level: (LEVELS[round] ?? LEVELS[0]!).id }); }
  /** The lobby hears of the people, 0 to 100 for every round. Nobody of them has won if a computer player has. */
  private finished(match: Match): void {
    if (!this.lobby) return;
    const people = match.players.filter((p) => this.seats.all[p.place]?.person && !p.bot), winner = people.find((p) => p.place === match.winner);
    const ids = people.map((p) => this.seats.all[p.place]!.person!);
    // Together everybody has done it, also whoever was out
    if (match.settings.mode === 'voyage') { this.lobby.result({ match: this.result, together: true, rounds: match.round, points: Object.fromEntries(ids.map((i) => [i, 100 * match.round])), winners: ids }); return; }
    const most = winner ? Math.round(winner.share) : Infinity, id = (place: number): string => this.seats.all[place]!.person!;
    this.lobby.result({ match: this.result, together: false, rounds: match.round, points: Object.fromEntries(people.map((p) => [id(p.place), Math.min(most, Math.round(p.share))])), winners: winner ? [id(winner.place)] : [] });
  }
}
