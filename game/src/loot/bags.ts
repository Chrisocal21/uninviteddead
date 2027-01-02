/**
 * What you carry things in (docs/TWO_LANES.md, lane 2): your pockets, and up to three bags, each with a space of its own. Pure rules, no page.
 * The pack stays one list (`Pack`), so whoever counts, spends or finds something does not have to know where it is. Only each thing says which space it lies in (`Stack.in`).
 */
import { ITEMS, Pack, hung, most, placesIn, pocketed, type ItemId, type Stack } from './loot';

export type BagId = 'satchel' | 'daypack' | 'schoolpack' | 'hikingpack' | 'militarypack' | 'duffel';
/** Where on you a bag goes. */
export type Strap = 'satchel' | 'back' | 'duffel';
export type Space = 'pockets' | Strap;
/** `busy`: it takes a hand to carry. */
export const BAGS: Record<BagId, { name: string; places: number; on: Strap; busy?: true }> = {
  satchel: { name: 'Satchel', places: 6, on: 'satchel' }, daypack: { name: 'Day pack', places: 12, on: 'back' }, schoolpack: { name: 'School backpack', places: 18, on: 'back' },
  hikingpack: { name: 'Hiking pack', places: 24, on: 'back' }, /** Nobody finds one yet: where it lies is Chris's to say. */ militarypack: { name: 'Military pack', places: 30, on: 'back' }, duffel: { name: 'Duffel bag', places: 18, on: 'duffel', busy: true },
};
export const BAG_IDS = Object.keys(BAGS) as BagId[], STRAPS = ['back', 'satchel', 'duffel'] as const satisfies readonly Strap[];
/** Filled in this order: what you pick up goes on your back first, and in your pockets last. */
const FIRST: readonly Space[] = ['back', 'satchel', 'duffel', 'pockets'];
/** What you can put on, where, and how many pockets it has. */
export const SLOTS = { head: 'Head', mask: 'Mask', glasses: 'Glasses', gloves: 'Gloves', shirt: 'Shirt', pants: 'Pants', shoes: 'Shoes' } as const;
export type Slot = keyof typeof SLOTS;
export const WEARS: Partial<Record<ItemId, { slot: Slot; pockets?: number }>> = { cap: { slot: 'head' }, gloves: { slot: 'gloves' }, shirt: { slot: 'shirt', pockets: 1 }, jacket: { slot: 'shirt', pockets: 2 }, jeans: { slot: 'pants', pockets: 1 }, boots: { slot: 'shoes' } };
export const POCKETS = 3;
export type Worn = { bags: Partial<Record<Strap, BagId>>; clothes: Partial<Record<Slot, ItemId>> };
/** How everybody starts. */
export const START: Worn = { bags: { back: 'daypack' }, clothes: { shirt: 'shirt', pants: 'jeans', shoes: 'boots' } };
/** A bag with what is in it, off your back: on the ground, or whole in a truck. */
export type Loaded = { bag: BagId; stacks: Stack[] };
export type Part = { space: Space; bag: BagId | null; name: string; places: number; stacks: Stack[] };

const free = (s: Stack) => pocketed(s.id) || hung(s.id);
/** The pack you carry, in its spaces. */
export class Kit extends Pack {
  worn: Worn; private more = 0;
  constructor(worn: Worn = START, /** Places you have earned. They are on your back. */ more = 0) { super(0); this.worn = { bags: { ...worn.bags }, clothes: { ...worn.clothes } }; this.more = more; this.fit(); }
  get earned() { return this.more; }
  set earned(n: number) { this.more = n; this.fit(); }
  /** How many places there are in this one. */
  size(space: Space): number {
    if (space === 'pockets') return POCKETS + Object.values(this.worn.clothes).reduce((n, id) => n + (WEARS[id]?.pockets ?? 0), 0) + (this.worn.bags.back ? 0 : this.more);
    const b = this.worn.bags[space]; return b ? BAGS[b].places + (space === 'back' ? this.more : 0) : 0;
  }
  of(space: Space): Stack[] { return this.stacks.filter((s) => (s.in ?? 'pockets') === space); }
  left(space: Space): number { return this.size(space) - placesIn(this.of(space)); }
  /** What there is to show: your pockets, and each bag you have. One you have not found is not in it. */
  parts(): Part[] { return (['pockets', ...STRAPS] as const).filter((s) => s === 'pockets' || this.worn.bags[s]).map((space) => { const b = space === 'pockets' ? null : this.worn.bags[space]!; return { space, bag: b, name: b ? BAGS[b].name : 'Pockets', places: this.size(space), stacks: this.of(space) }; }); }
  /** A hand is taken by a bag. */
  get busy(): boolean { return Object.values(this.worn.bags).some((b) => BAGS[b].busy); }

