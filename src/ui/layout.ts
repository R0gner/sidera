/** Where the sky is and where the eight places are: on wide screens like phones four at each side, otherwise four above and four below. */
import { SKY } from '../sim/index.ts';
import type { Frame } from '../view/draw.ts';

export interface Layout { width: number; height: number; sides: boolean; /** How wide or high the strip with the places is */ strip: number; /** For the menu button, in the upper right corner */ corner: number; sky: Frame }
/** home: nobody plays yet, so there is more room for the places */
export function layoutOf(width: number, height: number, home: boolean): Layout {
  const sides = width / height > 1.95;
  const narrow = sides ? Math.max(84, Math.min(width * 0.12, (width - (height * SKY.width) / SKY.height) / 2)) : Math.max(44, height * 0.075);
  const wide = sides ? Math.max(112, width * 0.14) : Math.max(height < 400 ? 48 : 64, height * 0.11), corner = Math.max(52, Math.min(height, width) * 0.072), strip = Math.round(home ? wide : narrow);
  const room = sides ? { w: width - 2 * narrow, h: height } : { w: width, h: height - 2 * narrow }, scale = Math.min(room.w / SKY.width, room.h / SKY.height);
  return { width, height, sides, strip, corner, sky: { scale, left: (width - SKY.width * scale) / 2, top: (height - SKY.height * scale) / 2 } };
}
/** The middle of each place, as in style.css */
export const placesAt = ({ width, height, sides, strip, corner }: Layout): { x: number; y: number }[] => Array.from({ length: 8 }, (_, i) => {
  const second = i > 3, n = i % 4;
  if (sides) { const top = corner; return { x: second ? width - strip / 2 : strip / 2, y: top + ((n + 0.5) * (height - top)) / 4 }; }
  const length = second ? width : width - corner;
  return { x: ((n + 0.5) * length) / 4, y: second ? height - strip / 2 : strip / 2 };
});
