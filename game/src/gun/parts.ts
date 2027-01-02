/** Weapon parts: what goes where, what each does for better and for worse, and how it is made. Pure rules, no drawing (`partsView.ts` draws them). `GUNS` and `MELEE` stay as they were made: ask a `Rack` for a weapon with its parts on. */
import { canCraft, craft, lacks, type Recipe } from '../camp/craft';
import { ITEMS, ITEM_IDS, type ItemId, type Pack, type Stack } from '../loot/loot';
import { HEARD } from '../zombie/mind';
import { BASH, GUNS, HELD_IDS, MELEE, SWAP, isGun, type GunId, type GunStats, type HeldId, type MeleeId, type Numbers, type Swing } from './rules';

/** Every item that goes on a weapon. */
export type ModId = { [K in ItemId]: (typeof ITEMS)[K]['kind'] extends 'mod' ? K : never }[ItemId];
export const MOD_IDS = ITEM_IDS.filter((i) => ITEMS[i].kind === 'mod') as ModId[];
export const isMod = (id: unknown): id is ModId => MOD_IDS.includes(id as ModId);

export const SLOT_NAMES = { sight: 'Sight', muzzle: 'Muzzle', under: 'Under the barrel', magazine: 'Magazine', grip: 'Grip', barrels: 'Barrel', forend: 'Forend', stock: 'Stock', shells: 'Shells', handle: 'Handle', edge: 'Edge', finish: 'Finish' } as const;
export type Slot = keyof typeof SLOT_NAMES;
const BLADE: readonly Slot[] = ['handle', 'edge', 'finish'];
/** The sawed-off is a throwaway gun: cloth round the grip and a finish, and that is all it ever takes. The pump is the shotgun that takes parts. The rifle takes a pad on its stock and a finish, until it gets parts of its own. */
export const SLOTS: Record<HeldId, readonly Slot[]> = { pistol: ['sight', 'muzzle', 'under', 'magazine', 'grip', 'finish'], shotgun: ['grip', 'finish'], pump: ['sight', 'barrels', 'forend', 'stock', 'shells', 'finish'], rifle: ['stock', 'finish'], hunting: BLADE, stone: BLADE, hatchet: BLADE, /** Nothing was made to go on these. */ fireaxe: [], stoneaxe: [], pickaxe: [] };
/** What is on one weapon. */
export type On = Partial<Record<Slot, ModId>>;
export type Fitted = Partial<Record<HeldId, On>>;

/**
 * What a part changes, each as a factor on what the weapon had. `kick`: how far it jumps. `climb`: how much of that stays, on top of `kick`. `sway`: how much it moves at your eye. `hip`: how far shots stray from the hip.
 * `aim`: how long it takes to your eye. `rounds`: how many it holds. `heard`: how far off the dead hear it. `swap`: how long until you can use it. `swing`: how long a swing takes.
 */
