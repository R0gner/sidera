/** A little help with making elements: make('button.on', { onclick }, 'Text') */
export function make<K extends keyof HTMLElementTagNameMap>(what: K | `${K}.${string}`, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const [tag, ...classes] = what.split('.'), e = Object.assign(document.createElement(tag as K), props);
  if (classes.length) e.classList.add(...classes);
  e.append(...children);
  return e;
}