  /** Everything lies somewhere. What has no place yet, or one that is gone, goes where there is room. More than there is room for stays in the pockets: nothing is lost. */
  private fit() {
    this.places = (['pockets', ...STRAPS] as const).reduce((n, s) => n + this.size(s), 0);
    for (const s of this.stacks) if (s.in && s.in !== 'pockets' && !this.worn.bags[s.in]) delete s.in;
    for (const s of this.stacks) if (!s.in) { const to = FIRST.find((f) => f !== 'pockets' && (free(s) ? this.size(f) > 0 : this.left(f) > 0)); s.in = to ?? 'pockets'; }
  }
  override add(s: Stack): number { const left = super.add(s); this.fit(); return left; }
  override load(all: readonly Stack[]) { for (const s of all) this.stacks.push({ ...s }); this.fit(); }

  /** Moves a thing to another space, on to `onto` if that is given: on to the same it is put together, and with something else it changes places. False if there is no room. */
  move(s: Stack, to: Space, onto: Stack | null = null): boolean {
    if (!this.stacks.includes(s) || this.size(to) <= 0) return false; const from = s.in ?? 'pockets';
    if (onto && onto !== s && this.stacks.includes(onto)) {
      if (onto.id === s.id && onto.mix === s.mix && onto.n < most(s.id)) { const k = Math.min(s.n, most(s.id) - onto.n); if (s.by !== undefined && onto.by !== undefined) onto.by = (onto.by * onto.n + s.by * k) / (onto.n + k); onto.n += k; s.n -= k; if (!s.n) this.stacks.splice(this.stacks.indexOf(s), 1); return true; }
      const a = this.stacks.indexOf(s), b = this.stacks.indexOf(onto); this.stacks[a] = onto; this.stacks[b] = s; onto.in = from; s.in = to; return true;
    }
    if (from === to) return true; if (!free(s) && this.left(to) <= 0) return false;
    s.in = to; this.stacks.splice(this.stacks.indexOf(s), 1); this.stacks.push(s); return true;
  }
  /** Takes a bag off, with everything in it. Null: there is none. */
  off(at: Strap): Loaded | null {
    const bag = this.worn.bags[at]; if (!bag) return null; const stacks = this.of(at); for (const s of stacks) { this.stacks.splice(this.stacks.indexOf(s), 1); delete s.in; }
    delete this.worn.bags[at]; this.fit(); return { bag, stacks };
  }
  /** Puts one on. Was there one already, everything in it moves over, and the old one comes back with what did not fit; if the new one had something in it, that stays in as far as there is room. */
  on(l: Loaded): Loaded | null {
    const at = BAGS[l.bag].on, old = this.off(at); this.worn.bags[at] = l.bag; this.fit(); const over: Stack[] = [];
    const put = (s: Stack) => { if (!free(s) && this.left(at) <= 0) { over.push(s); return; } s.in = at; this.stacks.push(s); };
    for (const s of l.stacks) put(s); for (const s of old?.stacks ?? []) put(s); // what the new one held was in there first
    if (old) return { bag: old.bag, stacks: over }; for (const s of over) { this.stacks.push(s); } this.fit(); return null;
  }
  /** Puts on what lies in the pack, and what you had on there goes where it lay. False: you cannot wear it. */
  wear(s: Stack): boolean {
    const w = WEARS[s.id]; if (!w || !this.stacks.includes(s)) return false; const had = this.worn.clothes[w.slot], where = s.in; if (--s.n <= 0) this.stacks.splice(this.stacks.indexOf(s), 1);
    this.worn.clothes[w.slot] = s.id; if (had) this.stacks.push({ id: had, n: 1, in: where }); this.fit(); return true;
  }
  /** Takes off what you have on there, and into the pack. False if there is nothing or no room for it. */
  strip(slot: Slot): boolean { const id = this.worn.clothes[slot]; if (!id) return false; delete this.worn.clothes[slot]; this.fit(); if (placesIn(this.stacks) >= this.places) { this.worn.clothes[slot] = id; this.fit(); return false; } this.add({ id, n: 1 }); return true; }
}
const isBag = (v: unknown): v is BagId => typeof v === 'string' && Object.hasOwn(BAGS, v);
/** From a save. One from before there were bags gets a pack that holds all it had (`had`: places used). */
export function wornOf(v: unknown, had = 0): Worn {
  if (!v || typeof v !== 'object') return { bags: { back: had <= BAGS.daypack.places ? 'daypack' : had <= BAGS.schoolpack.places ? 'schoolpack' : 'hikingpack' }, clothes: { ...START.clothes } };
  const { bags, clothes } = v as { bags?: Record<string, unknown>; clothes?: Record<string, unknown> }, out: Worn = { bags: {}, clothes: {} };
  for (const s of STRAPS) { const b = bags?.[s]; if (isBag(b) && BAGS[b].on === s) out.bags[s] = b; } for (const s of Object.keys(SLOTS) as Slot[]) { const id = clothes?.[s]; if (typeof id === 'string' && Object.hasOwn(ITEMS, id) && WEARS[id as ItemId]?.slot === s) out.clothes[s] = id as ItemId; }
  return out;
}
export const spaceOf = (v: unknown): Space | undefined => (v === 'pockets' || (STRAPS as readonly unknown[]).includes(v) ? (v as Space) : undefined);
