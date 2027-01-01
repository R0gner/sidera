/** Whatever spheres look like, they are as large as what touches, and a colour is only whole once it is dangerous */
import { expect, test } from 'vitest';
import { checkedKept } from '../../src/kept.ts';
import { checked } from '../../src/options.ts';
import { SPHERE } from '../../src/sim/index.ts';
import { Brush } from '../../src/view/brush.ts';
import { COLORS, INK, SIZES } from '../../src/view/look.ts';
import { SPHERE_LOOKS, SPHERES, type SphereLook } from '../../src/view/spheres.ts';

interface Mark { far: number; opacity: number; color: string; disc: boolean }
/** How far from the middle each shape reaches, by its arcs */
function marks(look: SphereLook, owner: number, fill: number, time: number): Mark[] {
  const list: Mark[] = [];
  let arcs: { far: number; disc: boolean }[] = [];
  const ctx = {
    globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1,
    beginPath: () => { arcs = []; }, moveTo: () => undefined, lineTo: () => undefined,
    arc: (x: number, y: number, r: number, from: number, to: number) => { expect([x, y, r, from, to].every(Number.isFinite)).toBe(true); arcs.push({ far: Math.hypot(x, y) + r, disc: to - from > 6.28 && x === 0 && y === 0 }); },
    ellipse: (x: number, y: number, rx: number, ry: number) => { arcs.push({ far: Math.hypot(x, y) + Math.max(rx, ry), disc: false }); },
    fill: () => { list.push(...arcs.map((a) => ({ ...a, opacity: ctx.globalAlpha, color: ctx.fillStyle }))); },
    stroke: () => { list.push(...arcs.map((a) => ({ far: a.far + ctx.lineWidth / 2, disc: false, opacity: ctx.globalAlpha, color: ctx.strokeStyle }))); },
  };
  SPHERES[look](new Brush(ctx as unknown as CanvasRenderingContext2D, (i) => ({ color: COLORS[i]!, name: '', tail: 'light', sign: 'none' })), { id: 3, owner, x: 0, y: 0, fill, taken: 1 }, time);
  return list;
}

test.each(SPHERE_LOOKS)('%s: the disc is as large as what touches, and only faint things lie around it', (look) => {
  for (const owner of [-1, 2]) for (let time = 0; time < 20; time += 0.7) {
    const all = marks(look, owner, owner < 0 ? 0 : 1, time), full = all.filter((m) => m.disc && m.opacity === 1);
    expect(full.map((m) => [Number(m.far.toFixed(3)), m.color])).toEqual([[Number((SPHERE.size + SIZES.line).toFixed(3)), INK.dark], [SPHERE.size, owner < 0 ? INK.print : COLORS[2]]]);
    for (const m of all) if (m.far > SPHERE.size + SIZES.line + 1e-9) expect(m.opacity).toBeLessThanOrEqual(0.7);
  }
});
test.each(SPHERE_LOOKS)('%s: while one does nothing yet it is white underneath, and its colour is not whole', (look) => {
  for (const fill of [0, 0.3, 0.5, 0.97]) {
    const discs = marks(look, 2, fill, 1).filter((m) => m.disc && m.opacity === 1);
    expect(discs.some((m) => m.color === INK.print && m.far === SPHERE.size)).toBe(true);
    expect(discs.some((m) => m.color === COLORS[2] && m.far >= SPHERE.size)).toBe(false);
  }
});
test('the look is kept with the options, and only one that there is', () => {
  expect(SPHERE_LOOKS).toEqual(['plain', 'moons', 'globes', 'satellites']);
  expect(checked({ spheres: 'globes' }).spheres).toBe('globes');
  for (const spheres of [undefined, 3, 'pearls', 'toString']) expect(checked({ spheres }).spheres).toBe('moons');
  expect(checkedKept({ at: 0, options: { spheres: 'moons' } }, 1)!.options.spheres).toBe('moons');
});
