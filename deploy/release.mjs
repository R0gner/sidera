/** node deploy/release.mjs <commit> <build>: makes release/ out of dist/ and dist-server/, in the form in which the machine that hosts it takes it. */
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const [, , commit, build] = process.argv;
if (!commit || !build) throw new Error('node deploy/release.mjs <commit> <build>');
const ROOT = join(import.meta.dirname, '..'), WEB = join(ROOT, 'release/web');
rmSync(join(ROOT, 'release'), { recursive: true, force: true });
mkdirSync(WEB, { recursive: true });
cpSync(join(ROOT, 'dist'), WEB, { recursive: true });

const files = readdirSync(WEB, { recursive: true }).map((f) => String(f).replaceAll('\\', '/')).filter((f) => statSync(join(WEB, f)).isFile());
// Whoever fetches it refuses everything else. Better to hear of it here.
const TYPES = new Set(['.html', '.js', '.css', '.svg', '.png', '.json', '.woff2', '.txt']);
const wrong = files.filter((f) => !TYPES.has(extname(f)) || !f.split('/').every((part) => /^[A-Za-z0-9_][A-Za-z0-9._-]*$/.test(part)) || /^assets\/.*\//.test(f));
if (wrong.length) throw new Error(`These files cannot be published (ending, name or folder): ${wrong.join(', ')}`);
const size = files.reduce((sum, f) => sum + statSync(join(WEB, f)).size, 0) / 1e6;
if (size > 10) throw new Error(`${size.toFixed(0)} MB are too much for this game`);

// The page knows which version it is, whatever /version.json says by then: src/update.ts
const index = readFileSync(join(WEB, 'index.html'), 'utf8').split('<head>');
if (index.length !== 2 || !/^[\w.-]{1,80}$/.test(build)) throw new Error('No place for the build in index.html, or it is called strangely');
writeFileSync(join(WEB, 'index.html'), index.join(`<head>\n    <meta name="build" content="${build}">`));
writeFileSync(join(WEB, 'version.json'), `${JSON.stringify({ build, commit })}\n`);
const parts = readFileSync(join(ROOT, 'dist-server/server.mjs'), 'utf8').split('__BUILD__');
if (parts.length !== 2) throw new Error(`__BUILD__ has to be in the server once, it is there ${parts.length - 1} times`);
writeFileSync(join(ROOT, 'release/server.mjs'), parts.join(build));
console.log(`release/: ${files.length} files, ${size.toFixed(2)} MB`);
