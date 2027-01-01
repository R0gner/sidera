import { expect, test } from 'vitest';
import { WALL } from '../../src/view/look.ts';
import { createWorld, MAPS, SHAPES, skyOf } from '../../src/sim/index.ts';
import { layoutOf, placesAt, shapeIn, titleAt } from '../../src/ui/layout.ts';

const WINDOWS = [[1920, 1080], [1280, 800], [1024, 768], [915, 412], [2560, 1080]] as const;
test.each(WINDOWS)('%i x %i: the sky fills the window, and everybody has a place in it', (width, height) => {
  const layout = layoutOf(width, height, false, skyOf(shapeIn(width, height))), { sky } = layout;
  // Around it is the same room on every side for the line, and nothing else. Only wider than 21:9 a little is left at the sides.
  for (const room of [sky.left, sky.top, width - sky.left - sky.width * sky.scale, height - sky.top - sky.height * sky.scale]) expect(Math.abs(room - WALL.room * sky.scale), `${room}`).toBeLessThan((shapeIn(width, height) > SHAPES.most ? 0.05 : 0.002) * height);
  expect(sky.top).toBeLessThan(0.022 * height);
  for (const { x, y } of placesAt(layout)) { expect(x).toBeGreaterThan(20); expect(y).toBeGreaterThan(20); expect(x).toBeLessThan(width - 20); expect(y).toBeLessThan(height - 20); }
});
test.each(WINDOWS)('%i x %i: the name of a round stands in the window, and hardly ever at a star', (width, height) => {
  const layout = layoutOf(width, height, false, skyOf(shapeIn(width, height))), half = Math.min(width * 0.3, 8 * Math.max(16, Math.min(height * 0.027, width * 0.02)));
  let near = 0, all = 0;
  for (const { id } of MAPS) for (let seed = 0; seed < 10; seed++) {
    const { stars, sky } = createWorld(id, [0, 1, 2, 3, 4, 5, 6, 7], seed, skyOf(shapeIn(width, height))), at = titleAt(layout, stars), x = at.x * width, y = at.y * height;
    expect(Math.min(x - half, width - half - x, y, height - y)).toBeGreaterThanOrEqual(0);
    all++;
    if (stars.some((s) => Math.abs((s.x * width) / sky.width - x) < half && Math.abs((s.y * height) / sky.height - y) < 2.3 * layout.sky.scale + 14)) near++;
  }
  expect(near / all).toBeLessThan(0.1);
});
/** With its lower place at the top the name reached a few pixels into the button, on the maps where that place is the emptiest */
test.each([...WINDOWS, [1280, 720], [560, 360], [360, 560]] as const)('%i x %i: the name of a round leaves the menu button alone, however long it is', (width, height) => {
  const layout = layoutOf(width, height, false, skyOf(shapeIn(width, height))), unit = Math.max(16, Math.min(height * 0.027, width * 0.02));
  for (const letters of [20, 30, 45]) for (const { id } of MAPS) for (let seed = 0; seed < 10; seed++) {
    const { stars } = createWorld(id, [0, 1, 2, 3, 4, 5, 6, 7], seed, skyOf(shapeIn(width, height))), at = titleAt(layout, stars, letters);
    const half = Math.min(width * 0.3, unit * 0.4 * letters), tall = unit * (half < width * 0.3 ? 0.78 : 1.55);
    const over = at.x * width + half > width - layout.corner + 1 && at.y * height - tall < layout.corner - 2;
    expect(over, `${id} ${seed}, ${letters} letters`).toBe(false);
  }
});
