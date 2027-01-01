/** What the whole repository keeps to */
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { ADDRESS } from '../../deploy/address.mjs';
import { de } from '../../src/i18n/de.ts';
import { en } from '../../src/i18n/en.ts';
import { MAPS, MOST_PLAYERS } from '../../src/sim/index.ts';
import { COLORS, INKS } from '../../src/view/look.ts';
import { DEFAULT } from '../../src/options.ts';

const filesIn = (folder: string): string[] => readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`);
const ours = ['src', 'tests', 'tools', 'public'].flatMap(filesIn).concat('index.html', 'README.md', 'AGENTS.md').filter((f) => !/\.(woff2|png)$/.test(f)), read = (file: string): string => readFileSync(file, 'utf8');
const found = (files: readonly string[], wrong: RegExp): string[] => files.filter((f) => wrong.test(read(f)));

test('no emojis and no symbol characters', () => expect(found(ours, /[\u2190-\u2bff\u{1f000}-\u{1faff}\ufe0f]/u)).toEqual([]));
test('no else if', () => expect(found(ours.filter((f) => f.endsWith('.ts') && !f.endsWith('words.test.ts')), /\belse if\b/)).toEqual([]));
test('the rules know no page, no clock and no chance of their own', () => {
  const sim = filesIn('src/sim');
  expect(found(sim, /\bMath\.(random|sin|cos|atan2?|hypot|pow|exp|log)\b|\bDate\b|\bperformance\b|\bdocument\b|\bwindow\b|\bset(Timeout|Interval)\b/).filter((f) => !f.endsWith('math.ts') && !f.endsWith('index.ts'))).toEqual([]);
  expect(found(sim, /from '(?!\.\/)/)).toEqual([]);
});
/** A painted design has its paints in its own file, so that it goes as a whole if it is not chosen */
const PAINTED = /\/(look|ship|poster|glow)\.ts$/;
test('colours of the pages, and of what more than one design has, are only in look.ts', () => expect(found(filesIn('src').filter((f) => !PAINTED.test(f)), /#[0-9a-f]{3,8}\b(?! )|rgba?\(/i)).toEqual([]));
test('the app on the home screen has the colour of the page', () => {
  const { night } = INKS[DEFAULT.design], { background_color, theme_color } = JSON.parse(read('public/manifest.json')) as Record<string, string>;
  expect([background_color, theme_color]).toEqual([night, night]);
  expect(read('index.html')).toContain(`content="${night}"`);
});
test('the address is in one place', () => expect(found([...ours.filter((f) => !f.endsWith('words.test.ts')), ...filesIn('deploy'), ...filesIn('server'), ...filesIn('.github')], new RegExp(new URL(ADDRESS).host.replaceAll('.', '\\.')))).toEqual(['deploy/address.mjs']));
test('every map, place and colour is there in both languages', () => {
  for (const t of [en, de]) { expect(Object.keys(t.maps).sort()).toEqual(MAPS.map((m) => m.id).sort()); expect(new Set(t.stars).size).toBe(MOST_PLAYERS); expect(t.how).toHaveLength(3); }
  expect(new Set(COLORS).size).toBe(MOST_PLAYERS);
  expect(Object.keys(de.keys)).toEqual(Object.keys(en.keys));
});
