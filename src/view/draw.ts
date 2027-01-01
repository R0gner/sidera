/** Paints a picture of src/view/scene.ts onto the canvas */
import { NOBODY, SKY, SPHERE } from '../sim/index.ts';
import { FONT, INK, SIZES, TIMES } from './look.ts';
import { aimLength, type Picture, type SeenPlanet, type SeenStar } from './scene.ts';
import { LOOK } from './looks/index.ts';
import { Brush } from './looks/kit.ts';
import { SIGNS } from './signs.ts';

/** Where the sky is in the window, in pixels of the page */
export interface Frame { left: number; top: number; scale: number }
/** How somebody looks: their colour, which sign, what stands at their star before a round */
export interface Looks { color: string; sign: number; name: string }

const TURN = Math.PI * 2;
let paths: Path2D[] | null = null;
const signs = (): Path2D[] => (paths ??= SIGNS.map((d) => new Path2D(d)));

export function draw(canvas: HTMLCanvasElement, picture: Picture | null, frame: Frame, looks: (place: number) => Looks): void {
  const ctx = canvas.getContext('2d')!, dense = Math.min(LOOK ? 3 : 2, devicePixelRatio), w = Math.round(innerWidth * dense), h = Math.round(innerHeight * dense), s = frame.scale * dense;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (LOOK) {
    const b = new Brush(ctx, LOOK, looks);
    ctx.scale(dense, dense);
    LOOK.ground(b, innerWidth, innerHeight, picture && frame);
    if (!picture) return;
    ctx.translate(frame.left, frame.top); ctx.scale(frame.scale, frame.scale);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, SKY.width, SKY.height); ctx.clip();
    LOOK.sky(b, picture);
    ctx.restore();
    return;
  }
  ctx.fillStyle = INK.night;
  ctx.fillRect(0, 0, w, h);
  if (!picture) return;
  ctx.setTransform(s, 0, 0, s, frame.left * dense, frame.top * dense);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SKY.width, SKY.height);
  ctx.fillStyle = INK.sky;
  ctx.fill();
  ctx.clip();
  const disc = (x: number, y: number, radius: number, color: string): void => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(0, radius), 0, TURN); ctx.fill(); };
  const arc = (x: number, y: number, radius: number, from: number, to: number, color: string, width: number): void => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, Math.max(0, radius), from, to, to < from); ctx.stroke(); };
  const sign = (place: number, x: number, y: number, size: number, color: string): void => {
    ctx.save();
    ctx.translate(x - size / 2, y - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = color;
    ctx.fill(signs()[looks(place).sign]!, 'evenodd');
    ctx.restore();
  };

  for (const p of picture.planets) { disc(p.x, p.y, p.field, INK.field); }
  for (const p of picture.planets) field(p);
  for (const p of picture.planets) planet(p);
  for (const r of picture.rings) {
    const turn = picture.time * 0.5;
    arc(r.x, r.y, 4, 0, TURN, INK.line, SIZES.line);
    ctx.setLineDash([4 * TURN / 8 * 0.7, 4 * TURN / 8 * 0.3]);
    arc(r.x, r.y, 4, turn, turn + TURN * r.open, r.open === 1 ? INK.lit : INK.edge, r.open === 1 ? 1 : SIZES.line);
    ctx.setLineDash([]);
  }
  for (const wave of picture.waves) { ctx.globalAlpha = wave.opacity; arc(wave.x, wave.y, wave.radius, 0, TURN, wave.owner === NOBODY ? INK.edge : looks(wave.owner).color, 0.9); ctx.globalAlpha = 1; }
  for (const star of picture.stars) ahead(star);
  for (const sphere of picture.spheres) {
    const size = SPHERE.size, color = sphere.owner === NOBODY ? INK.ink : looks(sphere.owner).color;
    // Announced at the edge: a faint disc that closes in on the place
    if (sphere.coming < 1) { ctx.globalAlpha = 0.35 * sphere.coming; disc(sphere.x, sphere.y, size * (4 - 3 * sphere.coming), INK.ink); ctx.globalAlpha = 1; continue; }
    disc(sphere.x, sphere.y, size, INK.dark);
    if (sphere.fill > 0) disc(sphere.x, sphere.y, size * sphere.fill, color);
    arc(sphere.x, sphere.y, size - SIZES.line / 2, 0, TURN, color, SIZES.line);
    if (sphere.owner !== NOBODY) sign(sphere.owner, sphere.x, sphere.y, SIZES.sphereSign, sphere.fill > 0.6 ? INK.dark : color);
  }
  for (const star of picture.stars) body(star);
  if (picture.ready) for (const star of picture.stars) name(star);
  ctx.restore();

  function field(p: SeenPlanet): void {
    arc(p.x, p.y, p.field, 0, TURN, INK.edge, SIZES.thin);
    p.near.forEach((place, i) => arc(p.x, p.y, p.field - i * 0.5, 0, TURN, looks(place).color, 0.45));
  }
  function planet(p: SeenPlanet): void {
    if (p.hole) {
      for (let i = 0; i < 4; i++) { const r = p.size + ((1 - ((picture!.time * 0.2 + i / 4) % 1)) * (p.field - p.size)); ctx.globalAlpha = 0.35; arc(p.x, p.y, r, 0, TURN, INK.hole, SIZES.line); }
      ctx.globalAlpha = 1;
      disc(p.x, p.y, p.size, INK.hole);
      return;
    }
    disc(p.x, p.y, p.size, INK.shade);
    ctx.save();
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TURN); ctx.clip();
    disc(p.x - p.size * 0.18, p.y - p.size * 0.18, p.size * 0.95, INK.planet);
    ctx.restore();
  }
  /** Where it would fly to, and the circle it would get */
  function ahead(star: SeenStar): void {
    if (!star.aim) return;
    const { color } = looks(star.place), far = aimLength(star, star.aim, picture!.planets);
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = SIZES.line;
    ctx.beginPath();
    ctx.moveTo(star.x + star.aim.x * SIZES.gap, star.y + star.aim.y * SIZES.gap);
    ctx.lineTo(star.x + star.aim.x * far, star.y + star.aim.y * far);
    ctx.stroke();
    if (star.ghost) {
      const { x, y, radius, angle, spin } = star.ghost, from = angle + (spin * SIZES.gap) / radius;
      ctx.setLineDash([1.1, 1.3]);
      arc2(x, y, radius, from, from + spin * Math.max(SIZES.ghost * TURN, 12 / radius), spin < 0, color);
      ctx.setLineDash([]);
    }
    ctx.lineCap = 'butt';
  }
  function arc2(x: number, y: number, radius: number, from: number, to: number, back: boolean, color: string): void {
    ctx.strokeStyle = color; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(x, y, radius, from, to, back); ctx.stroke();
  }
  function body(star: SeenStar): void {
    const { color } = looks(star.place), { trail } = star;
    for (let i = 1; i < trail.length; i++) {
      ctx.globalAlpha = (0.55 * i) / trail.length;
      ctx.strokeStyle = color; ctx.lineWidth = (star.dash ? 3.4 : 2) * (i / trail.length);
      ctx.beginPath(); ctx.moveTo(trail[i - 1]!.x, trail[i - 1]!.y); ctx.lineTo(trail[i]!.x, trail[i]!.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (!star.grown) return;
    const wide = 0.6 + 0.4 * star.grown, { x, y } = star;
    ctx.globalAlpha = star.grown;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = star.turn + (i * Math.PI) / 5, r = (i % 2 ? SIZES.inner : SIZES.star) * wide; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = star.dash ? INK.ink : INK.dark; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 0.7; ctx.fill(); ctx.stroke();
    sign(star.place, x, y, SIZES.sign * wide, INK.dark);
    ctx.globalAlpha = 1;
    // The next dash: a ring around the star that closes
    if (star.ready < 1 && star.aim) arc(x, y, 4.3, -TURN / 4, -TURN / 4 + TURN * star.ready, INK.ink, SIZES.line * (1 + star.heard));
  }
  function name(star: SeenStar): void {
    const look = looks(star.place), below = star.y < 16, pulse = (picture!.time / TIMES.pulse) % 2, wide = pulse < 1 ? pulse : 2 - pulse;
    arc(star.x, star.y, 5 + wide * 1.2, 0, TURN, look.color, SIZES.line);
    ctx.font = `700 ${SIZES.name}px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const half = ctx.measureText(look.name).width / 2 + 1, x = Math.min(SKY.width - half, Math.max(half, star.x)), y = star.y + (below ? 10 : -10);
    ctx.lineJoin = 'round'; ctx.strokeStyle = INK.dark; ctx.lineWidth = 1.2;
    ctx.strokeText(look.name, x, y);
    ctx.fillStyle = INK.ink;
    ctx.fillText(look.name, x, y);
  }
}