export type Factor = 'kick' | 'climb' | 'sway' | 'hip' | 'aim' | 'reload' | 'rounds' | 'spread' | 'range' | 'heard' | 'flash' | 'swap' | 'damage' | 'swing' | 'reach' | 'push';
export type Part = {
  slots: readonly Slot[]; /** Only these weapons, where the place alone does not say it. */ only?: readonly HeldId[]; does: Partial<Record<Factor, number>>; about: string;
  /** What it is called on the weapon, where that is something else than in your pack. */ on?: string; /** It is a tin or a tool: it stays in your pack and does every weapon. */ stays?: true;
  /** It lights the way, so the flashlight is not in your left hand. */ lamp?: true; /** Goes on and comes off at a workbench or a table. */ bench?: true;
};
const GUNS_AND_STEEL: readonly HeldId[] = ['pistol', 'shotgun', 'pump', 'rifle', 'hunting', 'hatchet'];
/** Numbers are chosen so that no part is simply best, and so that no mix of them breaks a weapon (`gunparts.test.ts` tries every mix). */
export const PARTS: Record<ModId, Part> = {
  dotSight: { slots: ['sight'], does: { aim: 0.82, sway: 0.8, swap: 1.15 }, about: 'A red dot in a little window. Put it on them and shoot.' },
  whiteSight: { slots: ['sight'], does: { aim: 0.88, range: 0.85 }, about: 'A new front sight, painted white. Quick to find, and too fat for far off.' },
  muffler: { slots: ['muzzle'], does: { heard: 0.35, flash: 0.12, kick: 0.92, range: 0.75, aim: 1.22, swap: 1.3 }, about: 'Scrap, cloth and tape. It is ugly and long, and far fewer of them hear you.' },
  brake: { slots: ['muzzle'], does: { kick: 0.72, climb: 0.65, heard: 1.25, flash: 1.6, swap: 1.1 }, about: 'It holds the muzzle down. Everybody around hears it, and it blinds you at night.' },
  gunLight: { slots: ['under'], does: { sway: 0.92, swap: 1.15, aim: 1.06 }, lamp: true, about: 'Your flashlight key turns it on. Both hands stay on the gun.' },
  railWeight: { slots: ['under'], does: { kick: 0.8, sway: 0.9, aim: 1.12, swap: 1.15 }, about: 'A lump of scrap under the muzzle, taped tight.' },
  longMag: { slots: ['magazine'], does: { rounds: 5 / 3, reload: 1.2, swap: 1.08, aim: 1.05 }, about: 'It sticks out of the grip, and it holds a lot more.' },
  tapedMags: { slots: ['magazine'], does: { reload: 0.62, sway: 1.12, aim: 1.1 }, about: 'Two magazines taped together. Pull it out, flip it, push it in.' },
  clothWrap: { slots: ['grip', 'forend'], only: ['pistol', 'shotgun', 'pump'], does: { hip: 0.85, sway: 0.92, reload: 1.08 }, about: 'Strips of an old shirt. It never slips, but it gets in the way when you reload.' },
  rubberSleeve: { slots: ['grip', 'forend'], only: ['pistol', 'pump'], does: { kick: 0.85, climb: 0.85, swap: 1.15 }, about: 'Cut from a boot. It takes the sting out of it, and it catches on your coat.' },
  slottedBarrels: { slots: ['barrels'], bench: true, does: { kick: 0.75, climb: 0.7, heard: 1.2, flash: 1.5, range: 0.92 }, about: 'Slots near the end let the blast out upward. It stays down, and it is louder.' },
  handStop: { slots: ['forend'], does: { hip: 0.75, sway: 0.9, swap: 1.12, reload: 1.05 }, about: 'A peg of birch in front of your hand, to pull it in tight.' },
  buttPad: { slots: ['stock'], bench: true, does: { kick: 0.78, climb: 0.9, swap: 1.18 }, about: 'Soft rubber on the end of it. Kinder to your shoulder, and it catches on your coat.' },
  shellLoops: { slots: ['shells'], does: { reload: 0.82, swap: 1.12 }, about: 'Leather loops round the stock, with shells in them.' },
  shellCard: { slots: ['shells'], does: { reload: 0.7, aim: 1.12, sway: 1.06 }, about: 'Four shells on the side of it, right where your hand is. It makes it heavy.' },
  cordWrap: { slots: ['handle'], does: { damage: 1.1, push: 1.1, swap: 1.25 }, about: 'Cord round the handle. You can hit harder with a grip like that.' },
  wristLoop: { slots: ['handle'], does: { swing: 0.88, swap: 1.4 }, about: 'It cannot fly out of your hand, so you can swing faster. You need a moment to get into it.' },
  longHandle: { slots: ['handle'], only: ['hatchet'], bench: true, does: { reach: 1.15, push: 1.2, damage: 1.1, swing: 1.12, swap: 1.15 }, about: 'More wood, more reach, more weight.' },
  whetstone: { slots: ['edge'], bench: true, stays: true, on: 'Ground edge', does: { damage: 1.4, reach: 0.95, push: 0.8 }, about: 'Grinds a new edge on it. It goes in deep, and there is a little less blade.' },
  backWeight: { slots: ['edge'], only: ['hatchet'], bench: true, does: { push: 1.5, damage: 1.15, swing: 1.12 }, about: 'Scrap tied behind the head. It knocks them flat, and it is slow.' },
  gunBlue: { slots: ['finish'], only: GUNS_AND_STEEL, stays: true, on: 'Worn blue', does: {}, about: 'Rub it on and wipe it off. Dark blue, worn through at the edges.' },
  steelWool: { slots: ['finish'], only: GUNS_AND_STEEL, stays: true, on: 'Bare steel', does: {}, about: 'Scrub it down to the metal.' },
  greenPaint: { slots: ['finish'], stays: true, on: 'Green, by hand', does: {}, about: 'Tractor green, and you can see the brush.' },
  whitePaint: { slots: ['finish'], stays: true, on: 'Winter white', does: {}, about: 'House paint, for the snow. It chips.' },
  burlap: { slots: ['finish'], only: ['shotgun', 'pump', 'hatchet'], on: 'Cloth wrapped', does: {}, about: 'Strips of sacking wound round it, so nothing shines.' },
  rustWater: { slots: ['finish'], only: GUNS_AND_STEEL, stays: true, on: 'Old rust', does: {}, about: 'Brown all over, like everything else out here.' },
};
export const nameOf = (id: ModId): string => ITEMS[id].name;
/** What it is called once it is on. */
export const onName = (id: ModId): string => PARTS[id].on ?? ITEMS[id].name;
/** It changes nothing but the looks. */
export const looksOnly = (id: ModId) => PARTS[id].slots[0] === 'finish';
export const fits = (id: HeldId, slot: Slot, part: ModId) => { const p = PARTS[part]; return SLOTS[id].includes(slot) && p.slots.includes(slot) && (p.only ?? HELD_IDS).includes(id); };
/** Everything that can go there. */
export const options = (id: HeldId, slot: Slot): ModId[] => MOD_IDS.filter((p) => fits(id, slot, p));
/** The weapons and places it goes on. */
export const goesOn = (part: ModId): HeldId[] => HELD_IDS.filter((id) => SLOTS[id].some((s) => fits(id, s, part)));

