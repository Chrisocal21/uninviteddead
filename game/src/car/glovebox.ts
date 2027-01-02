/** The glovebox: four small things, reached from the passenger's door or from either seat. Pure rules. */
import { ITEMS, item, most, told, type ItemId, type Kind, type Pack, type Stack } from '../loot/loot';
import { stayWorn, wornOnes } from '../loot/wear';
import type { Choice } from './bed';
import { boxAhead } from './car';

export const HOLDS = 4;
const SMALL: Kind[] = ['ammo', 'food', 'water', 'medic', 'seeds', 'handgun', 'tool', 'mod'], KNIVES: ItemId[] = ['hunting', 'stone', 'knife'], TOO_LONG: ItemId[] = ['slottedBarrels', 'longHandle'];
export const small = (id: ItemId) => (SMALL.includes(item(id).kind) && !TOO_LONG.includes(id)) || KNIVES.includes(id);
/** Where it is, in the car's own metres. */
export const LID = { lo: { x: -0.76, y: 0.96, z: 0.6 }, hi: { x: -0.26, y: 1.2, z: 0.86 } };
type Point = { x: number; y: number; z: number };
export const lidAhead = (eye: Point, ahead: Point, reach: number) => boxAhead(eye, ahead, reach, LID.lo, LID.hi);

/** Somewhere to keep things loose: how many different ones, and which. */
export type Place = { name: string; on: 'in' | 'on'; holds: number; fits(id: ItemId): boolean };
export const GLOVEBOX: Place = { name: 'the glovebox', on: 'in', holds: HOLDS, fits: small };
/** Puts in what fits. How many did not. */
export function tuck(all: Stack[], { id, n, kept }: Stack, { holds, fits }: Place = GLOVEBOX): number {
  if (!fits(id)) return n;
  for (const s of all) if (s.id === id) { const k = Math.min(n, most(id) - s.n); s.n += k; n -= k; }
  while (n > 0 && all.length < holds) { const k = Math.min(n, most(id)); all.push({ id, n: k, ...(kept ? { kept } : {}) }); n -= k; }
  return n;
}
/** What you could do at it: take each thing out, or put each small thing you carry in. */
export function rummage(all: Stack[], pack: Pack, place: Place = GLOVEBOX): Choice[] {
  const { name, on } = place, into = `${on[0].toUpperCase()}${on.slice(1)} ${name}`;
  return [
    ...all.map((s): Choice => ({ say: `take ${told(s).toLowerCase()} ${on === 'on' ? 'off' : 'from'} ${name}`, act: () => { const got = s.n - pack.add({ ...s }); if (!got) return 'Your pack is full'; s.n -= got; if (!s.n) all.splice(all.indexOf(s), 1); return `Took: ${told({ id: s.id, n: got })}`; } })),
    ...[...new Set(pack.stacks.map((s) => s.id))].filter(place.fits).map((id): Choice => ({ say: `put ${ITEMS[id].name.toLowerCase()} ${on} ${name}`, act: () => { const n = pack.count(id), was = wornOnes(pack, id), k = n - tuck(all, { id, n }, place); if (!k) return `T${name.slice(1)} is full`; stayWorn(all, id, was, k); for (let i = 0; i < k; i++) pack.take(id); return `${into}: ${told({ id, n: k })}`; } })),
  ];
}
/** What is in each when you find it, in the order of `PARKED`. */
export const firstBoxes = (): Stack[][] => [[{ id: 'screwdriver', n: 1 }, { id: 'candy', n: 1 }], [{ id: 'rounds', n: 6 }], [{ id: 'pills', n: 1 }, { id: 'shells', n: 2 }]];
