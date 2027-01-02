/** The drying rack: hang it up, let the hours go by, and take it off. Faster beside a burning fire, and not at all while it rains on it. Pure rules, no drawing (`dryRackView.ts` draws it). */
import type { Placed } from '../build/furnish';
import { ITEMS, type ItemId, type Pack } from '../loot/loot';
import { DRIED, DRYING, PIECES } from './numbers';

/** What dries, what it is afterwards, and how many hours that takes. */
export const DRIES = {
  raw: { to: 'dried', hours: 8 }, cooked: { to: 'dried', hours: 5 }, fish: { to: 'driedFish', hours: 8 }, hide: { to: 'rawhide', hours: 24 }, nettle: { to: 'herbs', hours: 10 }, yarrow: { to: 'herbs', hours: 10 }, wetRags: { to: 'bandage', hours: 3 }, branch: { to: 'drywood', hours: 6 },
  leg: { to: 'dried', hours: PIECES.leg.dries, n: PIECES.leg.dried }, ribs: { to: 'dried', hours: PIECES.ribs.dries }, rabbit: { to: 'dried', hours: PIECES.rabbit.dries }, pelt: { to: 'dryPelt', hours: PIECES.pelt.dries },
  carrot: { to: 'dryVeg', hours: DRIED.veg }, onion: { to: 'dryVeg', hours: DRIED.veg }, potato: { to: 'dryVeg', hours: DRIED.veg }, tomato: { to: 'dryVeg', hours: DRIED.veg }, oyster: { to: 'dryVeg', hours: DRIED.veg }, berries: { to: 'dryBerries', hours: DRIED.berries }, huckle: { to: 'dryBerries', hours: DRIED.berries }, strawberry: { to: 'dryBerries', hours: DRIED.berries }, corn: { to: 'dryCorn', hours: DRIED.corn }, salted: { to: 'saltJerky', hours: DRIED.salted }, sausage: { to: 'drySausage', hours: DRIED.sausage },
} as const satisfies Partial<Record<ItemId, { to: ItemId; hours: number; /** How many it makes, if not one. */ n?: number }>>;
export type Dries = keyof typeof DRIES;
export const DRY_IDS = Object.keys(DRIES) as Dries[];
export const isDries = (id: unknown): id is Dries => typeof id === 'string' && Object.hasOwn(DRIES, id);
/** How many dried ones one of these makes. */
export const dryN = (id: Dries): number => (DRIES[id] as { n?: number }).n ?? 1;
/** One thing on a hook, and for how many hours it has dried. */
export type Hung = { id: Dries; h: number };
type Rack = Pick<Placed, 'dry'>;

export const roomOnRack = (r: Rack) => DRYING.hooks - (r.dry?.length ?? 0);
export const isDone = (h: Hung) => h.h >= DRIES[h.id].hours - 1e-6;
/** Hangs up as many as there are, and as fit. How many that were. */
export function hang(r: Rack, id: Dries, p: Pick<Pack, 'take' | 'count'>): number { const n = Math.min(roomOnRack(r), p.count(id)); let k = 0; for (; k < n && p.take(id); k++) (r.dry ??= []).push({ id, h: 0 }); return k; }
/** `fire`: one burns beside it. `rain`: it rains on it. */
export function dries(r: Rack, hours: number, o: { fire?: boolean; rain?: boolean } = {}) { if (!r.dry || hours <= 0 || (o.rain && !o.fire)) return; for (const h of r.dry) h.h = Math.min(DRIES[h.id].hours, h.h + hours * (o.fire ? DRYING.fire : 1)); }
/** Takes off what is done, or all of it as it is. What there is no room for stays up. What came down. */
export function takeDown(r: Rack, p: Pack, all = false): { id: ItemId; n: number }[] {
  const got = new Map<ItemId, number>(); r.dry = (r.dry ?? []).filter((h) => { const done = isDone(h); if (!done && !all) return true; const id = done ? DRIES[h.id].to : h.id, n = done ? dryN(h.id) : 1; if (p.room(id) < n) return true; p.add({ id, n }); got.set(id, (got.get(id) ?? 0) + n); return false; });
  if (!r.dry.length) delete r.dry; return [...got].map(([id, n]) => ({ id, n }));
}
/** Hours until the next one is done, and null if nothing hangs there or all of it is. */
export const nextIn = (r: Rack): number | null => { const left = (r.dry ?? []).filter((h) => !isDone(h)).map((h) => DRIES[h.id].hours - h.h); return left.length ? Math.min(...left) : null; };
export const readyOn = (r: Rack) => (r.dry ?? []).filter(isDone).length;
/** What a look at it tells you. */
export function rackText(r: Rack, fire: boolean): string {
  const n = r.dry?.length ?? 0, left = nextIn(r), ready = readyOn(r); if (!n) return 'Nothing hangs on it. Meat raw or cooked, whole legs, ribs and rabbits, fish, hides and pelts, vegetables, berries, corn, nettles, boiled rags and branches dry here';
  const hours = left === null ? 0 : Math.max(1, Math.round(left / (fire ? DRYING.fire : 1))); return `${n} of ${DRYING.hooks} hooks${ready ? `. ${ready} dry` : ''}${left === null ? '' : `. The next in about ${hours} hour${hours > 1 ? 's' : ''}${fire ? '' : ', and twice as fast beside a fire'}`}`;
}
/** Out of a save or from the other player, and only what makes sense. */
export const hungOf = (v: unknown): Hung[] => (Array.isArray(v) ? v : []).slice(0, DRYING.hooks).flatMap((q: unknown): Hung[] => { const [id, h] = Array.isArray(q) ? q : []; return isDries(id) && typeof h === 'number' && Number.isFinite(h) ? [{ id, h: Math.max(0, Math.min(DRIES[id].hours, h)) }] : []; });
export const hungRow = (d: readonly Hung[] | undefined, fine = 1): [string, number][] => (d ?? []).map((h) => [h.id, Math.floor(h.h * fine + 1e-6) / fine]);
/** What they call it on the hint. */
export const hangSays = (id: Dries, n: number) => `hang up ${n > 1 ? `${n} ` : 'the '}${ITEMS[id].name.toLowerCase()}`;
