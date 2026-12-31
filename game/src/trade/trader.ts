/** The old woman with the barge: when she is at the landing, what she has, what she gives for yours, and what she remembers of you. Pure rules, no page and no drawing; `worth.ts` has the values. */
import { mulberry32 } from '../land/util/rng';
import { isBig } from '../life/raid';
import type { ItemId, Pack, Stack } from '../loot/loot';
import { KEPT, SHORT, WARES, asks, lotOf, wants, type Ware } from './worth';

/** She comes on this day for the first time and then every so many days, in the morning, and casts off in the evening: earlier when the big night is near (hours). */
export const FIRST = 3, EVERY = 4, COMES = 7, GOES = 19, EARLY = 15;
export type Visit = { n: number; day: number; from: number; till: number };
export const visit = (n: number): Visit => { const day = FIRST + EVERY * n, at = (day - 1) * 24; return { n, day, from: at + COMES, till: at + (isBig(day) ? EARLY : GOES) }; };
/** The one that is on now, or the next. */
export function visitAt(hours: number): Visit { let n = Math.max(0, Math.floor((hours / 24 + 1 - FIRST) / EVERY)); while (visit(n).till <= hours) n++; return visit(n); }
export const isHere = (hours: number) => { const v = visitAt(hours); return hours >= v.from && hours < v.till; };

/** What she gives for your things, as a part of what she asks for the same: by how well she knows you. Never more than `MOST`, whatever else counts. */
export const SHARE = [0.5, 0.6, 0.7, 0.8] as const, MOST = 0.95;
/** What she is short of counts this much more, for the first so many lots. */
const NEEDED = 1.5; export const NEED = 4;
/** Each more of the same is worth less to her, and after the last she has enough until she comes again (lots). */
const FULL = 3, LESS = 6, ENOUGH = 10;
/** How many points each step takes. A day you traded on is one, and a day you brought what she was short of one more. */
const STEPS = [0, 2, 5, 9] as const; const KINDS = [6, 9, 12, 14] as const;
export const STEP_NAMES = ['stranger', 'known', 'regular', 'friend'] as const;

type Count = Partial<Record<ItemId, number>>;
/** All she remembers, and all that is kept. `n`: the visit it is about. */
export type Deal = {
  n: number; /** Points before this visit. */ points: number; /** What went from her deck, and what she got from you, this time. */ sold: Count; got: Count;
  /** She keeps something for you this time. */ kept?: true; /** What you brought last time that she was short of. */ brought?: ItemId; /** The last time you traded. */ last?: number; /** You fired a gun beside her: she cast off, and will bring it up. */ shot?: number;
};
export const stranger = (): Deal => ({ n: 0, points: 0, sold: {}, got: {} });
export const stepAt = (points: number) => STEPS.filter((p) => points >= p).length - 1;
export const traded = (d: Deal) => Object.values(d.got).some((n) => n! > 0);
/** The two things she is short of on that visit, never the same two in a row. */
export function shortOf(n: number): [ItemId, ItemId] { const k = SHORT.length, a = Math.floor(mulberry32(n * 7919 + 13)() * 3) + n * 4; return [SHORT[a % k], SHORT[(a + 2 + (n % 3)) % k]]; }
/** What you brought of it, as the first that is enough. */
const filled = (d: Deal) => shortOf(d.n).find((id) => (d.got[id] ?? 0) >= Math.ceil(NEED / 2) * lotOf(id));
/** She has come again since: what was then becomes what she remembers. */
export function meet(d: Deal, n: number): Deal {
  if (n <= d.n) return d; const did = traded(d), need = did ? filled(d) : undefined;
  return { n, points: d.points + Number(did) + Number(!!need), sold: {}, got: {}, ...(need && n === d.n + 1 ? { kept: true as const, brought: need } : {}), ...(did ? { last: d.n } : d.last !== undefined ? { last: d.last } : {}), ...(d.shot !== undefined && n - d.shot < 3 ? { shot: d.shot } : {}) };
}

