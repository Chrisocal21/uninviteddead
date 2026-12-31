/** Looking for supplies: near you, or away for some game hours. Pure rules, no drawing. Every item comes out of a real place on the map, and that place is empty afterwards. */
import type { MeleeId } from '../gun/rules';
import type { Pt } from '../land/valley/types';
import type { Goods } from '../loot/shops';
import { ITEMS, SPOTS, eaten, item, type Spot, type ItemId, type Pack, type Stack } from '../loot/loot';

/** `went`, `back`: game hours when they left and when they turn for home. `places`: how many they mean to look through. */
export type Trip = { went: number; back: number; places: number; /** You asked for this, and nothing else. */ want?: Want; /** You are hurt: they are quick about it, and do not come back without. */ rush?: true };
/** What you can ask them to find. `one`: one of it is plenty. */
export const WANTS = {
  rounds: { name: 'Pistol rounds', ids: ['rounds'] }, shells: { name: 'Shotgun shells', ids: ['shells'] }, medicine: { name: 'Medicine', ids: ['bandage', 'pills', 'kit'] }, food: { name: 'Food', ids: ['beans', 'jerky', 'crackers', 'candy'] }, drinks: { name: 'Drinks', ids: ['water', 'soda', 'beer'] },
  build: { name: 'Building materials', ids: ['plank', 'nails', 'scrap', 'cloth', 'parts'] }, meals: { name: 'Food and water', ids: ['beans', 'jerky', 'crackers', 'water', 'soda', 'water'] }, ammo: { name: 'Ammo', ids: ['rounds', 'rounds', 'shells'] },
  hammer: { name: 'A hammer', ids: ['hammer'], one: true }, nails: { name: 'Nails', ids: ['nails'] }, planks: { name: 'Planks', ids: ['plank'] }, seeds: { name: 'Seeds', ids: ['cornSeed', 'carrotSeed', 'potatoSeed', 'tomatoSeed', 'onionSeed', 'lettuceSeed', 'strawberrySeed'] }, parts: { name: 'Truck parts', ids: ['bullbar', 'rambar', 'hoodrack', 'roofrack'], one: true },
} as const satisfies Record<string, { name: string; ids: readonly ItemId[]; one?: boolean }>;
export type Want = keyof typeof WANTS;
export const WANT_IDS = Object.keys(WANTS) as Want[];
/** What you ask for: a kind of thing. The rest of them are from before, and may still be in a save. */
export const KINDS = ['build', 'meals', 'medicine', 'ammo'] as const satisfies readonly Want[];
export const wantOf = (v: unknown): Want | undefined => WANT_IDS.find((w) => w === v);
export const fits = (w: Want, id: ItemId) => (WANTS[w].ids as readonly ItemId[]).includes(id);
/** Could there be any in a place like this? `left`: what is known to be there, once somebody has looked. */
export const couldHold = (w: Want, spot: Spot, left?: readonly Stack[], /** What the place sold. */ goods?: Goods) => (left ? left.some((s) => fits(w, s.id)) : goods && WANTS[w].ids.some((id) => id in goods.of) ? true : goods?.own === 1 ? false : WANTS[w].ids.some((id) => ((SPOTS[spot].only as Record<string, number>)[ITEMS[id].kind] ?? 0) > 0));
/** How likely each place has what they were sent for, when they look for nothing else. */
const LUCK = 0.24;
/** What of it they turn up in a place nobody has looked through, or null. `owed`: they came back without any last time, so this time there is some. */
export function turnedUp(w: Want, owed: boolean, plenty: number, rnd: () => number, /** A tool you have none of: that first. */ short?: ItemId): Stack | null {
  if (short) return { id: short, n: 1 };
  if (!owed && rnd() >= LUCK * plenty) return null;
  const { ids } = WANTS[w], id = ids[Math.min(ids.length - 1, Math.floor(rnd() * ids.length))], [a, b] = item(id).few ?? [1, 2];
  return { id, n: 'one' in WANTS[w] ? 1 : a + Math.floor(rnd() * (b - a + 1)) };
}
/** The most places on one trip, and the least health to go with. They turn round under `TURN`, and a trip never takes them below `LEAST`. */
export const PLACES_A_TRIP = 6, FIT = 50, TURN = 45, LEAST = 20;
/** How likely the dead get at them in each place, and how much it hurts. */
const TROUBLE = 0.12, HARM = 15;
/** How far from them (m) and from you they look when they stay near, and how long a place takes (s). */
export const NEAR = 18, TETHER = 30, /** They leave their own kills alone when you are further off than this (m). */ SPOILS = 16, SEARCH = 2.2;

