/** Three directions to choose from, each behind ?look=atlas, orrery or garden. Without it everything is as before. */
import { atlas } from './atlas.ts';
import { garden } from './garden.ts';
import type { Look } from './kit.ts';
import { orrery } from './orrery.ts';

export const LOOK: Look | null = [atlas, orrery, garden].find((l) => l.id === new URLSearchParams(location.search).get('look')) ?? null;
