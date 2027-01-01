/**
 * A newer version comes by itself. This page looks now and then whether there is one, and loads itself anew at a quiet moment, which
 * src/game.ts chooses. What goes on afterwards is kept for a minute, see src/kept.ts.
 */

/** Milliseconds: how often it looks, how long that counts, and how long it waits for an answer */
const EVERY = 30_000, FRESH = 45_000, WAIT = 8000, TRIED = 'sidera tried';
const isBuild = (b: unknown): b is string => typeof b === 'string' && /^[\w.-]{1,80}$/.test(b);

export class Update {
  /** Which version this page is: deploy/release.mjs writes it into the page. null while it is being built, then nothing is looked for. */
  private readonly own: string | null = document.querySelector<HTMLMetaElement>('meta[name="build"]')?.content ?? null;
  private waiting: { build: string; seen: number } | null = null;
  private looks = false;

  constructor() { if (this.own) setInterval(() => { if (!document.hidden) void this.look(); }, EVERY); }

  /** There is a newer one, and a moment ago it could be fetched */
  get due(): boolean { return this.waiting !== null && performance.now() - this.waiting.seen < FRESH; }

  /** Without a line, or with an answer that makes no sense, there is none */
  async look(): Promise<void> {
    if (!this.own || this.looks) return;
    this.looks = true;
    try { this.waiting = await this.newer(); } catch { this.waiting = null; }
    this.looks = false;
  }
  private async newer(): Promise<{ build: string; seen: number } | null> {
    const get = async (path: string, cache: RequestCache): Promise<Response> => {
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT);
      try { const answer = await fetch(path, { cache, signal: stop.signal }); if (!answer.ok) throw new Error(path); return answer; } finally { clearTimeout(timer); }
    };
    const { build } = await (await get('./version.json', 'no-store')).json() as { build?: unknown };
    if (!isBuild(build) || build === this.own || build === sessionStorage.getItem(TRIED)) return null;
    // All of it is fetched before, so loading anew takes only a blink, and a server that is just going away is noticed
    const page = new DOMParser().parseFromString(await (await get('./', 'no-store')).text(), 'text/html');
    if (page.querySelector<HTMLMetaElement>('meta[name="build"]')?.content !== build) return null;
    const files = Array.from(page.querySelectorAll('script[src], link[rel="stylesheet"], link[rel="modulepreload"], link[rel="preload"]')).map((e) => e.getAttribute('src') ?? e.getAttribute('href')!);
    await Promise.all(files.map(async (f) => (await get(f, 'default')).arrayBuffer()));
    return { build, seen: performance.now() };
  }

  /** false: it would be the second time for the same version, or nothing can be kept in this browser */
  begin(): boolean {
    if (!this.due) return false;
    const { build } = this.waiting!;
    this.waiting = null;
    try { sessionStorage.setItem(TRIED, build); } catch { return false; }
    return true;
  }
}
