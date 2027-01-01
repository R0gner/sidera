/** The whole screen: on a phone the bar of the browser takes a fifth of the height. In a lobby this is up to the lobby. */

/** Phones, not tablets or computers with a touch screen */
const isPhone = (): boolean => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;

export class FullScreen {
  /** Left on purpose: from then on only the menu brings it back */
  private left = false;

  constructor(changed: () => void) {
    document.addEventListener('fullscreenchange', () => {
      changed();
      // Another app or a dark screen ends it as well, and nobody wanted that
      if (!this.on) setTimeout(() => { if (!document.hidden && !this.on) this.left = true; }, 500);
    });
  }
  get on(): boolean { return !!document.fullscreenElement; }
  /** From the home screen there is no bar, and iPhones cannot do it in the browser */
  get can(): boolean { return document.fullscreenEnabled && (this.on || !matchMedia('(display-mode: fullscreen)').matches); }

  toggle(): void {
    if (this.on) { void document.exitFullscreen().catch(() => undefined); return; }
    this.left = false;
    void this.fill();
  }
  /** With the tap that begins a match on a phone */
  begin(): void { if (isPhone() && !this.left && !this.on && this.can) void this.fill(); }

  /** It ended because the page was loaded anew. A browser only gives it back with a press: a key, a click or a finger, not with a controller. */
  back(): void {
    const again = (e: Event): void => {
      if (e instanceof KeyboardEvent && (e.code === 'Escape' || e.code === 'F11')) { stop(); return; }
      stop();
      if (!this.on) void this.fill();
    }, stop = (): void => { for (const on of ['keydown', 'pointerup'] as const) removeEventListener(on, again); };
    for (const on of ['keydown', 'pointerup'] as const) addEventListener(on, again);
  }

  private async fill(): Promise<void> {
    try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { return; }
    // Computers and tablets may refuse to turn
    const turning = screen.orientation as ScreenOrientation & { lock?(to: string): Promise<void> };
    if (isPhone()) await turning.lock?.('landscape').catch(() => undefined);
  }
}
