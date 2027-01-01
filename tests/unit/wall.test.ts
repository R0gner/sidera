/** The line around the sky: it gives way exactly where a player hits it, as deep as they hit it, and never farther than there is room */
import { expect, test } from 'vitest';
import { createMatch, NOBODY, RATE, STAR, stepMatch, type Match } from '../../src/sim/index.ts';
import { TIMES, WALL } from '../../src/view/look.ts';
import { Scene, type SeenWall } from '../../src/view/scene.ts';
import { bulgeAt, Wall } from '../../src/view/wall.ts';

/** What is seen of the walls while one comet flies from there, and nobody else does anything */
function seen(star: object, steps = 60, change: (m: Match) => void = () => undefined): SeenWall[][] {
  const match = createMatch([0, 1].map((place) => ({ place, bot: null })), { length: 'long', map: 'rings' }, 3), scene = new Scene();
  while (match.phase !== 'fly') stepMatch(match, []);
  Object.assign(match.world, { spheres: [], planets: [], nextRing: 1e9 });
  Object.assign(match.world.stars[0]!, { hold: NOBODY }, star); Object.assign(match.world.stars[1]!, { x: 150, y: 50, dx: 0, dy: 1, hold: NOBODY });
  change(match);
  return Array.from({ length: steps }, () => { scene.before(match); scene.happened(stepMatch(match, []), match); return scene.picture(match, 1, 1 / RATE).walls; });
}
const deepest = (pictures: SeenWall[][]): number => Math.max(...pictures.flat().map((w) => w.deep));

test.each([[0, { x: 60, y: 6, dx: 0, dy: -1 }, 60], [1, { x: 154, y: 30, dx: 1, dy: 0 }, 30], [2, { x: 60, y: 84, dx: 0, dy: 1 }, 60], [3, { x: 6, y: 30, dx: -1, dy: 0 }, 30]] as const)('side %i gives way there, swings back and is straight again', (side, star, at) => {
  const pictures = seen(star), first = pictures.findIndex((w) => w.length);
  expect(pictures.flat().every((w) => w.side === side && Math.abs(w.at - at) < 0.01)).toBe(true);
  expect(pictures[first]![0]!.deep).toBeGreaterThan(0);
  expect(Math.min(...pictures.flat().map((w) => w.deep))).toBeLessThan(0);
  expect(pictures[first + Math.ceil(TIMES.wobbles * RATE) + 1]).toEqual([]);
});
test('a dash goes deeper than flying, and that deeper than touching it', () => {
  const fly = deepest(seen({ x: 60, y: 6, dx: 0, dy: -1 })), dash = deepest(seen({ x: 60, y: 6, dx: 0, dy: -1, dash: 12 })), along = deepest(seen({ x: 60, y: 1.6, dx: Math.sqrt(1 - 0.05 ** 2), dy: -0.05 }));
  expect(dash).toBeGreaterThan(1.4 * fly);
  expect(fly).toBeGreaterThan(1.4 * along);
  expect(along).toBeGreaterThan(0);
});
test('spheres do not move it', () => {
  expect(seen({ x: 60, y: 45, dx: 1, dy: 0 }, 60, ({ world }) => { world.spheres = [{ id: 900, owner: NOBODY, x: 30, y: 3, vx: 0, vy: -9, around: NOBODY, radius: 0, angle: 0, spin: 1, belt: NOBODY, young: 0, coming: false }]; }).flat()).toEqual([]);
});
test('eight at the same place: no deeper than there is room, and only next to it', () => {
  const walls = Array.from({ length: 8 }, () => ({ side: 0, at: 50, deep: 0.7 }));
  expect(bulgeAt(walls, 0, 50)).toBe(WALL.most);
  expect(bulgeAt(walls, 0, 50 + WALL.wide)).toBe(0);
  expect(bulgeAt(walls, 2, 50)).toBe(0);
  // The widest frame of all designs, and the deepest place
  expect(WALL.most + 0.8).toBeLessThanOrEqual(WALL.room);
});
test('the line lies around the sky: a comet that bounces off touches its inner side', () => {
  const path: [number, number][] = [], ctx = { beginPath: () => undefined, closePath: () => undefined, lineTo: (x: number, y: number) => path.push([x, y]) } as unknown as CanvasRenderingContext2D;
  new Wall({ width: 160, height: 90 }, []).trace(ctx, 0);
  expect(path).toEqual([[0, 0], [160, 0], [160, 90], [0, 90]].map(([x, y]) => [expect.closeTo(x!), expect.closeTo(y!)]));
  path.length = 0;
  new Wall({ width: 160, height: 90 }, [{ side: 2, at: 80, deep: 0.5 }]).trace(ctx, 0);
  expect(Math.max(...path.map(([, y]) => y))).toBeCloseTo(90.5, 1);
  expect(STAR.size).toBeGreaterThan(WALL.most);
});