const CLOTH = { of: ['shirt', 'jeans', 'jacket'], name: 'a shirt, jeans or jacket' } as const;
/** What you can make yourself. The rest you have to find. */
export const MADE: Partial<Record<ModId, Recipe>> = Object.fromEntries((Object.entries({
  whiteSight: { needs: { nails: 2 }, tool: 'whitePaint' }, muffler: { needs: { nails: 12, bandage: 1 }, any: CLOTH }, railWeight: { needs: { nails: 20, bandage: 1 } }, tapedMags: { needs: { bandage: 2 } }, clothWrap: { needs: {}, any: CLOTH }, rubberSleeve: { needs: { boots: 1 } },
  handStop: { needs: { branch: 1, nails: 2 } }, shellLoops: { needs: { gloves: 1, fiber: 2 } }, cordWrap: { needs: { fiber: 4 } }, wristLoop: { needs: { fiber: 3 } }, longHandle: { needs: { branch: 2, nails: 2 } }, backWeight: { needs: { nails: 12, fiber: 3 } },
  burlap: { needs: { fiber: 2 }, any: CLOTH }, rustWater: { needs: { can: 1, river: 1 } },
} satisfies Partial<Record<ModId, Omit<Recipe, 'label' | 'gives'>>>) as [ModId, Omit<Recipe, 'label' | 'gives'>][]).map(([id, r]) => [id, { ...r, label: ITEMS[id].name, gives: { id, n: 1 } }]));

export type GunNow = GunStats & { hip: number; climb: number; sway: number; aim: number; /** Metres. */ heard: number; flash: number; /** Seconds. */ swap: number };
export type BladeNow = Swing & { name: string; swap: number };
const all = (on: On, f: Factor) => (Object.values(on) as ModId[]).reduce((k, p) => k * (PARTS[p].does[f] ?? 1), 1);
/** A gun's numbers with these parts on it. */
export function gunWith(id: GunId, on: On = {}): GunNow {
  const g = GUNS[id], k = (f: Factor) => all(on, f);
  return { ...g, kick: g.kick * k('kick'), magazine: Math.round(g.magazine * k('rounds')), reload: g.reload * k('reload'), ...(g.each ? { each: g.each * k('reload') } : {}), spread: g.spread * k('spread'), range: g.range * k('range'), hip: (g.hip ?? 1) * k('hip'), climb: k('climb'), sway: k('sway'), aim: k('aim'), heard: HEARD.shot * k('heard'), flash: k('flash'), swap: SWAP * k('swap') };
}
/** The same for something to hit with. */
export function bladeWith(id: MeleeId, on: On = {}): BladeNow {
  const m = MELEE[id], k = (f: Factor) => all(on, f), slow = k('swing');
  return { ...m, seconds: m.seconds * slow, lands: m.lands * slow, reach: m.reach * k('reach'), damage: m.damage * k('damage'), push: m.push * k('push'), swap: SWAP * k('swap') };
}
/** How still you hold it (`Feel.aim`, 0 to 1) with something on it that sways this much. Under 0: less still than usual. */
export const swaying = (sway: number, steady: number) => (1 - sway * (1 - 0.8 * steady)) / 0.8;
/** Does something on it light the way? */
export const lamp = (on: On | undefined) => !!on && (Object.values(on) as ModId[]).some((p) => PARTS[p].lamp);

