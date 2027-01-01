import { INKS, type Design } from '../view/look.ts';

/** A little help with making elements: make('button.on', { onclick }, 'Text') */
export function make<K extends keyof HTMLElementTagNameMap>(what: K | `${K}.${string}`, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const [tag, ...classes] = what.split('.'), e = Object.assign(document.createElement(tag as K), props);
  if (classes.length) e.classList.add(...classes);
  e.append(...children);
  return e;
}

/** The pages get the colours of a design as variables, --ink for ink, and the browser what it paints around the page */
export function dress(design: Design): void {
  const root = document.documentElement;
  if (root.dataset['design'] === design) return;
  root.dataset['design'] = design;
  for (const [name, color] of Object.entries(INKS[design])) root.style.setProperty(`--${name}`, color);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', INKS[design].night);
}
