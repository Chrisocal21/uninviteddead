/**
 * Boxes two players have open at once. Whoever's game it is decides: the other one does not say what is in a box now, but what they took out and what they put in.
 * So nothing is there twice and nothing is lost. What was gone already, they give back. Pure rules.
 */
import { type Pack, type Stack } from '../loot/loot';
import { things, thingsOf, type Move, type Set_ } from '../net/msg';
import { equal, type Row } from './shared';

/** Where in its row what is in it stands. */
const SPOT: Record<string, number> = { thing: 7, box: 5, tab: 1 };
const spotIn = (key: string) => SPOT[key.slice(0, key.indexOf(':'))];
const inside = (key: string, row: Row | undefined): Stack[] | null => { const at = spotIn(key), all = at === undefined || !row ? null : row[at]; return Array.isArray(all) ? thingsOf(all) : null; };
const without = (key: string, row: Row) => row && row.map((v, i) => (i === spotIn(key) ? 0 : v));

/** As good as the same thing: a used axe is not a new one. */
const same = (a: Stack, b: Stack) => a.id === b.id && (a.kept?.worn ?? 0) === (b.kept?.worn ?? 0);
const summed = (all: readonly Stack[]) => { const out: Stack[] = []; for (const s of all) { const had = out.find((o) => same(o, s)); if (had) had.n += s.n; else out.push({ ...s }); } return out; };
/** What went out of it and what came in. */
export function between(was: readonly Stack[], now: readonly Stack[]): { less: Stack[]; more: Stack[] } {
  const a = summed(was), b = summed(now), left = (x: Stack[], y: Stack[]) => x.flatMap((s) => { const n = s.n - (y.find((o) => same(o, s))?.n ?? 0); return n > 0 ? [{ ...s, n }] : []; }); return { less: left(a, b), more: left(b, a) };
}
/** Takes these out. What was not there any more. */
export function drawn(all: Stack[], less: readonly Stack[]): Stack[] {
  return less.flatMap((s) => { let { n } = s; for (const fits of [(o: Stack) => same(o, s), (o: Stack) => o.id === s.id]) for (let i = all.length - 1; i >= 0 && n > 0; i--) if (fits(all[i])) { const k = Math.min(n, all[i].n); all[i].n -= k; n -= k; if (!all[i].n) all.splice(i, 1); } return n > 0 ? [{ ...s, n }] : []; });
}

export class Stores {
  /** Each box as the other one's game last had it. */ private told: Map<string, Row>;
  constructor(now: Iterable<readonly [string, Row]>) { this.told = new Map([...now].filter(([k]) => spotIn(k) !== undefined)); }
  /** For whoever is the guest: what changed here, as news to tell. What is in a box goes as what was moved. */
  out(news: readonly (readonly [string, Row])[]): { set: Set_[]; moves: Move[] } {
    const set: Set_[] = [], moves: Move[] = [];
    for (const [key, row] of news) {
      const was = this.told.get(key), a = inside(key, was), b = inside(key, row); if (spotIn(key) !== undefined) { if (row) this.told.set(key, row); else this.told.delete(key); }
      if (!a || !b) { set.push([key, row]); continue; }
      const { less, more } = between(a, b); if (less.length || more.length) moves.push([key, things(less), things(more)]); if (!equal(without(key, was!), without(key, row))) set.push([key, row]);
    }
    return { set, moves };
  }
  /** What the other one's game says it is now. */
  heard(news: readonly Set_[]) { for (const [key, row] of news) if (spotIn(key) !== undefined) { if (row) this.told.set(key, row); else this.told.delete(key); } }
}
/** For whose game it is: the other one moved this. What they have to give back because it was gone already, and what they get back because there was no room. */
export function moved(pack: Pack | null, less: readonly Stack[], more: readonly Stack[]): { short: Stack[]; over: Stack[] } {
  if (!pack) return { short: [...less], over: [...more] }; const short = drawn(pack.stacks, less); return { short, over: more.flatMap((s) => { const n = pack.add({ ...s }); return n ? [{ ...s, n }] : []; }) };
}
