/**
 * Taking apart what stands about in town: with what, how long it takes, and what you get out of it. Pure rules, no drawing.
 * What you put somewhere yourself comes apart whole (`furnish.ts`), and the buildings stay: only what stands in them, in the streets and on the lots.
 */
import type { ItemId, Stack } from '../loot/loot';
import { isCar, type Kind } from '../world/clutter';
import { isWall, type Block, type What } from '../world/inside';
import { WOODEN, type Fit } from '../world/lay';
import type { ThingName } from '../world/things';
import { wordFor, type Stuff } from './stuff';

export type Tool = 'hammer' | 'wrench' | 'screwdriver' | 'blade' | 'hands';
/** What in the pack does for each, the best first. */
export const DOES: Record<Tool, readonly ItemId[]> = { hammer: ['crowbar', 'hammer', 'hatchet', 'fireaxe'], wrench: ['wrench'], screwdriver: ['screwdriver', 'wrench'], blade: ['knife', 'hunting', 'stone', 'hatchet', 'fireaxe'], hands: [] };
export const NEEDS: Record<Tool, string> = { hammer: 'a hammer or a crowbar', wrench: 'a wrench', screwdriver: 'a screwdriver', blade: 'a knife', hands: 'nothing' };
/** Which one you would use for it, null when you have none, and nothing when it takes none. */
export const toolFor = (t: Tool, count: (id: ItemId) => number): ItemId | null | undefined => (t === 'hands' ? undefined : DOES[t].find((id) => count(id) > 0) ?? null);

/** With a crowbar wood comes apart in about half the time, and a board that would have split comes off whole. The dead do not hear it either. What you made yourself never gives more than went into it. */
export const withTool = (s: Strip, tool: ItemId | null | undefined): Strip => (tool === 'crowbar' && s.tool === 'hammer' ? { ...s, long: s.long * 0.55, gives: s.gives.map((g) => (g.id === 'plank' && g.n >= 2 && !s.yours ? { ...g, n: g.n + 1 } : { ...g })) } : s);
/** `name`: as in "the ...". `say`: what you do, as in "Hold F to ...". `long`: how long it takes (s). */
export type Strip = { name: string; say: string; tool: Tool; long: number; gives: Stack[]; /** You put it down yourself (`camp/whole.ts`). */ yours?: true; /** It rings: it is metal, and a hammer does it all the same. */ rings?: true };
type Parts = Partial<Record<ItemId, number>>;
/** The name, the tool, how long (s), and what is in it. With a length at the end (m), that is for each metre of it, and for no more than so many. */
type Made = readonly [string, Tool, number, Parts, number?];

