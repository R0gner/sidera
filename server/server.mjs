/**
 * Hands out the page, and knows whether somebody is playing. There are no rooms here: every match runs in one page, and while one is
 * played its page says so now and then, with a number that it has made up for itself. Nothing else is kept, and that only in memory.
 */
import { rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { cacheOf, HEADERS } from '../deploy/headers.mjs';

/** Milliseconds after which a page that says nothing more is not playing. It says so every 20 seconds, see src/playing.ts. */
export const FORGET = 50_000;
/** So many at most, whoever sends */
const MOST = 1000, ID = /^[\w-]{8,64}$/;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

/**
 * at: a Unix socket, or a port of this computer, 0 for any that is free. page: the folder with the page, null: somebody else hands it out.
 * @param {{ at: string | number, build: string, page: string | null, now?: () => number }} options
 */
export async function startServer({ at, build, page, now = Date.now }) {
  const playing = new Map(), root = page === null ? null : resolve(page);
  const count = () => { for (const [id, seen] of playing) if (now() - seen > FORGET) playing.delete(id); return playing.size; };

  const heard = (req, res) => {
    let text = '';
    req.setEncoding('utf8');
    req.on('data', (part) => { if (text.length <= 64) text += part; });
    req.on('end', () => {
      // Other pages have no business here
      const site = req.headers['sec-fetch-site'];
      if (!ID.test(text) || (site && site !== 'same-origin')) { res.writeHead(400).end(); return; }
      if (playing.has(text) || count() < MOST) playing.set(text, now());
      res.writeHead(204, { 'cache-control': 'no-store' }).end();
    });
  };
  const give = async (path, head, res) => {
    const file = join(root, path === '/' ? 'index.html' : path), type = TYPES[extname(file)];
    const data = type && file.startsWith(root + sep) && !path.includes('/.') ? await readFile(file).catch(() => null) : null;
    if (!data) { res.writeHead(404, HEADERS).end(); return; }
    res.writeHead(200, { ...HEADERS, 'content-type': type, 'content-length': data.length, 'cache-control': cacheOf(path) }).end(head ? undefined : data);
  };

  const http = createServer((req, res) => {
    let path;
    try { path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    if (path === '/healthz') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ ok: true, build, playing: count() })); return; }
    if (path === '/playing' && req.method === 'POST') { heard(req, res); return; }
    const reads = req.method === 'GET' || req.method === 'HEAD';
    if (root === null || !reads) { res.writeHead(reads ? 404 : 405).end(); return; }
    void give(path, req.method === 'HEAD', res);
  });
  http.headersTimeout = http.requestTimeout = 10_000;
  if (typeof at === 'string') rmSync(at, { force: true }); // left over from the last run
  await new Promise((done, failed) => {
    http.once('error', failed);
    if (typeof at === 'string') http.listen(at, done); else http.listen(at, 'localhost', done);
  });
  const address = http.address();
  return { port: typeof address === 'object' && address ? address.port : 0, close: () => new Promise((done) => { http.close(() => done()); http.closeAllConnections(); }) };
}