/** All she came with, the same for everybody: it goes by the visit and how well she knows you. */
export function cargo(d: Deal): Stack[] {
  const step = stepAt(d.points), rnd = mulberry32(d.n * 104729 + 71), of = WARES.map((w) => ({ w, luck: rnd(), many: w.few[0] + Math.floor(rnd() * (w.few[1] - w.few[0] + 1)) })).sort((a, b) => a.luck - b.luck), may = of.filter(({ w }) => w.step <= step);
  const sure = (['medicine', 'seeds'] as const).map((s) => may.find(({ w }) => w.sure === s)!), rest = may.filter((k) => !sure.includes(k)), best = rest.filter(({ w }) => w.step === step && step > 0).slice(0, 2), all = [...new Set([...sure, ...best, ...rest])].slice(0, KINDS[step]);
  const order = (w: Ware) => WARES.indexOf(w), out = all.sort((a, b) => order(a.w) - order(b.w)).map(({ w, many }) => ({ id: w.id as ItemId, n: many })), extra = d.kept ? KEPT[Math.floor(rnd() * Math.min(KEPT.length, 3 + step))] : null;
  if (extra) { const had = out.find((s) => s.id === extra); if (had) had.n++; else out.push({ id: extra, n: 1 }); } return out;
}
/** What is left of it. */
export const onDeck = (d: Deal): Stack[] => cargo(d).map((s) => ({ id: s.id, n: s.n - (d.sold[s.id] ?? 0) })).filter((s) => s.n > 0);
/** What she gives for the `k`th one of a thing you bring this time (0 is the first). */
export function gives(d: Deal, id: ItemId, k: number): number {
  if (!wants(id)) return 0; const lots = k / lotOf(id), much = lots < FULL ? 1 : lots < LESS ? 0.75 : lots < ENOUGH ? 0.5 : 0, short = shortOf(d.n).includes(id) && lots < NEED ? NEEDED : 1;
  return Math.min(MOST, SHARE[stepAt(d.points)] * short) * much * asks(id);
}
export const givesFor = (d: Deal, id: ItemId, n: number): number => { const had = d.got[id] ?? 0; let sum = 0; for (let i = 0; i < n; i++) sum += gives(d, id, had + i); return sum; };

export type Swap = { give: Stack; get: Stack };
const EPS = 1e-9;
/** She takes it. */
export const fair = (d: Deal, { give, get }: Swap) => give.n > 0 && get.n > 0 && give.id !== get.id && (onDeck(d).find((s) => s.id === get.id)?.n ?? 0) >= get.n && givesFor(d, give.id, give.n) + EPS >= get.n * asks(get.id);
/** Fair swaps for this out of what you carry, the closest first: of each of your things as few as will do. When one of yours is worth more, you get more of hers. */
export function swapsFor(d: Deal, pack: Pack, want: ItemId, most = 5): Swap[] {
  const left = onDeck(d).find((s) => s.id === want)?.n ?? 0, lot = Math.min(left, lotOf(want)); if (!left) return [];
  const short = shortOf(d.n), out = [...new Set(pack.stacks.map((s) => s.id))].filter((id) => id !== want && wants(id)).flatMap((id) => {
    const have = pack.count(id), ask = lot * asks(want); let n = 0, sum = 0; while (sum + EPS < ask && n < have) { const k = gives(d, id, (d.got[id] ?? 0) + n); if (!k) break; sum += k; n++; } if (sum + EPS < ask) return [];
    const many = Math.max(lot, Math.min(left, Math.floor((sum + EPS) / asks(want)))); return [{ swap: { give: { id, n }, get: { id: want, n: many } }, over: sum - many * asks(want), of: short.includes(id) ? 0 : 1 }];
  });
  return out.sort((a, b) => a.of - b.of || a.over - b.over).slice(0, most).map((o) => o.swap);
}
/** Done, in your pack and in what she remembers. Not if it is not fair any more, or if what you get does not fit: then nothing changes hands. */
export function swap(d: Deal, pack: Pack, s: Swap): 'done' | 'no' | 'full' {
  if (!fair(d, s) || pack.count(s.give.id) < s.give.n) return 'no';
  const was = pack.stacks.map((k) => ({ ...k })); pack.spend(s.give.id, s.give.n);
  if (pack.add({ id: s.get.id, n: s.get.n }) > 0) { pack.stacks.splice(0, pack.stacks.length, ...was); return 'full'; }
  d.got[s.give.id] = (d.got[s.give.id] ?? 0) + s.give.n; d.sold[s.get.id] = (d.sold[s.get.id] ?? 0) + s.get.n; return 'done';
}
/** A gun goes off beside her: she is gone for this time, and it costs you a point. */
export function scared(d: Deal) { if (d.shot === d.n) return; d.shot = d.n; d.points = Math.max(0, d.points - 1); }
/** She will not be there for you any more this time. */
export const castOff = (d: Deal) => d.shot === d.n;
