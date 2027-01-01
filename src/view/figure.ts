/** What one plays: all that belongs to the figure is painted here and nowhere else, so that it can become another one. Its colour is b.color(star.place). */
import { TURN, type Brush } from './brush.ts';
import { INK, SIZES } from './look.ts';
import type { SeenStar } from './scene.ts';

/** Behind the spheres: its way */
export function wake(b: Brush, star: SeenStar): void {
  for (const across of [-0.65, 0, 0.65]) b.trail(star, across ? 0.28 : 0.42, across, 0.75, b.color(star.place));
}
/** Above everything else. A star with six points, as the fixed ones of the chart have them, and too small for a sign. */
export function figure(b: Brush, star: SeenStar): void {
  const size = (star.sunk ? 0 : 0.6) + (star.sunk ? 1 : 0.4) * star.grown, color = b.color(star.place);
  b.faint(star.grown, () => {
    b.star(star.x, star.y, star.turn * 0.6, 6, SIZES.inner * size, SIZES.star * size, color, 0.1, star.dash ? INK.bright : INK.dark, star.dash ? 0.22 : SIZES.outline);
    if (star.dash) b.disc(star.x, star.y, 1.3 * size, INK.bright);
    // The next dash: an arc around it that closes
    if (star.in && star.ready < 1) b.ring(star.x, star.y, 2.9, INK.print, 0.25 * (1 + star.heard), -TURN / 4, -TURN / 4 + TURN * star.ready);
  });
}
