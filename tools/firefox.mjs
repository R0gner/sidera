/**
 * The finished game in the real Firefox, without a window and drawn by the processor: node tools/firefox.mjs [picture.png]
 * Needs Firefox and geckodriver. Says what is wrong with letters, the music, controllers Firefox does not know, and how long a picture takes.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { build, preview } from 'vite';

await build({ mode: 'test', logLevel: 'error', build: { outDir: 'dist-test/firefox', emptyOutDir: true } });
const site = await preview({ logLevel: 'error', build: { outDir: 'dist-test/firefox' }, preview: { port: 0, host: '127.0.0.1' } }), PORT = 24000 + Math.floor(Math.random() * 9000);
const driver = spawn('geckodriver', ['--port', String(PORT)], { stdio: 'ignore', env: { ...process.env, MOZ_WEBRENDER: '1', LIBGL_ALWAYS_SOFTWARE: '1' } });
const ask = async (method, path, body) => { const r = await (await fetch(`http://127.0.0.1:${PORT}${path}`, { method, headers: { 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) })).json(); if (r.value?.error) throw new Error(`${r.value.error}: ${r.value.message}`); return r.value; };
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
let session, failed = 0;
const say = (fine, text) => { console.log(fine ? 'fine ' : 'WRONG', text); if (!fine) failed++; };
try {
  for (let i = 0; i < 50; i++) { try { if ((await ask('GET', '/status')).ready) break; } catch { /* not yet */ } await wait(200); }
  const prefs = { 'gfx.webrender.software': true, 'layers.acceleration.disabled': true, 'media.cubeb.backend': 'null', 'dom.gamepad.enabled': true };
  const opened = await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless', '--width=1920', '--height=1080'], prefs } } } });
  session = `/session/${opened.sessionId}`;
  const run = (script, ...args) => ask('POST', `${session}/execute/async`, { script: `const done = arguments[arguments.length - 1]; (async (...args) => { ${script} })(...arguments).then(done, (e) => done('ERROR ' + e.stack));`, args });
  await ask('POST', `${session}/url`, { url: site.resolvedUrls.local[0] });
  await run(`window.wrong = []; addEventListener('error', (e) => wrong.push(e.message)); addEventListener('unhandledrejection', (e) => wrong.push(String(e.reason))); const old = console.error; console.error = (...a) => { wrong.push(a.join(' ')); old(...a); }; while (!window.sidera) await new Promise((r) => setTimeout(r, 50));`);
  console.log(opened.capabilities.browserVersion, await run('return [innerWidth, innerHeight, devicePixelRatio].join(" ")'));
  const fonts = await run(`return Array.from(document.fonts).map((f) => f.family + ' ' + f.status).join(', ')`);
  say(/Alegreya loaded.*Fell loaded/.test(fonts), `letters: ${fonts}`);

  // Four controllers as Firefox gives them when it does not know them: triggers and a stick rest at other places than 0
  await run(`const pad = (index, id, buttons, axes) => ({ index, id, mapping: '', connected: true, timestamp: 0, axes, buttons: Array.from({ length: buttons }, () => ({ pressed: false, touched: false, value: 0 })) });
    window.list = [pad(0, '045e-028e-Microsoft X-Box 360 pad', 11, [0, 0, -1, 0, 0, -1, 0, 0]), pad(1, '054c-09cc-Wireless Controller', 14, [0, 0, 0, -1, -1, 0, 3.28]), pad(2, '2dc8-6001-8BitDo SN30 Pro', 16, [-1, -1, 0, 0]), pad(3, '057e-2009-Pro Controller', 14, [0, 0, 0, 0, 0, 0])];
    list[1].buttons[7] = { pressed: true, touched: true, value: 0.5 };
    navigator.getGamepads = () => list;
    window.press = async (p, b, on) => { list[p].buttons[b] = { pressed: on, touched: on, value: on ? 1 : 0 }; await new Promise((r) => setTimeout(r, 120)); };`);
  const before = await run('return JSON.stringify(sidera.options)');
  await wait(1500);
  say(await run('return sidera.seats.people.length') === 0 && await run('return JSON.stringify(sidera.options)') === before, 'controllers at rest: nobody joins, and no setting moves');
  for (const [p, b] of [[0, 7], [1, 9], [2, 13], [3, 1]]) await run(`await press(args[0], args[1], true); await press(args[0], args[1], false);`, p, b);
  say(await run('return sidera.seats.people.length + " " + sidera.above') === '4 null', `one button of each joins: ${await run('return sidera.seats.people.map((s) => s.source).join(", ")')}`);
  await run(`sidera.options.fill = 8; await press(0, 7, true); await new Promise((r) => setTimeout(r, 900)); await press(0, 7, false);`);
  say(await run('return sidera.page') === 'match', 'held, it begins');
  await run(`while (sidera.match.phase !== 'fly') sidera.skip(1);`);
  const played = await run(`const heard = []; for (const [p, b] of [[0, 7], [1, 9], [2, 13], [3, 1]]) { const place = sidera.seats.people[p].place, star = () => { const s = sidera.match.world.stars.find((x) => x.id === place); return [s.hold, s.dash > 0, s.rest > 0, s.out].join(); }; const was = star(); await press(p, b, true); heard.push(was !== star() || sidera.match.phase !== 'fly'); await press(p, b, false); } return heard.join() + ' ' + sidera.above;`);
  say(/^true,true,true,true null$/.test(played), `each of them plays: ${played}`);

  // Presses of a script do not count for the music, a real key does
  await ask('POST', `${session}/actions`, { actions: [{ type: 'key', id: 'k', actions: [{ type: 'keyDown', value: 'x' }, { type: 'keyUp', value: 'x' }] }] });
  await wait(6000);
  const sound = await run(`const s = sidera.sound, made = s.now && Array.from(s.now.band.made).map(([k, v]) => k + ' ' + v.size).join(', '); return [s.context?.state, s.context?.currentTime.toFixed(1), made].join(' | ')`);
  say(/^running/.test(sound) && / \d/.test(sound), `music: ${sound}`);

  const speed = async (what, begin) => {
    const [rate, took, gap, stars] = (await run(`${begin} const g = sidera, paint = g.paint.bind(g), took = [], gaps = []; let last = performance.now();
      g.paint = (...a) => { const t = performance.now(); paint(...a); document.querySelector('canvas').getContext('2d').getImageData(0, 0, 1, 1); took.push(performance.now() - t); gaps.push(t - last); last = t; };
      await new Promise((r) => setTimeout(r, 5000)); const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1]?.toFixed(1); const n = gaps.length; delete g.paint; return [n / 5, mid(took), mid(gaps), g.match.players.length].join(' ')`)).split(' ');
    say(Number(rate) > 30, `${what}, ${stars} stars: ${rate} pictures a second, one takes ${took} ms, ${gap} ms from one to the next, all by the processor`);
  };
  await speed('a round', `sidera.start(); while (sidera.match.phase !== 'fly') sidera.skip(1); sidera.skip(200);`);
  await speed('the celebration', `sidera.match.goal = 1; while (sidera.match.phase !== 'done') sidera.skip(1);`);
  if (process.argv[2]) writeFileSync(process.argv[2], Buffer.from(await ask('GET', `${session}/screenshot`), 'base64'));
  const wrong = await run('return wrong.join(" / ")');
  say(!wrong, `errors: ${wrong || 'none'}`);
} catch (error) { say(false, error.message); } finally {
  if (session) await ask('DELETE', session).catch(() => undefined);
  driver.kill(); await new Promise((done) => { site.httpServer.close(done); site.httpServer.closeAllConnections(); });
}
process.exit(failed ? 1 : 0);
