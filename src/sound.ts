/** What is heard: src/music/ says which tones, here they are connected with the page, its first press and the volume */
import { MUSICS, type Music, type Playing } from './music/musics.ts';
import type { Happening, Match } from './sim/index.ts';

/** Seconds: how often the music looks at the game, and how long it takes to go or to come */
const OFTEN = 0.05, FADE = 0.25;
/** Another music is chosen: how quickly it comes, and how slowly the other one goes, so that there is no gap. After GONE seconds nothing is left of it. */
const COMES = 0.15, GOES = 0.7, GONE = 4;

export class Sound {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private music: Music = 'before';
  private now: (Playing & { music: Music }) | null = null;
  /** Still fading */
  private going: (Playing & { until: number })[] = [];
  private volume = 0;
  private looked = -1;
  private resting = 0;

  constructor() {
    // Browsers only allow it after the first press
    for (const e of ['keydown', 'pointerdown'] as const) addEventListener(e, () => this.wake());
    addEventListener('gamepadconnected', () => this.wake());
    // No pictures come while the page is hidden, and nothing would end the long tones
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.rest(); return; } if (this.context) this.wake(); });
  }
  /** With a press. Right after the page was loaded anew some browsers allow it without one. */
  wake(): void {
    if (!this.volume || document.hidden) return;
    if (!this.context) {
      const Kind = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Kind) return;
      // Whoever presses wants to hear it at once
      this.context = new Kind({ latencyHint: 'interactive' });
      this.out = this.context.createGain(); this.out.gain.value = 0;
      this.out.connect(this.context.destination);
      void MUSICS[this.music].prepare().all.catch(() => undefined);
      this.begin();
    }
    clearTimeout(this.resting); this.resting = 0;
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
    this.fade((this.volume / 5) ** 1.5);
  }
  private begin(): void {
    this.now = { music: this.music, ...MUSICS[this.music].begin(this.context!, Math.floor(Math.random() * 2 ** 32)) };
    this.now.band.out.connect(this.out!);
  }
  /** Which one plays. The other one goes on until this one can be heard, and then both go over into each other, wherever the round is. */
  choose(music: Music): void {
    this.music = music;
    if (!this.context || this.now?.music === music) return;
    const { enough, all } = MUSICS[music].prepare();
    all.catch(() => undefined);
    void enough.then(() => {
      const { now, context } = this;
      // Somebody has gone on turning meanwhile
      if (this.music !== music || !now || now.music === music) return;
      const at = context!.currentTime;
      now.band.out.gain.setTargetAtTime(0, at, GOES);
      this.going.push({ ...now, until: at + GONE });
      this.begin();
      const { gain } = this.now!.band.out;
      gain.setValueAtTime(0, at); gain.setTargetAtTime(1, at, COMES);
    }).catch(() => undefined);
  }
  /** Somebody is about to choose: all of them are made, so that none has to be waited for */
  ready(): void { if (this.context) for (const { prepare } of Object.values(MUSICS)) void prepare().all.catch(() => undefined); }
  private fade(to: number): void { if (this.context && this.out) this.out.gain.setTargetAtTime(to, this.context.currentTime, FADE / 3); }
  /** Softly away, and then the processor has nothing to do with it any more */
  private rest(): void { this.fade(0); clearTimeout(this.resting); this.resting = window.setTimeout(() => void this.context?.suspend().catch(() => undefined), FADE * 2000); }

  /** 0 to 5 */
  loud(volume: number): void { this.volume = volume; if (!this.context) return; if (volume) this.wake(); else this.rest(); }

  /** Whether anything can be heard right now */
  get on(): boolean { return this.context?.state === 'running' && this.volume > 0; }
  /** Every picture. match: null in the menus. */
  frame(match: Match | null): void {
    const at = this.context?.currentTime ?? 0;
    if (!this.on || (at - this.looked < OFTEN && at >= this.looked)) return;
    this.looked = at;
    this.going = this.going.filter((g) => { if (at < g.until) return true; g.band.end(at); return false; });
    this.all((score) => score.tick(at + 0.01, match));
  }
  happened(events: readonly Happening[], match: Match | null): void { if (this.on) this.all((score) => score.happened(this.context!.currentTime + 0.005, events, match)); }
  /** In a menu: something was chosen, or the next one */
  menu(big: boolean): void { if (this.on) this.all((score) => score.key(this.context!.currentTime + 0.005, big)); }
  /** One that is fading still hears of everything */
  private all(tell: (score: Playing['score']) => void): void { for (const { score } of [this.now!, ...this.going]) tell(score); }
}