/** What stands in the rooms and has no more to say about itself. The first four of these gave planks before anything else did: never less than then. */
const PLAIN: Partial<Record<What, Made>> = {
  shelf: ['shelves', 'hammer', 1.8, { plank: 1.4, nails: 1.6 }, 6], crate: ['crate', 'hammer', 2, { plank: 2, nails: 3 }], table: ['table', 'hammer', 2.4, { plank: 2, nails: 2 }], books: ['bookshelf', 'hammer', 3, { plank: 3, nails: 4 }],
  sofa: ['couch', 'blade', 3.6, { cloth: 3, plank: 2, nails: 2 }], armchair: ['armchair', 'blade', 2.8, { cloth: 2, plank: 1, nails: 2 }], chair: ['armchair', 'blade', 2.8, { cloth: 2, plank: 2 }], seat: ['chair', 'hammer', 1.6, { plank: 1, nails: 2 }], stool: ['stool', 'wrench', 1.6, { scrap: 1 }],
  bed: ['bed', 'hammer', 4, { plank: 4, nails: 5, cloth: 3 }], nightstand: ['nightstand', 'hammer', 2, { plank: 1, nails: 2 }], dresser: ['dresser', 'hammer', 3.2, { plank: 3, nails: 4 }], desk: ['desk', 'hammer', 3, { plank: 3, nails: 4 }], cabinet: ['bathroom cabinet', 'hammer', 2.4, { plank: 2, nails: 3 }],
  counter: ['counter', 'hammer', 2.2, { plank: 1.3, nails: 1.8 }, 5], screen: ['television', 'screwdriver', 2.6, { parts: 2, scrap: 1, plank: 1 }], fridge: ['fridge', 'wrench', 4.4, { scrap: 4, parts: 2 }], stove: ['stove', 'wrench', 4.4, { scrap: 4, parts: 1 }],
  tub: ['bathtub', 'wrench', 4.4, { scrap: 4, parts: 1 }], toilet: ['toilet', 'wrench', 3, { parts: 1, scrap: 1 }], rack: ['storage shelves', 'wrench', 2.8, { scrap: 3 }], tools: ['tool chest', 'wrench', 3.2, { scrap: 4, parts: 1 }],
  boxes: ['boxes', 'hands', 1.3, { cloth: 1 }], plant: ['plant', 'hands', 1.2, { fiber: 1, stones: 1 }], drum: ['drum', 'wrench', 2.6, { scrap: 2 }], tires: ['tires', 'hands', 1.6, { parts: 2 }],
};
/** What was built into a shop. */
const FITS: Partial<Record<Fit, Made>> = {
  gondola: ['shelves', 'wrench', 1.9, { scrap: 0.8 }, 8], rack: ['shelves', 'wrench', 1.7, { scrap: 0.7 }, 8], racks: ['shelves', 'wrench', 1.7, { scrap: 0.7 }, 8], case: ['glass case', 'hammer', 2.2, { plank: 1, scrap: 0.5 }, 5], panelled: ['counter', 'hammer', 2.2, { plank: 1.5, nails: 2 }, 5],
  bar: ['bar', 'hammer', 2.2, { plank: 1.5, nails: 2 }, 6], backbar: ['back bar', 'hammer', 2, { plank: 1.5, nails: 2 }, 8], cooler: ['cooler', 'wrench', 2.6, { scrap: 1.2, parts: 0.5 }, 8], freezer: ['freezer', 'wrench', 3.6, { scrap: 3, parts: 2 }], clothes: ['clothes rack', 'hands', 2, { cloth: 5, scrap: 1 }],
  seats: ['row of seats', 'wrench', 2, { scrap: 0.7, cloth: 0.7 }, 6], pool: ['pool table', 'hammer', 5, { plank: 6, nails: 6, cloth: 2 }], washers: ['washers', 'wrench', 2.6, { scrap: 1.3, parts: 0.7 }, 8], dryers: ['dryers', 'wrench', 2.6, { scrap: 1.3, parts: 0.7 }, 8],
  grilles: ['bank counter', 'hammer', 2.4, { plank: 1.2, scrap: 0.5 }, 6], boxwall: ['deposit boxes', 'wrench', 2.6, { scrap: 1.5 }, 5], hoses: ['hose rack', 'wrench', 2.6, { scrap: 1.5, cloth: 2 }, 5], pegs: ['display', 'hammer', 1.7, { plank: 0.8, nails: 1.5 }, 8], tirerack: ['tire rack', 'wrench', 3.4, { scrap: 3, parts: 3 }], basins: ['sinks', 'wrench', 2, { scrap: 0.5, parts: 0.4 }, 6],
  pallet: ['pallet', 'hammer', 2.2, { plank: 3, nails: 4 }], spinner: ['rack', 'wrench', 1.6, { scrap: 1 }], drawers: ['drawers', 'hammer', 2.2, { plank: 1.5, nails: 2 }, 4], checkout: ['checkout', 'screwdriver', 3.2, { plank: 1, scrap: 2, parts: 1 }], popcorn: ['popcorn machine', 'screwdriver', 3, { scrap: 2, parts: 2 }],
  ticket: ['ticket booth', 'hammer', 4, { plank: 5, nails: 6 }], oven: ['oven', 'wrench', 5, { scrap: 6, parts: 2 }], produce: ['produce stand', 'hammer', 1.8, { plank: 1, nails: 1.5 }, 4], tiers: ['flower stand', 'hammer', 1.8, { plank: 1, nails: 1.5 }, 5], lumber: ['lumber', 'hands', 2.4, { plank: 1.2 }, 10],
  hay: ['hay', 'hands', 2.4, { fiber: 6 }], kegs: ['kegs', 'wrench', 3.4, { scrap: 4 }], jukebox: ['jukebox', 'screwdriver', 3.6, { parts: 3, scrap: 2 }], steelbench: ['steel table', 'wrench', 2.8, { scrap: 3 }], sink: ['sink', 'wrench', 2.8, { scrap: 2, parts: 1 }], compressor: ['air compressor', 'wrench', 3.6, { scrap: 2, parts: 3 }],
  post: ['post', 'wrench', 1.4, { scrap: 1 }], guns: ['gun rack', 'hammer', 1.8, { plank: 1, nails: 1.5 }, 6], boiler: ['boiler', 'wrench', 5.4, { scrap: 8, parts: 2 }], carton: ['empty box', 'hands', 1, { cloth: 1 }], cart: ['shopping cart', 'wrench', 2.4, { scrap: 3 }],
};
/** Part of the building, or far too much for one pair of hands. */
export const FIXED: readonly Fit[] = ['vaultdoor', 'lift', 'stage'];
/** The ones with a shape of their own. */
const ONES: Partial<Record<ThingName, Made>> = {
  armchair_modern: ['armchair', 'blade', 2.8, { cloth: 2, plank: 1, nails: 2 }], chair_lounge: ['armchair', 'blade', 2.8, { cloth: 2, plank: 2 }], rocker: ['rocking chair', 'hammer', 2.2, { plank: 2, nails: 3 }], chair_green: ['chair', 'blade', 1.8, { plank: 1, nails: 2, cloth: 1 }], chair_dining: ['chair', 'hammer', 1.6, { plank: 1, nails: 2 }],
  chair_painted: ['chair', 'hammer', 1.6, { plank: 1, nails: 2 }], chair_school: ['school chair', 'hammer', 1.6, { plank: 1, scrap: 1 }], barber_chair: ['barber chair', 'wrench', 3.6, { scrap: 3, parts: 1, cloth: 1 }], stool_metal: ['stool', 'wrench', 1.6, { scrap: 1 }], barrel_stove: ['stove', 'wrench', 3.4, { scrap: 4 }],
  bookshelf: ['bookshelf', 'hammer', 3.2, { plank: 4, nails: 4 }], box: ['box', 'hands', 1.1, { cloth: 1 }], cabinet_old: ['cabinet', 'hammer', 4.4, { plank: 6, nails: 7 }], cabinet_painted: ['cabinet', 'hammer', 3, { plank: 3, nails: 4 }], crate_wood: ['crate', 'hammer', 1.8, { plank: 2, nails: 3 }],
  desk_office: ['desk', 'hammer', 3.2, { plank: 3, nails: 4, scrap: 1 }], drill_press: ['drill press', 'wrench', 3.4, { scrap: 3, parts: 2 }], drum_blue: ['drum', 'wrench', 2.6, { scrap: 2 }], drum_green: ['drum', 'wrench', 2.6, { scrap: 2 }], fan: ['fan', 'screwdriver', 2, { scrap: 1, parts: 1 }], hand_truck: ['hand truck', 'wrench', 2.2, { scrap: 2, parts: 1 }],
  plant: ['plant', 'hands', 1.2, { fiber: 1, stones: 1 }], planter_low: ['planter', 'hammer', 1.8, { plank: 1, nails: 2 }], planter_tall: ['planter', 'hammer', 2.2, { plank: 2, nails: 3 }], propane: ['propane tank', 'wrench', 2, { scrap: 1 }], rack: ['wire rack', 'wrench', 2.4, { scrap: 3 }],
  shelves_bins: ['shelves', 'wrench', 3.4, { scrap: 5, plank: 1 }], shelves_steel: ['steel shelves', 'wrench', 2.8, { scrap: 3 }], table_long: ['long table', 'wrench', 2.6, { plank: 2, scrap: 2 }], medical_box: ['medicine cabinet', 'screwdriver', 1.8, { scrap: 1, parts: 1 }], table_small: ['side table', 'hammer', 1.6, { plank: 1, nails: 2 }], tires: ['tires', 'hands', 1.6, { parts: 2 }], tool_cart: ['tool cart', 'wrench', 3.2, { scrap: 3, parts: 1 }], tool_chest: ['tool chest', 'wrench', 2.8, { scrap: 3, parts: 1 }],
};
/** What was left in the streets. The poles stay: they carry the wires. */
const STREET: Partial<Record<Kind, Made>> = {
  pallets: ['pallets', 'hammer', 3.4, { plank: 5, nails: 6 }], fence: ['fence', 'hammer', 2, { plank: 2, nails: 2 }], bench: ['bench', 'hammer', 2, { plank: 2, nails: 2, scrap: 1 }], mailbox: ['mailbox', 'hammer', 1.6, { plank: 1, scrap: 1 }], bin: ['trash can', 'hands', 1.2, { scrap: 1 }], bags: ['trash', 'hands', 1.1, { cloth: 1 }],
  dumpster: ['dumpster', 'wrench', 5.4, { scrap: 6, parts: 1 }], tires: ['tires', 'hands', 1.6, { parts: 2 }], tire: ['tire', 'hands', 1, { parts: 1 }],
};
/** A car comes apart in three goes, and what is left of it stays where it is. */
export const CAR = ['wheels', 'engine', 'doors'] as const;
export type CarPart = (typeof CAR)[number];
const FROM: Record<CarPart, Made> = { wheels: ['wheels', 'wrench', 3.6, { parts: 1, scrap: 1 }], engine: ['engine', 'wrench', 4.4, { parts: 2, scrap: 2 }], doors: ['doors and seats', 'wrench', 4, { scrap: 3, cloth: 2 }] };

