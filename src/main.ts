import { connect } from 'couchgames-sdk';
import { Game } from './game.ts';
import { textsOf } from './i18n/index.ts';
import { sayPlaying } from './playing.ts';
import { Sound } from './sound.ts';
import { Update } from './update.ts';
import { Pages } from './ui/pages.ts';
import { FONT, HEAD, INK } from './view/look.ts';

async function begin(): Promise<void> {
  // The letters come before the first page, but nobody waits long for them on a slow line
  const letters = Promise.race([Promise.all([document.fonts.load(`700 16px ${FONT}`), document.fonts.load(`16px ${HEAD}`)]).catch(() => undefined), new Promise((done) => { setTimeout(done, 1500); })]);
  const lobby = await connect(), { lang, t } = textsOf(lobby?.start.shared ?? navigator.language);
  document.documentElement.lang = lang;
  for (const [name, color] of Object.entries(INK)) document.documentElement.style.setProperty(`--${name}`, color);

  await letters;
  const game = new Game(document.querySelector('canvas')!, t, new Sound(), lobby, new Update()), pages = new Pages(game, document.getElementById('places')!, document.getElementById('page')!);
  addEventListener('resize', () => game.resized());
  pages.show();
  // Letters that only some names need: nothing is fetched later, a match goes on without a line
  void document.fonts.load(`700 16px ${FONT}`, '\u0100').catch(() => undefined);

  let last = performance.now();
  const frame = (now: number): void => {
    const seconds = Math.max(0, now - last) / 1000;
    last = now;
    game.frame(seconds);
    pages.frame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // For the browser tests, not in what is published. There somebody listens who wants to know whether anybody plays.
  if (import.meta.env.MODE === 'production') sayPlaying(game); else Object.assign(window, { sidera: game });
  lobby?.ready();
}

void begin();
