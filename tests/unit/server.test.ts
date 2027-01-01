import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { FORGET, startServer } from '../../server/server.mjs';

let time = 0, folder = '', server: Awaited<ReturnType<typeof startServer>>;
const at = (path: string, options?: RequestInit) => fetch(`http://localhost:${server.port}${path}`, options), playing = async (): Promise<number> => ((await (await at('/healthz')).json()) as { playing: number }).playing;
const say = async (id: string, headers: Record<string, string> = {}): Promise<number> => (await at('/playing', { method: 'POST', body: id, headers })).status;
/** fetch() would tidy up such an address by itself */
const raw = (path: string): Promise<number> => new Promise((done) => { request({ port: server.port, host: 'localhost', path }, (res) => { res.resume(); done(res.statusCode!); }).end(); });

beforeEach(async () => {
  time = 0;
  folder = mkdtempSync(join(tmpdir(), 'sidera-'));
  mkdirSync(join(folder, 'page/assets'), { recursive: true });
  for (const [file, text] of [['page/index.html', 'the page'], ['page/assets/a-1.js', 'code'], ['page/.hidden.txt', 'no'], ['secret.txt', 'no']] as const) writeFileSync(join(folder, file), text);
  server = await startServer({ at: 0, build: 'b1', page: join(folder, 'page'), now: () => time });
});
afterEach(async () => { await server.close(); rmSync(folder, { recursive: true, force: true }); });

test('it hands out the page with its headers, and nothing beside it', async () => {
  const page = await at('/');
  expect(await page.text()).toBe('the page');
  expect(page.headers.get('content-security-policy')).toContain('frame-ancestors');
  expect(page.headers.get('cache-control')).toBe('no-cache');
  expect((await at('/assets/a-1.js')).headers.get('cache-control')).toContain('immutable');
  for (const path of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/.hidden.txt', '/nothing.js', '/assets']) expect(await raw(path)).toBe(404);
  expect(await raw('/%')).toBe(400);
  expect((await at('/', { method: 'PUT' })).status).toBe(405);
});
test('it says its build, and who plays until they have said nothing for a while', async () => {
  expect(await (await at('/healthz')).json()).toEqual({ ok: true, build: 'b1', playing: 0 });
  expect([await say('page-one-1'), await say('page-one-1'), await say('page-two-2')]).toEqual([204, 204, 204]);
  expect(await playing()).toBe(2);
  time = FORGET - 1;
  await say('page-two-2');
  time = FORGET + 1;
  expect(await playing()).toBe(1);
});
test('it listens to no nonsense and to no other page', async () => {
  expect([await say(''), await say('x'.repeat(5000)), await say('<script>..'), await say('page-one-1', { 'sec-fetch-site': 'cross-site' })]).toEqual([400, 400, 400, 400]);
  expect(await playing()).toBe(0);
});