/** `metres`: how long it is. A long one takes longer, but not that much longer for each metre. */
function stripped([name, tool, long, parts, most]: Made, metres: number, extra: Parts = {}): Strip {
  const m = most === undefined ? 1 : Math.min(most, Math.max(1, metres)), sum: Parts = { ...parts }; for (const [id, n] of Object.entries(extra) as [ItemId, number][]) sum[id] = (sum[id] ?? 0) + n / m;
  return { name, say: `take the ${name} apart`, tool, long: Math.round(long * (1 + 0.35 * (m - 1)) * 10) / 10, gives: (Object.entries(sum) as [ItemId, number][]).map(([id, n]) => ({ id, n: Math.max(1, Math.round(n * m)) })) };
}
/** Where the shelves were steel when nobody says what stood on them. */
const STEEL: readonly string[] = ['store', 'clinic', 'workshop'];
/** What this comes apart into, or null for what is part of the building. `plan`: what sort of building it stands in. */
export function stripOf(b: Block, plan: string): Strip | null {
  if (isWall(b) || b.what === 'boards') return null; const metres = Math.max(b.x1 - b.x0, b.d1 - b.d0);
  if (b.thing) { const m = ONES[b.thing]; return m ? stripped(m, metres) : null; }
  if (b.what === 'shelf' && (b.stock ? WOODEN.includes(b.stock) : !STEEL.includes(plan))) return stripped(PLAIN.shelf!, metres);
  if (b.what === 'shelf') return stripped(FITS[b.fit ?? 'rack']!, metres);
  if (b.fit) { const m = FITS[b.fit]; return m ? stripped(b.fit === 'racks' && b.stock && WOODEN.includes(b.stock) ? PLAIN.shelf! : m, metres) : null; }
  if (b.what === 'bench' && b.y1 - b.y0 > 0.8) return stripped(['workbench', 'hammer', 3.6, { plank: 4, nails: 6 }], metres);
  if (b.what === 'bench') return stripped(['bench', 'hammer', 1.8, { plank: 1.2, nails: 1.4 }, 4], metres);
  if (b.what === 'table' && b.y1 - b.y0 < 0.6) return stripped(['coffee table', 'hammer', 2, { plank: 2, nails: 2 }], metres);
  const m = PLAIN[b.what]; return m ? stripped(m, metres, b.what === 'counter' && b.spot === 'cupboard' ? { parts: 1 } : {}) : null; // the tap over a sink
}
/** The same for something in the streets. `done`: the parts of a car that are off it already. */
export function stripStreet(kind: Kind, done: readonly CarPart[] = []): Strip | null {
  if (isCar(kind)) { const next = CAR.find((p) => !done.includes(p)); return next ? { ...stripped(FROM[next], 1), say: `take the ${FROM[next][0]} ${next === 'wheels' ? 'off' : 'out of'} the car` } : null; }
  const m = STREET[kind]; return m ? stripped(m, 1) : null;
}

