/** Where the sky is and where the eight places are: on wide screens like phones four at each side, otherwise four above and four below. */
import { SKY, type Sky } from '../sim/index.ts';
import type { Frame } from '../view/draw.ts';
import { WALL } from '../view/look.ts';

export interface Layout { width: number; height: number; sides: boolean; /** How wide or high the strip with the places is. */ strip: number; /** For the menu button, in the upper right corner. Around a sky it keeps away from its line. */ corner: number; sky: Frame }
/** What the sky needs in the window: itself, and around it the same everywhere for its line */
const AROUND = 2 * WALL.room;
/** The shape of a sky that fills a window of this shape together with its line. It always has the same area. */
export function shapeIn(width: number, height: number): number {
  const shape = width / height, room = AROUND * (shape - 1), high = (Math.sqrt(room * room + 4 * shape * SKY.width * SKY.height) - room) / (2 * shape);
  return (SKY.width * SKY.height) / (high * high);
}
/** home: nobody plays yet, so there is more room for the places. sky: that of the round. With its line it fills the window, unless that has another shape by now. */
export function layoutOf(width: number, height: number, home: boolean, sky: Sky = SKY): Layout {
  const sides = width / height > 1.95;
  const narrow = sides ? Math.max(84, width * 0.1) : Math.max(44, height * 0.075);
  // On a phone held upright what closes a place is below it
  const wide = sides ? Math.max(112, width * 0.15) : Math.max(height < 600 ? 54 : 64, height * (width <= 620 && height >= 700 ? 0.135 : 0.11)), corner = Math.max(52, Math.min(height, width) * 0.072) + (home ? 0 : 12), strip = Math.round(home ? wide : narrow);
  const scale = Math.min(width / (sky.width + AROUND), height / (sky.height + AROUND));
  return { width, height, sides, strip, corner, sky: { scale, left: (width - sky.width * scale) / 2, top: (height - sky.height * scale) / 2, width: sky.width, height: sky.height } };
}
/** The middle of each place, as in style.css */
export const placesAt = ({ width, height, sides, strip, corner }: Layout): { x: number; y: number }[] => Array.from({ length: 8 }, (_, i) => {
  const second = i > 3, n = i % 4;
  if (sides) { const top = corner; return { x: second ? width - strip / 2 : strip / 2, y: top + ((n + 0.5) * (height - top)) / 4 }; }
  const length = second ? width : width - corner;
  return { x: ((n + 0.5) * length) / 4, y: second ? height - strip / 2 : strip / 2 };
});
/** Where the name of a round can stand, above or below and left, in the middle or right: as far from all stars as it can be. In parts of the window. Names wider than 60 % of it go on in a second line: .title in style.css. */
export function titleAt({ width, height, sides, strip, corner, sky }: Layout, stars: readonly { x: number; y: number }[], letters = 20): { x: number; y: number } {
  const unit = Math.max(16, Math.min(height * 0.027, width * 0.02)), edge = Math.max(corner / 2, unit * 1.6), half = Math.min(width * 0.3, unit * 0.4 * Math.max(20, letters)), out = sides ? strip * 0.6 : 0;
  // Half of its height: with so many letters it goes on in a second line
  const tall = unit * (half < width * 0.3 ? 0.8 : 1.6);
  let best = { x: width / 2, y: edge }, most = -1;
  for (const y of [edge, height - edge, edge * 2.2, height - edge * 2.2]) for (const part of [0.5, 0.25, 0.75, 0, 1]) {
    const x = out + half + part * (width - 2 * out - 2 * half - (y - tall < corner ? corner : 0));
    const room = Math.min(Infinity, ...stars.map((s) => Math.hypot(Math.max(0, Math.abs(sky.left + s.x * sky.scale - x) - half), 1.5 * (sky.top + s.y * sky.scale - y))));
    if (room > most + 20) { most = room; best = { x, y }; }
  }
  return { x: best.x / width, y: best.y / height };
}
