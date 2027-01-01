import { expect, test } from 'vitest';
import { createWorld, MAPS, skyOf } from '../../src/sim/index.ts';
import { layoutOf, placesAt, titleAt } from '../../src/ui/layout.ts';

const WINDOWS = [[1920, 1080], [1280, 800], [1024, 768], [915, 412], [2560, 1080]] as const;
test.each(WINDOWS)('%i x %i: the sky fills the window, and everybody has a place in it', (width, height) => {
  const layout = layoutOf(width, height, false, skyOf(width / height)), { sky } = layout;
  expect(sky.left + sky.top).toBeLessThan(0.02 * height);
  for (const { x, y } of placesAt(layout)) { expect(x).toBeGreaterThan(20); expect(y).toBeGreaterThan(20); expect(x).toBeLessThan(width - 20); expect(y).toBeLessThan(height - 20); }
});
test.each(WINDOWS)('%i x %i: the name of a round stands in the window, and hardly ever at a star', (width, height) => {
  const layout = layoutOf(width, height, false, skyOf(width / height)), half = Math.min(width * 0.3, 8 * Math.max(16, Math.min(height * 0.027, width * 0.02)));
  let near = 0, all = 0;
  for (const { id } of MAPS) for (let seed = 0; seed < 10; seed++) {
    const { stars, sky } = createWorld(id, [0, 1, 2, 3, 4, 5, 6, 7], seed, skyOf(width / height)), at = titleAt(layout, stars), x = at.x * width, y = at.y * height;
    expect(Math.min(x - half, width - half - x, y, height - y)).toBeGreaterThanOrEqual(0);
    all++;
    if (stars.some((s) => Math.abs((s.x * width) / sky.width - x) < half && Math.abs((s.y * height) / sky.height - y) < 2.3 * layout.sky.scale + 14)) near++;
  }
  expect(near / all).toBeLessThan(0.1);
});
