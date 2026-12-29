/**
 * The parts you bolt on to a vehicle, with nothing about how they look. Every part is an item: carried in your pack, put in its slot, and taken off again. The slots are the same
 * for every vehicle. Pure rules. What they weigh is in `loot.ts` with everything else.
 */
import { ITEMS, pounds, type ItemId, type Pack, type Stack } from '../loot/loot';
import { weighs, type Game } from './bed';

export const SLOTS = ['front', 'hood', 'roof'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_NAMES: Record<Slot, string> = { front: 'Front', hood: 'Hood', roof: 'Roof' };
export type PartId = 'bullbar' | 'rambar' | 'hoodrack' | 'roofrack';
/** `soft`: how much less hitting somebody slows you, 0 to 1. `tough`: how much harder a crash has to be before it hurts you (m/s). `does`: said on the menu. */
type Part = { slot: Slot; does: string; soft?: number; tough?: number };
export const PARTS: Record<PartId, Part> = {
  bullbar: { slot: 'front', does: 'Hitting the dead slows you half as much.', soft: 0.5, tough: 1.5 },
  rambar: { slot: 'front', does: 'Hitting the dead hardly slows you, and crashes hurt you less.', soft: 0.8, tough: 4 },
  hoodrack: { slot: 'hood', does: 'Carries one whole animal, so the bed stays free.' },
  roofrack: { slot: 'roof', does: 'Holds six kinds of things.' },
};
export const PART_IDS = Object.keys(PARTS) as PartId[];
export const isPart = (id: unknown): id is PartId => PART_IDS.includes(id as PartId);
export type Fitted = Partial<Record<Slot, PartId>>;
/** A vehicle, as far as its parts go: what is on it, what is on the roof rack, and the animal on the hood rack. */
export type Rig = { parts: Fitted; roof: Stack[]; hood: Game | null };

/** How many different things the roof rack holds. */
export const RACK = 6;
export const soft = (f: Fitted) => 1 - ((f.front && PARTS[f.front].soft) || 0);
export const tough = (f: Fitted) => (f.front && PARTS[f.front].tough) || 0;
/** What the parts and everything on them weigh (lb). It slows the truck, but does not count against what the bed carries. */
export const extra = (r: Rig) => pounds(Object.values(r.parts).map((id) => ({ id, n: 1 }))) + pounds(r.roof) + (r.hood ? weighs({ game: r.hood }) : 0);

/** What could go in a slot: nothing, what is there, and what you carry. */
export const options = (r: Rig, slot: Slot, pack: Pack): (PartId | null)[] => [null, ...PART_IDS.filter((id) => PARTS[id].slot === slot && (r.parts[slot] === id || pack.count(id) > 0))];
/** Puts a part on, or takes the one there off (null). What was on goes in your pack. `ok`: whether anything changed. */
export function fit(r: Rig, slot: Slot, id: PartId | null, pack: Pack): { ok: boolean; say: string } {
  const was = r.parts[slot], no = (say: string) => ({ ok: false, say });
  if (id === (was ?? null)) return no('');
  if (id && (PARTS[id].slot !== slot || !pack.count(id))) return no('You do not have that part');
  if (slot === 'roof' && r.roof.length) return no('Empty the roof rack first');
  if (slot === 'hood' && r.hood) return no('Take the animal off the hood first');
  if (!id && was && !pack.room(was)) return no('Your pack is full');
  if (id) pack.take(id); // first, so its place is free for the old one
  if (was) pack.add({ id: was, n: 1 });
  if (id) r.parts[slot] = id; else delete r.parts[slot];
  return { ok: true, say: id ? `Fitted: ${ITEMS[id].name}` : `Taken off: ${ITEMS[was!].name}` };
}

/** The menu: which slot you are at, and which part you are trying in it. */
export class Fitting {
  at = 0; private shown: PartId | null;
  constructor(readonly rig: Rig, private pack: Pack) { this.shown = rig.parts[this.slot] ?? null; }
  get slot(): Slot { return SLOTS[this.at]; }
  get trying() { return this.shown; }
  get changed() { return this.shown !== (this.rig.parts[this.slot] ?? null); }
  /** How the vehicle would look with it on. */
  get preview(): Fitted { const f = { ...this.rig.parts }; if (this.shown) f[this.slot] = this.shown; else delete f[this.slot]; return f; }
  /** To another slot. What you were trying there is put away. */
  move(by: number) { this.at = (this.at + by + SLOTS.length) % SLOTS.length; this.shown = this.rig.parts[this.slot] ?? null; }
  turn(by: number) { const all = options(this.rig, this.slot, this.pack); this.shown = all[(all.indexOf(this.shown) + by + all.length) % all.length]; }
  apply() { const did = fit(this.rig, this.slot, this.shown, this.pack); if (!did.ok) this.shown = this.rig.parts[this.slot] ?? null; return did; }
}

/** What is on each of them when you find it, in the order of `PARKED`: a bare one by the road out of town, one that went hunting, and one off a farm. */
export const firstParts = (): Fitted[] => [{}, { hood: 'hoodrack', roof: 'roofrack' }, { front: 'bullbar' }];
/** From a save. A slot that makes no sense is empty. */
export const partsOf = (v: unknown): Fitted => Object.fromEntries(SLOTS.flatMap((s) => { const id = (v as Record<string, ItemId> | null)?.[s]; return isPart(id) && PARTS[id].slot === s ? [[s, id]] : []; }));