const GROWN: Partial<Record<ItemId, [string, string]>> = { fiber: ['plant fiber', 'plant fiber'], rope: ['rope', 'rope'], rag: ['rag', 'rags'], branch: ['branch', 'branches'], can: ['empty can', 'empty cans'] };
const word = (id: ItemId, n: number) => GROWN[id]?.[n === 1 ? 0 : 1] ?? wordFor(id as Stuff, n);
/** "3 planks, 4 nails and 1 cloth". */
export function inWords(gives: readonly Stack[]): string { const all = gives.map((s) => `${s.n} ${word(s.id, s.n)}`); return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : (all[0] ?? 'nothing'); }
/** All of it together, one pile of each. */
export function together(all: readonly Stack[]): Stack[] { const m = new Map<ItemId, number>(); for (const { id, n } of all) m.set(id, (m.get(id) ?? 0) + n); return [...m].map(([id, n]) => ({ id, n })); }

type Vec = { x: number; y: number; z: number };
type Pt = { x: number; z: number };
const by = (p: Pt) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`;
/** What a save calls something that is gone: where its middle was, and on which floor if it was upstairs. */
export const stripKey = (p: Pt, storey = 0) => `strip:${by(p)}${storey ? `,${storey}` : ''}`;
export const carKey = (car: Pt, part: CarPart) => `${part}:${by(car)}`;
/** Before everything else came apart too, these gave their planks and stayed. In a save from then they are gone now. */
const WAS = ['pallets', 'fence', 'bench', 'crate', 'shelf', 'table', 'books'];
export const isGone = (picked: Readonly<Record<string, number>> | undefined, kind: string, p: Pt, storey = 0) => !!picked && (stripKey(p, storey) in picked || (WAS.includes(kind) && `wood:${by(p)}` in picked));
/** The spot of an outline that is nearest to you. */
export function nearest(points: readonly Pt[], p: Pt): Pt {
  let best = points[0], least = Infinity;
  for (let i = 0; i < points.length; i++) { const a = points[i], b = points[(i + 1) % points.length], dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))), q = { x: a.x + dx * t, z: a.z + dz * t }, d = Math.hypot(q.x - p.x, q.z - p.z); if (d < least) { least = d; best = q; } }
  return best;
}
/** How far along a line of sight something with an outline and two heights is met (m), 0 from inside it, or null. The outline is a convex one, whichever way round. */
export function meets(points: readonly Pt[], y0: number, y1: number, o: Vec, d: Vec, far: number): number | null {
  let a = 0, b = far; const mid = points.reduce((s, p) => ({ x: s.x + p.x / points.length, z: s.z + p.z / points.length }), { x: 0, z: 0 });
  const cut = (at: number, way: number) => { if (Math.abs(way) < 1e-9) { if (at > 0) b = -1; return; } const t = -at / way; if (way < 0) a = Math.max(a, t); else b = Math.min(b, t); }; // outside where `at` is over 0
  cut(y0 - o.y, -d.y); cut(o.y - y1, d.y);
  for (let i = 0; i < points.length && a <= b; i++) {
    const p = points[i], q = points[(i + 1) % points.length], L = Math.hypot(q.x - p.x, q.z - p.z); if (L < 1e-6) continue; let nx = (q.z - p.z) / L, nz = -(q.x - p.x) / L; if ((mid.x - p.x) * nx + (mid.z - p.z) * nz > 0) { nx = -nx; nz = -nz; }
    cut((o.x - p.x) * nx + (o.z - p.z) * nz, d.x * nx + d.z * nz);
  }
  return a <= b ? a : null;
}
