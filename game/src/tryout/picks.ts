/** What is switched on, what is pinned and what is picked in "Try things out". Kept in this browser, never in a save. Pure rules. */
import { GROUPS, ROWS, nameOf, rowOf, waysOf, type RowId } from './rows';

export type State = {
  /** What each row plays or shows. A row that is not here does what the game does. */ on: Partial<Record<RowId, string>>;
  /** What was decided: one of its ways, or 'none' with why. */ picked: Partial<Record<RowId, { way: string; why?: string }>>;
  /** How loud, 0 to 2. */ loud: Partial<Record<RowId, number>>;
  /** The row the two keys go through while you walk. */ pin: RowId | null;
};
export const fresh = (): State => ({ on: {}, picked: {}, loud: {}, pin: null });
/** Out of the browser's memory. Whatever is not known any more is left out. */
export function restore(v: unknown): State {
  const s = fresh(); if (!v || typeof v !== 'object') return s; const { on, picked, loud, pin } = v as Record<string, Record<string, unknown> | undefined | unknown> as { on?: Record<string, unknown>; picked?: Record<string, { way?: unknown; why?: unknown }>; loud?: Record<string, unknown>; pin?: unknown };
  for (const r of ROWS) {
    const ways = waysOf(r), w = on?.[r.id], p = picked?.[r.id], l = loud?.[r.id];
    if (typeof w === 'string' && w !== 'now' && ways.includes(w)) s.on[r.id] = w;
    if (p && typeof p.way === 'string' && (ways.includes(p.way) || p.way === 'none')) s.picked[r.id] = { way: p.way, ...(typeof p.why === 'string' && p.why ? { why: p.why.slice(0, 200) } : {}) };
    if (typeof l === 'number' && l >= 0 && l <= 2) s.loud[r.id] = l;
    if (pin === r.id) s.pin = r.id;
  }
  return s;
}
export const wayOf = (s: State, id: RowId) => s.on[id] ?? 'now';
export const loudOf = (s: State, id: RowId) => s.loud[id] ?? 1;
/** The next or the last one in a row, round and round. */
export function flip(s: State, id: RowId, by: 1 | -1): string { const all = waysOf(rowOf(id)), i = all.indexOf(wayOf(s, id)); return all[(i + by + all.length) % all.length]; }
/** For the chat: one line for each row that was decided. */
export function asText(s: State): string {
  const out: string[] = [];
  for (const g of GROUPS) for (const r of g.rows) {
    const p = s.picked[r.id]; if (!p) continue; const loud = Math.round(loudOf(s, r.id) * 100);
    out.push(`${g.name}, ${r.name.toLowerCase()}: ${p.way === 'none' ? 'none of these' : nameOf(r, p.way)}${loud !== 100 && p.way !== 'none' && p.way !== 'off' ? `, ${loud}% as loud` : ''}${p.why ? `. ${p.why}` : ''}`);
  }
  return out.length ? `My picks from Try things out:\n${out.join('\n')}` : '';
}
