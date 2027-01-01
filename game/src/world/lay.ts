/** The tools a building is laid out with: what stands where, what hangs on which wall, and how each room is done up. `x` runs along the front, `d` into the building, `y` over the floor (m). Pure rules, no drawing. */
import type { Block, Hole } from './inside';
import { aspect, type Pic } from './pictures';
import { sizeOf, type ThingName } from './things';

/** An outside wall, a wall between rooms, and a way through: wide enough for the dead as well as for you. */
export const T = 0.22, I = 0.14, WAY = 1.3;
export type To = 'x+' | 'x-' | 'd+' | 'd-';
/** The way something looks: 0 is out to the street. */
export const FACING: Record<To, number> = { 'd-': 0, 'd+': Math.PI, 'x+': Math.PI / 2, 'x-': -Math.PI / 2 };
export const way = (from: number, wide = WAY, y1 = 2.1): Hole => ({ from, to: from + wide, y0: 0, y1 });
export const light = (mid: number, half: number, y0: number, y1: number): Hole => ({ from: mid - half, to: mid + half, y0, y1 });

/** How a room is done up: its floor, its walls and its ceiling (`finishes.ts` has the looks). */
export type Finish = 'store' | 'hardware' | 'sports' | 'bakery' | 'barber' | 'lobby' | 'hall' | 'drugs' | 'tavern' | 'shoes' | 'thrift' | 'bank' | 'books' | 'grocery' | 'garage' | 'feed' | 'laundry' | 'florist' | 'diner' | 'clinic' | 'workshop' | 'stock' | 'wash' | 'office' | 'vault' | 'cook' | 'living' | 'kitchen' | 'bath' | 'bedroom';
/** What hangs from a ceiling. None of it has worked since 2019. */
export type Lamps = 'tubes' | 'bulbs' | 'globes' | 'shades';
export type Zone = { x0: number; x1: number; d0: number; d1: number; as: Finish; /** Its ceiling, when it is lower than the rest. */ high?: number; lamps?: Lamps };
/** Something you walk through: on a shelf, on a wall, on the floor. */
export type Decor = {
  x: number; d: number; y: number; yaw: number; thing?: ThingName; size?: number; /** Hangs with its back to the wall. */ flat?: boolean; /** Hangs from the ceiling. */ hangs?: boolean; /** Tipped over this far (radians). */ lean?: number;
  /** A picture, a notice or a sign on a wall, this wide and high, a little crooked. */ pic?: Pic; w?: number; h?: number; tilt?: number;
};
/** What a shelf was filled with. */
export type Stock = 'food' | 'tins' | 'drinks' | 'house' | 'pets' | 'drug' | 'hardware' | 'paint' | 'auto' | 'seed' | 'shoes' | 'books' | 'video' | 'ammo' | 'spirits' | 'mags' | 'bread' | 'boxes' | 'odds' | 'pots' | 'tackle';
/** What stood on wooden shelves; everything else was on steel ones. */
export const WOODEN: readonly Stock[] = ['books', 'spirits', 'bread', 'pots', 'mags', 'shoes', 'odds', 'boxes'];
/** Made in code (`fittings.ts`). */
export type Fit = 'gondola' | 'rack' | 'case' | 'panelled' | 'bar' | 'backbar' | 'cooler' | 'clothes' | 'seats' | 'pool' | 'washers' | 'dryers' | 'grilles' | 'boxwall' | 'vaultdoor' | 'pegs' | 'tirerack' | 'lift' | 'basins' | 'pallet' | 'spinner' | 'drawers' | 'checkout' | 'popcorn' | 'ticket' | 'oven' | 'stage' | 'produce' | 'tiers' | 'lumber' | 'hay' | 'kegs' | 'jukebox' | 'steelbench' | 'sink' | 'compressor' | 'freezer' | 'racks' | 'post' | 'guns' | 'boiler' | 'carton' | 'cart' | 'hoses';

/** An inside wall: along the front at depth `at`, or into the building at `x` = `at`. */
export type Row = { along: 'x' | 'd'; at: number; from: number; to: number; holes: Hole[] };
/** `shown`: windows in the front. `lights`: windows in both side walls, by depth. `high`: windows in the back wall. `roll`: a door on the street that rolls up, and is shut for good. */
export type Plan = { door: Hole; back: Hole; shown: Hole[]; lights: Hole[]; high?: Hole[]; roll?: Hole; /** One more of those beside it. */ roll2?: Hole; /** And a third. */ roll3?: Hole; /** How far the first of them stands open (m). */ ajar?: number; ceiling: number; rows: Row[]; things: Block[]; zones: Zone[]; decor: Decor[] };

