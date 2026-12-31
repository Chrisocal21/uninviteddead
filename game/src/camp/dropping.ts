/** Dropping something out of your pack or out of your hand, taking up what lies there, and leaving one thing for another when your pack is full. The rules are in `loot/drop.ts`. */
import type { Vec } from '../gun/cast';
import type { Bag } from '../life/level';
import { told, type ItemId, type Pack, type Stack } from '../loot/loot';
import { ahead, inWords, lookedAt, loose, out, prized, pull, put, settle, swaps, take } from '../loot/drop';

export type DroppingTold = {
  bags: Bag[]; pack: Pack; me(): { x: number; y: number; z: number; yaw: number }; eye(): Vec; ahead(): Vec;
  /** Where something dropped there comes to lie. Null: a wall is in between, or deep water. */ lies(x: number, z: number): Vec | null;
  /** Nothing is in the way of seeing that far. */ clear(t: number): boolean;
  /** What is in your hand. */ held(): string; /** Whose it was, if the other player left it. */ theirs(b: Bag): string | null; key(what: 'search'): string;
  /** Something came or went: draw it, and see what your hand still holds. */ changed(): void; sound(s: Stack): void;
};
/** One thing you can do there. Without `act` it only tells you something. */
export type Offered = { key: string; list: { say: string; now: true; act: () => string }[] };
export function createDropping(o: DroppingTold) {
  /** These lie on the ground in front of you now. */
  const lay = (all: readonly Stack[]) => { const me = o.me(), feet = { x: me.x, y: me.y, z: me.z }, at = ahead(me).flatMap((p) => o.lies(p.x, p.z) ?? []); for (const s of all) { put(o.bags, s, at.length ? at : [feet]); o.sound(s); } settle(o.bags, me); o.changed(); };
  const drop = (s: Stack, n = s.n): string => { const got = out(o.pack, s, n); if (!got) return ''; lay([got]); return `Dropped: ${told(got)}`; };
  /** Leaves one place of your pack here and takes this for it. `from`: what it is taken out of, and what to do with the rest of that. */
  const swapped = (s: Stack, get: () => string): string => { const got = out(o.pack, s, s.n); if (!got) return ''; const said = get(); lay([got]); return `${said}. You left: ${told(got)}`; };
  const offer = (key: string, want: Stack, get: () => string): Offered | null => { const all = swaps(o.pack, want.id, o.held()); return all.length ? { key, list: all.map((s) => ({ say: `leave ${inWords(s)} for ${inWords(want)}`, now: true as const, act: () => swapped(s, get) })) } : null; };
  const pick = (b: Bag): string => { const alone = loose(b), got = take(o.bags, b, o.pack); if (got.length) o.sound(got[0]); o.changed(); return !got.length ? 'Your pack is full' : `Took: ${got.map(told).join(', ')}${b.stacks.length ? `. No room for ${alone ? 'the rest' : b.stacks.map(told).join(', ')}` : ''}`; };
  return {
    drop, lay,
    /** Out of your hand. */
    held: (id: ItemId): string => { const got = pull(o.pack, id, 1); if (!got.length) return ''; lay(got); return `Dropped: ${told(got[0])}`; },
    /** What you look at that lies there: pick it up, or leave something for it. */
    here(): { hint: string; act?: () => string } | Offered | null {
      const at = lookedAt(o.bags.filter((b) => b.spare), o.eye(), o.ahead()); if (!at || !o.clear(at.t - 0.12)) return null;
      const { b } = at, alone = loose(b), name = o.theirs(b), what = alone ? inWords(b.stacks[0]) : name ? `what ${name} left here` : 'what you left here', first = b.stacks.find((s) => o.pack.room(s.id) > 0);
      if (first) return { hint: `${o.key('search')} to pick up ${what}`, act: () => pick(b) };
      return offer(`lies ${b.x.toFixed(2)},${b.z.toFixed(2)}`, prized(b.stacks, o.pack)[0], () => { b.stacks = prized(b.stacks, o.pack); return pick(b); }) ?? { hint: `Your pack is full. No room for ${what}` };
    },
    /** The same for what is still in a place you went through, or on somebody. */
    left: (key: string, stacks: readonly Stack[], keep: (rest: Stack[]) => void): Offered | null => {
      if (!stacks.length || stacks.some((s) => o.pack.room(s.id) > 0)) return null;
      const all = prized(stacks, o.pack); return offer(key, all[0], () => { const got: Stack[] = [], rest = all.flatMap((s) => { const n = o.pack.add({ ...s }); if (n < s.n) got.push({ ...s, n: s.n - n }); return n ? [{ ...s, n }] : []; }); keep(rest); o.changed(); return got.length ? `Took: ${got.map(told).join(', ')}` : 'Your pack is full'; });
    },
  };
}
