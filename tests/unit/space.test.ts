/** The designs with suns, planets and moons: what is what, where light comes from, and surfaces that are the same everywhere */
import { expect, test } from 'vitest';
import { checked } from '../../src/options.ts';
import { MAPS } from '../../src/sim/index.ts';
import { DESIGNS, INKS } from '../../src/view/look.ts';
import { BORDERS, bodiesOf, kindOf, lightAt } from '../../src/view/space.ts';
import { SURFACE_NAMES, surfaceOf } from '../../src/view/surfaces.ts';

test('no map has a field so near to a border that one could take it for the other', () => {
  for (const { id, planets } of MAPS) for (const p of planets) if (!p.kind) for (const border of Object.values(BORDERS)) expect(Math.abs(p.field - border), id).toBeGreaterThanOrEqual(2);
});
test('small fields are of moons, middle ones of planets, large ones of suns, and a black hole is one in any size', () => {
  expect([10, 15, 19, 25, 29].map((field) => kindOf({ hole: false, field }))).toEqual(['moon', 'moon', 'planet', 'planet', 'sun']);
  expect([10, 37].map((field) => kindOf({ hole: true, field }))).toEqual(['hole', 'hole']);
  expect(kindOf({ hole: false, field: 17, kind: 'sun' })).toBe('sun');
  const earth = MAPS.find((m) => m.id === 'earth')!.planets.map((p) => ({ ...p, hole: false }));
  expect(earth.map(kindOf)).toEqual(['sun', 'planet', 'moon']);
});
test('light comes from the nearest sun and wanders over to another one without a jump, otherwise it has one direction', () => {
  const suns = [{ x: 0, y: 0 }, { x: 100, y: 10 }];
  expect(lightAt(20, 1, suns).lx).toBeLessThan(-0.95);
  expect(lightAt(80, 9, suns).lx).toBeGreaterThan(0.95);
  let last = lightAt(5, 30, suns);
  for (let x = 5; x < 95; x += 0.1) { const now = lightAt(x, 30, suns); expect(Math.hypot(now.lx - last.lx, now.ly - last.ly)).toBeLessThan(0.02); expect(Math.hypot(now.lx, now.ly)).toBeLessThan(1.0001); last = now; }
  expect(lightAt(3, 4, [])).toEqual(lightAt(90, 50, []));
});
test('the first planet of a map is the Earth, and moons do not count', () => {
  const planet = (field: number) => ({ x: 0, y: 0, size: 2, field, hole: false, near: [], dents: [] });
  expect(bodiesOf({ voyage: null, walls: [], mouths: [], leaving: [], planets: [planet(11), planet(19), planet(14), planet(21)], spheres: [], stars: [], rings: [], waves: [], ready: false, time: 0 }).map((b) => b.world)).toEqual(['moon', 'earth', 'moon', 'jupiter']);
});
test('every surface is worked out in small steps, and is whole', () => {
  for (const name of SURFACE_NAMES) {
    const making = surfaceOf(name);
    let steps = 0, now = making.next();
    while (!now.done) { steps++; now = making.next(); }
    const { w, h, rgba } = now.value;
    expect(steps, name).toBeGreaterThanOrEqual(h);
    expect(rgba.length, name).toBe(w * h * 4);
    expect(rgba.some((v) => v > 60), name).toBe(true);
  }
}, 60_000);
test('the design is kept with the options, and only one that there is', () => {
  for (const design of DESIGNS) expect(checked({ form: 2, design }).design).toBe(design);
  for (const design of [undefined, 1, 'atlas', 'toString']) expect(checked({ design }).design).toBe('poster');
});
/** As WCAG counts it */
function contrast(a: string, b: string): number {
  const light = (c: string): number => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
test.each(DESIGNS)('%s: what is written can be read, at least as well as on the chart or very well', (design) => {
  const ink = INKS[design];
  for (const name of ['ink', 'quiet', 'lit', 'print', 'gold'] as const) expect(contrast(ink[name], ink.night), name).toBeGreaterThanOrEqual(Math.min(7, contrast(INKS.chart[name], INKS.chart.night)));
});
