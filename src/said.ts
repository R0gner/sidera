/** In which words it is said who has won: by chance, but never the same twice in a row. The rules know nothing of it. */
export interface Said { round: number; match: number }
export const another = (count: number, last: number): number => { const next = Math.floor(Math.random() * (last >= 0 && last < count ? count - 1 : count)); return last >= 0 && last < count && next >= last ? next + 1 : next; };
/** Another version may have fewer of them */
export function checkedSaid(from: unknown): Said {
  const s = (typeof from === 'object' && from ? from : {}) as Partial<Record<keyof Said, unknown>>, at = (v: unknown): number => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : -1);
  return { round: at(s.round), match: at(s.match) };
}