/** `farthest`: how far off the last place is (m). An hour of the game is a minute of yours. */
export const plan = (now: number, places: number, farthest: number, want?: Want, rush = false): Trip => ({ went: now, back: now + (rush ? Math.min(2, 0.6 + farthest / 240) : Math.min(5, 1.5 + farthest / 120)), places, ...(want ? { want } : {}), ...(rush ? { rush } : {}) });
/** Called back early: only the places they had time for. */
export const cutShort = (t: Trip, now: number): Trip => (now >= t.back ? t : { ...t, back: Math.max(t.went, now), places: Math.floor(t.places * Math.max(0, (now - t.went) / (t.back - t.went || 1))) });
/** What a trip did to them, place by place: their health after, and how many places they got to. */
export function dangers(health: number, places: number, rnd: () => number): { health: number; seen: number } {
  let seen = 0;
  while (seen < places && health >= TURN) { seen++; if (rnd() < TROUBLE) health = Math.max(LEAST, health - HARM); }
  return { health, seen };
}
export function tripOf(v: unknown): Trip | null {
  const { went, back, places, want, rush } = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  if (![went, back, places].every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0)) return null;
  return { went: went as number, back: Math.min(back as number, (went as number) + 5), places: Math.min(PLACES_A_TRIP, Math.floor(places as number)), ...(wantOf(want) ? { want: wantOf(want) } : {}), ...(rush === true ? { rush } : {}) };
}

/** What they do not need for themself. They keep the blade they fight with, two things for a wound and two to eat or drink. */
export function extra(stacks: Stack[], weapon: MeleeId): Stack[] {
  let blade = 1, medic = 2, meals = 2; const out: Stack[] = [];
  for (const { id, n } of stacks) {
    let keeps = 0;
    if (id === weapon) blade -= keeps = Math.min(n, blade); else if (ITEMS[id].kind === 'medic') medic -= keeps = Math.min(n, medic); else if (eaten(id)) meals -= keeps = Math.min(n, meals);
    if (n > keeps) { const had = out.find((s) => s.id === id); if (had) had.n += n - keeps; else out.push({ id, n: n - keeps }); }
  }
  return out;
}
/** Gives you all of that, as far as it fits. What went. */
export function giveOver(from: Pack, to: Pack, weapon: MeleeId): Stack[] {
  return extra(from.stacks, weapon).flatMap(({ id, n }) => { const went = n - to.add({ id, n }); for (let i = 0; i < went; i++) from.take(id); return went ? [{ id, n: went }] : []; });
}
/** The same things in one line each. */
export function sum(all: Stack[]): Stack[] { const n = new Map<ItemId, number>(); for (const s of all) n.set(s.id, (n.get(s.id) ?? 0) + s.n); return [...n].map(([id, k]) => ({ id, n: k })); }

/** A spot to go by on the way from `a` to `b`, when there is something in between: round a car, or through an open door. Null: none that they can see. */
export function goBy(a: Pt, b: Pt, clear: (a: Pt, b: Pt) => boolean): Pt | null {
  let best: Pt | null = null, least = Infinity;
  for (const from of [a, b]) for (const r of [1.5, 3, 5]) for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2, p = { x: from.x + Math.cos(t) * r, z: from.z + Math.sin(t) * r }, d = Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(p.x - b.x, p.z - b.z);
    if (d < least && clear(a, p) && clear(p, b)) { best = p; least = d; }
  }
  return best;
}

/** The nearest few places to go to, leaving alone the ones beside you. */
export function pickPlaces<T extends { at: Pt }>(all: T[], from: Pt, you: Pt, many: number, apart = 20): T[] {
  const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
  return all.filter((p) => far(p.at, you) > apart).sort((a, b) => far(a.at, from) - far(b.at, from)).slice(0, many);
}
