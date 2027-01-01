import { FACE_IDS, FACES, INKS, letters, type Design, type Face } from '../view/look.ts';

/** A little help with making elements: make('button.on', { onclick }, 'Text') */
export function make<K extends keyof HTMLElementTagNameMap>(what: K | `${K}.${string}`, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const [tag, ...classes] = what.split('.'), e = Object.assign(document.createElement(tag as K), props);
  if (classes.length) e.classList.add(...classes);
  e.append(...children);
  return e;
}

/** Fetches the letters of a typeface. more: also those that only some names need. */
export const lettersOf = (face: Face, more = false): Promise<unknown> => { const { font, head, heavy } = FACES[face]; return Promise.all([document.fonts.load(`700 16px ${font}`, more ? 'a\u0100' : 'a'), document.fonts.load(`${heavy} 16px ${head}`)]).catch(() => undefined); };
/** All of them, before somebody goes through them in the design lab */
export const allLetters = (): void => FACE_IDS.forEach((face) => void lettersOf(face, true));

const SAME = ['class', 'aria-label', 'aria-hidden', 'aria-pressed', 'data-place'] as const;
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
export function dress(design: Design, face: Face): void {
  const root = document.documentElement;
  if (root.dataset['face'] !== face) {
    const { font, head, heavy } = FACES[face];
    root.dataset['face'] = face; letters.font = font;
    for (const [name, value] of Object.entries({ font, head, heavy })) root.style.setProperty(`--${name}`, `${value}`);
  }
  if (root.dataset['design'] === design) return;
  root.dataset['design'] = design;
  for (const [name, color] of Object.entries(INKS[design])) root.style.setProperty(`--${name}`, color);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', INKS[design].night);
}