/** Where on the top of something: `u` along it, left to right as you stand before it, `v` from its back (0) to its front (1). */
export function onTop(b: Block, u: number, v: number): { x: number; d: number } {
  const to = b.to ?? (b.d1 - b.d0 > b.x1 - b.x0 ? 'x+' : 'd-'), at = (a: number, c: number, k: number) => a + (c - a) * k;
  return to === 'd-' ? { x: at(b.x0, b.x1, u), d: at(b.d1, b.d0, v) } : to === 'd+' ? { x: at(b.x1, b.x0, u), d: at(b.d0, b.d1, v) } : to === 'x+' ? { x: at(b.x0, b.x1, v), d: at(b.d0, b.d1, u) } : { x: at(b.x1, b.x0, v), d: at(b.d1, b.d0, u) };
}
/** Rows of goods that are looked through a section at a time, and about how long one is (m): what you can reach from where you stand. Searching one end of the pet food used to empty the whole aisle. */
const CUT: readonly Fit[] = ['gondola', 'rack', 'racks', 'cooler', 'tiers', 'backbar'], SECTION = 2.5;
export class Lay {
  readonly things: Block[] = []; readonly decor: Decor[] = []; readonly zones: Zone[] = []; readonly rows: Row[] = [];
  constructor(readonly W: number, readonly D: number) {}
  /** The inner face of the right wall, and of the back wall. */
  get R() { return this.W - T; } get B() { return this.D - T; }
  /** A room, from wall to wall unless told. */
  room(as: Finish, d0: number, d1: number, lamps?: Lamps, x0 = T, x1 = this.R, high?: number) { this.zones.push({ x0, x1, d0, d1, as, lamps, high }); return this; }
  /** A wall across the building, and one into it. Both give back where the next room starts. */
  across(at: number, holes: Hole[], from = T, to = this.R) { this.rows.push({ along: 'x', at, from, to, holes }); return at + I; }
  into(at: number, from: number, to: number, holes: Hole[] = []) { this.rows.push({ along: 'd', at, from, to, holes }); return at + I; }
  put(what: Block['what'], x0: number, x1: number, d0: number, d1: number, y1: number, to?: To, o: Partial<Block> = {}): Block { const b: Block = { what, x0, x1, d0, d1, y0: 0, y1, to, ...o }; this.things.push(b); return b; }
  /** A long row stands in sections, end to end, each a place of its own. Gives back the first. */
  fit(fit: Fit, x0: number, x1: number, d0: number, d1: number, y1: number, to?: To, o: Partial<Block> = {}): Block {
    const what = fit === 'gondola' || fit === 'rack' ? 'shelf' : 'fitting', deep = to ? to[0] === 'x' : d1 - d0 > x1 - x0, a = deep ? d0 : x0, long = deep ? d1 - d0 : x1 - x0, n = CUT.includes(fit) ? Math.max(1, Math.round(long / SECTION)) : 1;
    if (n === 1) return this.put(what, x0, x1, d0, d1, y1, to, { fit, ...o });
    const cut = (i: number) => (i === n ? (deep ? d1 : x1) : a + (long * i) / n); // the ends are the very same number, so there is no gap
    return Array.from({ length: n }, (_, i) => (deep ? this.put(what, x0, x1, cut(i), cut(i + 1), y1, to, { fit, parts: n, ...o }) : this.put(what, cut(i), cut(i + 1), d0, d1, y1, to, { fit, parts: n, ...o })))[0];
  }
  /** Something from the pack, its middle at (x, d). `size`: against its own. */
  stand(thing: ThingName, x: number, d: number, to: To = 'd-', o: Partial<Block> = {}) { const [w, h, p] = sizeOf(thing).map((v) => v * (o.size ?? 1)), a = (to[0] === 'x' ? p : w) / 2, c = (to[0] === 'x' ? w : p) / 2; return this.put('thing', x - a, x + a, d - c, d + c, (o.y0 ?? 0) + h, to, { thing, ...o }); }
  /** The same, with its back to a wall: `at` is the wall's face, `along` where on it. */
  against(thing: ThingName, to: To, at: number, along: number, o: Partial<Block> = {}) { const p = (sizeOf(thing)[2] * (o.size ?? 1)) / 2 + 0.015, s = to[1] === '+' ? 1 : -1; return to[0] === 'x' ? this.stand(thing, at + s * p, along, to, o) : this.stand(thing, along, at + s * p, to, o); }
  /** On top of something. */
  on(b: Block, thing: ThingName, u = 0.5, v = 0.5, turn = 0, o: Partial<Decor> = {}) { this.decor.push({ ...onTop(b, u, v), y: b.y1, yaw: FACING[b.to ?? (b.d1 - b.d0 > b.x1 - b.x0 ? 'x+' : 'd-')] + turn, thing, ...o }); return this; }
  /** Lying about at a height. */
  loose(thing: ThingName, x: number, d: number, y = 0, yaw = 0, o: Partial<Decor> = {}) { this.decor.push({ x, d, y, yaw, thing, ...o }); return this; }
  /** On a wall that looks `to`, whose face is at `at`. */
  hook(thing: ThingName, to: To, at: number, along: number, y: number, o: Partial<Decor> = {}) { this.decor.push({ ...(to[0] === 'x' ? { x: at, d: along } : { x: along, d: at }), y, yaw: FACING[to], thing, flat: true, ...o }); return this; }
  pin(pic: Pic, to: To, at: number, along: number, y: number, w: number, tilt = 0, h = w / aspect(pic)) { this.decor.push({ ...(to[0] === 'x' ? { x: at, d: along } : { x: along, d: at }), y, yaw: FACING[to], pic, w, h, tilt }); return this; }
  done(o: Pick<Plan, 'door' | 'back' | 'shown' | 'lights' | 'ceiling'> & Partial<Pick<Plan, 'high' | 'roll' | 'roll2' | 'roll3' | 'ajar'>>): Plan { return { ...o, rows: this.rows, things: this.things, zones: this.zones, decor: this.decor }; }
}
