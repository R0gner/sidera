/** The rules. No DOM, no clock, no Math.random(): in go the presses, out come the state and what has happened. */
export { MAPS, type MapPlan } from './maps.ts';
export { createMatch, joinMatch, leaveMatch, stepMatch, type Seat } from './match.ts';
export { atan2, cos, hypot, sin } from './math.ts';
export { DASH, GRADES, HEIR, LENGTHS, MOST_PLAYERS, PAUSE, RATE, RING, SKY, SPHERE, STAR, SUPPLY, goalOf, paceOf, type Grade, type Length } from './numbers.ts';
export { NOBODY, type Happening, type Match, type Mind, type Planet, type Player, type Ring, type Settings, type Sphere, type Star, type Wave, type World } from './types.ts';
export { createWorld, fieldAt, planOf, spinOf, stepWorld, wayOut } from './world.ts';
