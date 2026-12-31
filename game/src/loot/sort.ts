/** Tidying a pack or a box with one click, and naming it by what is in it. Pure rules, no page. */
import { ITEMS, Pack, hand, item, pounds, told, type Kind, type Stack } from './loot';

export const SORTS = { kind: 'Kind', name: 'Name', amount: 'Amount', weight: 'Weight' } as const;
export type Sort = keyof typeof SORTS;
export const SORT_IDS = Object.keys(SORTS) as Sort[];
/** What you need in a hurry comes first. The names are what goes on a box that is mostly that. */
const GROUPS: [string, Kind[]][] = [['Ammo', ['ammo']], ['Weapons', ['handgun', 'melee']], ['Medicine', ['medic']], ['Food', ['food', 'crop', 'meat']], ['Drinks', ['water']], ['Tools', ['tool']], ['Building', ['build']], ['Camp', ['makings', 'gear']], ['Seeds', ['seeds']], ['Clothes', ['clothes']], ['Weapon parts', ['mod']], ['Truck parts', ['part']]];
const groupOf = (s: Stack) => GROUPS.findIndex(([, kinds]) => kinds.includes(ITEMS[s.id].kind));
const byName = (a: Stack, b: Stack) => item(a.id).name.localeCompare(item(b.id).name);

/** Puts what belongs together in as few places as it takes, and then in order. Most and heaviest come first. */
export function sort(p: Pack, how: Sort): void {
  const whole = new Map<Stack['id'], number>(), was = p.stacks.splice(0); for (const s of was) whole.set(s.id, (whole.get(s.id) ?? 0) + s.n);
  for (const s of was) { const n = p.add(s); if (n) p.stacks.push({ ...s, n }); } // one by one, so each keeps the hour it goes bad
  const all = (s: Stack) => whole.get(s.id)!, first: Record<Sort, (a: Stack, b: Stack) => number> = {
    kind: (a, b) => groupOf(a) - groupOf(b), name: () => 0, amount: (a, b) => all(b) - all(a),
    weight: (a, b) => pounds([{ id: b.id, n: all(b) }]) - pounds([{ id: a.id, n: all(a) }]),
  };
  p.stacks.sort((a, b) => first[how](a, b) || byName(a, b) || b.n - a.n);
}

/** Hands over everything there is some of on the other side already. How many went. */
export function matching(from: Pack, to: Pack): number {
  const known = new Set(to.stacks.map((s) => s.id)); let went = 0;
  for (let i = from.stacks.length - 1; i >= 0; i--) if (known.has(from.stacks[i].id)) went += hand(from, to, i);
  return went;
}
/** Hands over everything, as far as it fits. How many went. */
export function everything(from: Pack, to: Pack): number { let went = 0; for (let i = from.stacks.length - 1; i >= 0; i--) went += hand(from, to, i); return went; }

/** Everything out of a glovebox, or off a roof rack, into the pack. What came of it, in words. */
export function clearOut(all: Stack[], pack: Pack): string {
  const got: string[] = []; for (const s of [...all]) { const n = s.n - pack.add({ ...s }); if (!n) continue; got.push(told({ id: s.id, n })); s.n -= n; if (!s.n) all.splice(all.indexOf(s), 1); }
  return `${got.length ? `Took: ${got.join(', ')}` : ''}${got.length && all.length ? '. ' : ''}${all.length ? 'Your pack is full' : ''}`;
}

/** What to write on a box with this in it: whatever takes up the most places. '' when it is empty. */
export function nameFor(stacks: Stack[]): string {
  let best = '', most = 0; GROUPS.forEach(([name], i) => { const n = stacks.filter((s) => groupOf(s) === i).length; if (n > most) { most = n; best = name; } });
  return best;
}