const pct = (now: number, was: number) => Math.round(Math.abs(now / was - 1) * 100), short = (n: number, places = 0) => String(Number(n.toFixed(places)));
/** One line for each number that changes. `less`: less of it is better. */
type Line<T> = [of: (t: T) => number, less: boolean, say: (now: number, was: number, p: number, more: boolean) => string];
const GUN_LINES: Line<GunNow>[] = [
  [(g) => g.magazine, false, (n, w) => `Holds ${n} rounds, not ${w}`], [(g) => g.heard, true, (n, w) => `Heard ${short(n)} m away, not ${short(w)}`], [(g) => g.kick, true, (_n, _w, p, more) => `Kicks ${p}% ${more ? 'more' : 'less'}`], [(g) => g.climb, true, (_n, _w, p, more) => `The barrel climbs ${p}% ${more ? 'more' : 'less'}`],
  [(g) => g.spread, true, (_n, _w, p, more) => `Shots spread ${p}% ${more ? 'more' : 'less'}`], [(g) => g.range, false, (n, w) => `Reaches ${short(n)} m, not ${short(w)}`], [(g) => g.reload, true, (n, w) => `Reloads in ${short(n, 1)} s, not ${short(w, 1)}`], [(g) => g.aim, true, (_n, _w, p, more) => `Takes ${p}% ${more ? 'more' : 'less'} time to aim`],
  [(g) => g.sway, true, (_n, _w, p, more) => `Sways ${p}% ${more ? 'more' : 'less'}`], [(g) => g.hip, true, (_n, _w, p, more) => `Strays ${p}% ${more ? 'more' : 'less'} from the hip`], [(g) => g.flash, true, (_n, _w, p, more) => `The flash is ${p}% ${more ? 'bigger' : 'smaller'}`], [(g) => g.swap, true, (_n, _w, p, more) => `Takes ${p}% ${more ? 'more' : 'less'} time to draw`],
];
const BLADE_LINES: Line<BladeNow>[] = [
  [(b) => b.damage, false, (n, w) => `Hits for ${short(n)}, not ${short(w)}`], [(b) => b.seconds, true, (n, w) => `A swing takes ${short(n, 2)} s, not ${short(w, 2)}`], [(b) => b.reach, false, (n, w) => `Reaches ${short(n, 2)} m, not ${short(w, 2)}`], [(b) => b.push, false, (_n, _w, p, more) => `Knocks them back ${p}% ${more ? 'harder' : 'less'}`], [(b) => b.swap, true, (_n, _w, p, more) => `Takes ${p}% ${more ? 'more' : 'less'} time to draw`],
];
export type Changes = { better: string[]; worse: string[] };
function told<T>(lines: Line<T>[], was: T, now: T): Changes {
  const out: Changes = { better: [], worse: [] };
  for (const [of, less, say] of lines) { const a = of(was), b = of(now), p = pct(b, a); if (p >= 1) (b < a === less ? out.better : out.worse).push(say(b, a, p, b > a)); }
  return out;
}
/** What gets better and what gets worse when this goes there in place of what is there now. `null`: it comes off. */
export function changes(id: HeldId, slot: Slot, part: ModId | null, on: On = {}): Changes {
  const next = put(on, slot, part), out = isGun(id) ? told(GUN_LINES, gunWith(id, on), gunWith(id, next)) : told(BLADE_LINES, bladeWith(id, on), bladeWith(id, next));
  if (lamp(next) && !lamp(on)) out.better.unshift('Lights the way with both hands on the gun'); if (lamp(on) && !lamp(next)) out.worse.unshift('No light on the gun');
  return out;
}
const put = (on: On, slot: Slot, part: ModId | null): On => { const next = { ...on }; if (part) next[slot] = part; else delete next[slot]; return next; };

/** How it goes: with your hands anywhere, or at a bench. */
export const benchFor = (now: ModId | null | undefined, next: ModId | null) => !!((now && PARTS[now].bench) || (next && PARTS[next].bench));
/** How a part stands for you: on the weapon, in your pack, something you could make right now, or none of these. */
export type Standing = 'on' | 'have' | 'make' | 'none';
export const standing = (on: On, slot: Slot, part: ModId, p: Pack): Standing => (on[slot] === part ? 'on' : p.count(part) ? 'have' : MADE[part] && canCraft(p, MADE[part]!) ? 'make' : 'none');
/** What is still missing to make one, in words. */
export const missing = (p: Pack, part: ModId) => { const r = MADE[part]; return r ? lacks(p, r) : 'You have to find one'; };

