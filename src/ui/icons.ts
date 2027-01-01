/** Every picture of the pages. Drawn for a box of 24, in the colour of the text. */
import { SIGNS } from '../view/signs.ts';

const ICONS = {
  less: '<path d="M15 5l-7 7 7 7"/>', more: '<path d="M9 5l7 7-7 7"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  join: '<path d="M12 5v14M5 12h14"/>',
  computer: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M8 9v2M16 9v2"/>',
  finger: '<path d="M9 12V5a2 2 0 0 1 4 0v6l5 1.500a2 2 0 0 1 1.500 2.300L18.500 21H10l-5-6a1.800 1.800 0 0 1 2.600-2.400z"/>',
  hold: '<circle cx="12" cy="12" r="3.500" fill="currentColor"/><path d="M12 3a9 9 0 1 1-8.500 6"/>',
  dash: '<path d="M3 8h7M3 16h7M6 12h6"/><path d="M14 6l7 6-7 6z" fill="currentColor"/>',
  sphere: '<circle cx="7" cy="12" r="4.500"/><circle cx="18" cy="12" r="4.500" fill="currentColor"/>',
  near: '<path d="M12 2l2.500 5.700 6.200-.700-3.700 5 3.700 5-6.200-.700L12 22l-2.500-5.700-6.200.700 3.700-5-3.700-5 6.200.700z" fill="currentColor" stroke="none"/>',
} as const;
export type IconName = keyof typeof ICONS;

const svg = (name: string, inside: string, box = '0 0 24 24'): SVGElement => {
  const holder = document.createElement('div');
  holder.innerHTML = `<svg class="icon ${name}" viewBox="${box}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`;
  return holder.firstElementChild as SVGElement;
};
export const icon = (name: IconName): SVGElement => svg(name, ICONS[name]);
export const sign = (i: number): SVGElement => {
  const { fill, line, width = 3 } = SIGNS[i]!;
  return svg('sign', `${fill ? `<path d="${fill}" fill="currentColor" fill-rule="evenodd" stroke="none"/>` : ''}${line ? `<path d="${line}" stroke-width="${width}"/>` : ''}`);
};

export type PadPlace = 'lower' | 'right' | 'left' | 'upper';
const AT: Record<PadPlace, readonly [number, number]> = { lower: [12, 19], right: [19, 12], left: [5, 12], upper: [12, 5] };
/** The four buttons on the right of a controller, one of them filled: the letters differ, the places do not */
export const button = (lit: PadPlace | null): SVGElement =>
  svg('button', (Object.keys(AT) as PadPlace[]).map((p) => `<circle cx="${AT[p][0]}" cy="${AT[p][1]}" r="${p === lit ? 4.2 : 3}" stroke-width="1.500"${p === lit ? ' fill="currentColor"' : ''}/>`).join(''));
