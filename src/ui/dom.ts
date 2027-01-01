import { INKS, type Design } from '../view/look.ts';

/** A little help with making elements: make('button.on', { onclick }, 'Text') */
export function make<K extends keyof HTMLElementTagNameMap>(what: K | `${K}.${string}`, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const [tag, ...classes] = what.split('.'), e = Object.assign(document.createElement(tag as K), props);
  if (classes.length) e.classList.add(...classes);
  e.append(...children);
  return e;
}

const SAME = ['class', 'aria-label', 'aria-hidden', 'aria-pressed'] as const;
/** Makes what stands in the page into what should stand there. Elements stay, only what is different changes, so nothing that is there appears once more. */
export function settle(parent: Element, wanted: readonly Node[]): void {
  const there = Array.from(parent.childNodes);
  wanted.forEach((to, i) => {
    const at = there[i];
    if (!at) { parent.append(to); return; }
    if (at instanceof Text && to instanceof Text) { if (at.data !== to.data) at.data = to.data; return; }
    if (!(at instanceof HTMLElement && to instanceof HTMLElement && at.tagName === to.tagName)) { if (!at.isEqualNode(to)) at.replaceWith(to); return; }
    for (const name of SAME) { const value = to.getAttribute(name); if (at.getAttribute(name) === value) continue; if (value === null) at.removeAttribute(name); else at.setAttribute(name, value); }
    if (to.style.length) at.style.cssText = to.style.cssText;
    at.onclick = to.onclick;
    settle(at, Array.from(to.childNodes));
  });
  there.slice(wanted.length).forEach((rest) => rest.remove());
}

/** The pages get the colours of a design as variables, --ink for ink, and the browser what it paints around the page */
export function dress(design: Design): void {
  const root = document.documentElement;
  if (root.dataset['design'] === design) return;
  root.dataset['design'] = design;
  for (const [name, color] of Object.entries(INKS[design])) root.style.setProperty(`--${name}`, color);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', INKS[design].night);
}
