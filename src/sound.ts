/** What is heard: src/music/ says which tones, here they are connected with the page, its first press and the volume */
import { CHARACTERS, Player } from './music/play.ts';
import { Score } from './music/score.ts';
import type { Happening, Match } from './sim/index.ts';

/** Seconds: how often the music looks at the game, and how long it takes to go or to come */
const OFTEN = 0.05, FADE = 0.25;

export class Sound {
  private context: AudioContext | null = null;
  private band: Player | null = null;
  private score: Score | null = null;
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
      // Nothing here needs to be there at once, and the processor can rest longer
      this.context = new Kind({ latencyHint: 'balanced' });
      // Until one of them is chosen: ?music=choir or lantern
      const character = CHARACTERS.find((c) => c.id === new URLSearchParams(location.search).get('music')) ?? CHARACTERS[0]!;
      this.band = new Player(this.context, character);
      void this.band.prepare().catch(() => undefined);
      this.band.out.gain.value = 0;
      this.band.out.connect(this.context.destination);
      this.score = new Score(character.style, this.band, Math.floor(Math.random() * 2 ** 32));
    }
    clearTimeout(this.resting); this.resting = 0;
    if (this.context.state !== 'running') void this.context.resume().catch(() => undefined);
    this.fade((this.volume / 5) ** 1.5);
  }
  private fade(to: number): void { if (this.context && this.band) this.band.out.gain.setTargetAtTime(to, this.context.currentTime, FADE / 3); }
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
    this.score!.tick(at + 0.01, match);
  }
  happened(events: readonly Happening[], match: Match | null): void { if (this.on) this.score!.happened(this.context!.currentTime + 0.005, events, match); }
  /** In a menu: something was chosen, or the next one */
  menu(big: boolean): void { if (this.on) this.score!.key(this.context!.currentTime + 0.005, big); }
}
