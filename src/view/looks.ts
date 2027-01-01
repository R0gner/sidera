/** All designs there are, by the names of DESIGNS in look.ts: draw.ts takes what is chosen from here, and nothing else asks which one it is */
import * as atlas from './atlas.ts';
import type { Brush } from './brush.ts';
import type { Frame, Margin } from './draw.ts';
import { GLOW } from './glow.ts';
import { INKS, type Design, type Ink } from './look.ts';
import { POSTER } from './poster.ts';
import type { Picture, SeenSphere } from './scene.ts';
import { SHIP } from './ship.ts';
import type { SphereLook } from './spheres.ts';
import type { SurfaceName } from './surfaces.ts';
import type { Wall } from './wall.ts';

/** Behind whoever has won the match. open: how far it has opened, later: how far it has stepped back for the table, both 0 to 1. far: as far as the window, which is so high. */
export interface Festive { x: number; y: number; r: number; far: number; height: number; open: number; later: number; seconds: number }
export interface Look {
  /** Behind everything, painted once for a window. In pixels of the page. sky: where it is, null on the first page. */
  ground(b: Brush, width: number, height: number, sky: Frame | null): void;
  /** On the first page, if something moves there */
  home?(b: Brush, width: number, height: number, time: number): void;
  /** Under everything else in the sky */
  fields(b: Brush, picture: Picture): void;
  margin(b: Brush, margin: Margin): void;
  /** The line around the sky, painted around it with wall.ts: its inner side is where one bounces off */
  wall(b: Brush, edge: Wall): void;
  sky(b: Brush, picture: Picture, frame: Frame, spheres: SphereLook): void;
  /** Light around a sphere, whichever look spheres have */
  halo?(b: Brush, s: SeenSphere): void;
  /** Light over the whole window, and what the winner stands on */
  rays(b: Brush, f: Festive): void;
  medal(b: Brush, f: Festive): void;
  /** What has to be worked out for it, most important first */
  needs?: readonly SurfaceName[];
}
const ALL: Record<Design, Look> = { chart: atlas, ship: SHIP, poster: POSTER, glow: GLOW };
export const lookOf = (design: Design): Look => ALL[design];
export const inkOf = (design: Design): Ink => INKS[design];