/** From a save, or from anywhere: only parts that are real and where they belong. */
export function fittedOf(v: unknown): Fitted {
  const s = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, out: Fitted = {};
  for (const id of HELD_IDS) { const o = (s[id] && typeof s[id] === 'object' ? s[id] : {}) as Record<string, unknown>, on: On = {}; for (const slot of SLOTS[id]) { const p = o[slot]; if (isMod(p) && fits(id, slot, p)) on[slot] = p; } if (Object.keys(on).length) out[id] = on; }
  return out;
}
/** What a save has on a weapon that no longer takes it: it goes back to your pack, so nothing you own is lost. A tin or a whetstone never left the pack. */
export function looseOf(v: unknown): Stack[] {
  const s = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, on = fittedOf(v), out: Stack[] = [];
  for (const id of HELD_IDS) { const o = (s[id] && typeof s[id] === 'object' ? s[id] : {}) as Record<string, unknown>; for (const slot of Object.keys(SLOT_NAMES) as Slot[]) { const p = o[slot]; if (isMod(p) && PARTS[p].slots.includes(slot) && !PARTS[p].stays && on[id]?.[slot] !== p) out.push({ id: p, n: 1 }); } }
  return out;
}
const ROUNDS: Record<GunId, ItemId> = { pistol: 'rounds', shotgun: 'shells', pump: 'shells', rifle: 'riflerounds' };
/** Your weapons and what is on each. What is on one kind of knife is on the one you use. */
export class Rack implements Numbers {
  readonly on: Record<HeldId, On>;
  private guns = new Map<GunId, GunNow>(); private blades = new Map<MeleeId, BladeNow>();
  constructor(saved?: unknown) { const f = fittedOf(saved); this.on = Object.fromEntries(HELD_IDS.map((id) => [id, f[id] ?? {}])) as Record<HeldId, On>; }
  gun(id: GunId): GunNow { let g = this.guns.get(id); if (!g) this.guns.set(id, (g = gunWith(id, this.on[id]))); return g; }
  blade(id: MeleeId): BladeNow { let b = this.blades.get(id); if (!b) this.blades.set(id, (b = bladeWith(id, this.on[id]))); return b; }
  swing(id: HeldId): Swing { return isGun(id) ? BASH : this.blade(id); }
  swap(id: HeldId): number { return (isGun(id) ? this.gun(id) : this.blade(id)).swap; }
  /** For the save: only weapons with something on them, or nothing at all. */
  get kept(): Fitted | null { const all = HELD_IDS.filter((id) => Object.keys(this.on[id]).length); return all.length ? Object.fromEntries(all.map((id) => [id, { ...this.on[id] }])) : null; }
  /** Why this cannot be done now, or null. It has to be there, or everything to make it. */
  stops(id: HeldId, slot: Slot, part: ModId | null, pack: Pack, ammo: Record<GunId, number>): string | null {
    const was = this.on[id][slot] ?? null;
    if (part === was) return part ? 'It is on there already' : 'There is nothing on there';
    if (part && !fits(id, slot, part)) return 'It does not go there';
    if (id in ITEMS && !pack.count(id as ItemId)) return 'You do not have one';
    if (part && !pack.count(part)) { const r = MADE[part]; if (!r || !canCraft(pack, r)) return `${nameOf(part)}: ${missing(pack, part)}`; }
    return isGun(id) && this.over(id, put(this.on[id], slot, part), ammo) > pack.room(ROUNDS[id]) ? 'No room in your pack for the rounds that are in it' : null;
  }
  private over(id: GunId, on: On, ammo: Record<GunId, number>) { return Math.max(0, ammo[id] - gunWith(id, on).magazine); }
  /** Puts it on, or takes off what is there (`null`). Makes it first if you have none. What was there goes back to your pack, and so do rounds that no longer fit in. Why not, or null when it is done. */
  fit(id: HeldId, slot: Slot, part: ModId | null, pack: Pack, ammo: Record<GunId, number>): string | null {
    const no = this.stops(id, slot, part, pack, ammo); if (no) return no;
    const was = this.on[id][slot] ?? null, on = put(this.on[id], slot, part);
    if (part && !pack.count(part)) craft(pack, MADE[part]!);
    if (part && !PARTS[part].stays) pack.take(part);
    if (was && !PARTS[was].stays) pack.add({ id: was, n: 1 });
    if (isGun(id)) { const over = this.over(id, on, ammo); if (over) { ammo[id] -= over; pack.add({ id: ROUNDS[id], n: over }); } }
    this.on[id] = on; this.guns.clear(); this.blades.clear(); return null;
  }
}
