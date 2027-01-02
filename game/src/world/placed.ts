/** What stands about, for two players: what you built, furniture, storage boxes, bedrolls, fires, planters and the generator, what lies about (animals you laid down, dropped bags and bait), what is over a fire, the fires of the town's camps, and what is marked out but not built. Each has a name, by where it is, and a row that says how it is. Pure rules. */
import { TRAP } from '../camp/snare';
import { KINDS } from '../animals/kinds';
import { baitsOf, type Bait } from '../camp/bait';
import { boxesOf, written, type Box } from '../camp/boxes';
import type { Roll } from '../camp/bedroll';
import type { Fire } from '../camp/camping';
import { RECIPE_IDS, dishesOf, type Dish } from '../camp/recipes';
import { FURNISH, furn, thingOf, type FurnId, type Placed } from '../build/furnish';
import { keyOf, pack, unpack, type Piece, type Worn } from '../build/pieces';
import { gameOf } from '../car/bed';
import { CROPS, CROP_IDS, type Bed, type CropId, type Soil } from '../farm/garden';
import type { Bag } from '../life/level';
import { generatorOf, type Generator } from '../life/power';
import { things, thingsOf } from '../net/msg';
import type { Stack } from '../loot/loot';
import type { Laid } from '../save/save';
import { FURTHEST } from './places';
import { hungRow } from '../camp/dryRack';
import { partsIn, siteOf, type Site } from '../camp/site';
import { equal, type Row } from './shared';
export type { Row };

/** `pieces`: your own. `worn`: doors and windows of the town's houses made of the kit that are not as they were. */
export type Standing = { pieces: Piece[]; worn: Worn; things: Placed[]; boxes: Box[]; rolls: Roll[]; /** Out of the crafting menu, marked out. */ sites?: Site[]; fires: Fire[]; beds: Bed[]; gen: Generator | null; /** Animals you laid down. */ laid?: Laid[]; /** What you dropped. */ bags?: Bag[]; baits?: Bait[]; /** What is over a fire. */ dishes?: Dish[]; /** Which camps have a fire burning, and until when. */ camps?: readonly (readonly [number, number])[]; /** Marked out, not built. */ plans?: Piece[] };
const mm = (v: number) => Math.round(v * 1000) / 1000, c2 = (v: number) => Math.round(v * 100) / 100, near = (v: number) => mm(v).toFixed(1), on = (p: { x: number; z: number }) => `${near(p.x)},${near(p.z)}`;
/** What each of them is called. */
const TABS_ = ['upkeep', 'tools', 'small'] as const;
export const nameOf = { tab: (p: Placed, t: (typeof TABS_)[number]) => `tab:${p.id}:${near(p.x)},${near(p.y)},${near(p.z)}:${t}`, thing: (p: Placed) => `thing:${p.id}:${near(p.x)},${near(p.y)},${near(p.z)}`, box: (b: { x: number; z: number }) => `box:${on(b)}`, site: (q: Site) => `site:${q.id}:${on(q)}`, roll: (r: { x: number; z: number }) => `roll:${on(r)}`, fire: (f: { x: number; z: number }) => `fire:${on(f)}`, game: (l: { x: number; z: number }) => `game:${on(l)}`, bag: (b: { x: number; z: number }) => `bag:${on(b)}`, bait: (b: { x: number; z: number }) => `bait:${on(b)}`, dish: (d: { x: number; z: number; slot?: number }) => `dish:${on(d)},${d.slot ?? 0}` };
const bedRow = (b: Soil) => [b.crop ? CROP_IDS.indexOf(b.crop) : -1, Math.ceil(b.wet * 4) / 4, Math.floor(b.grown / 2) * 2, b.fed ? 1 : 0], genRow = (g: Generator) => [mm(g.x), mm(g.y), mm(g.z), mm(g.yaw), Math.ceil(g.left * 2) / 2, g.on ? 1 : 0, g.held ? 1 : 0, g.propane ? 1 : 0];
/** A planter as the other one tells it. While both would say the same, your own finer count stays. Whatever differs is theirs, or the two would tell each other forever. */
export function tended(b: Soil, to: Soil) { if (!equal(bedRow(b), bedRow(to))) { b.crop = to.crop; b.wet = to.wet; b.grown = to.grown; b.fed = !!to.fed; } }
/** The generator, in the same way. */
export function fuelled(g: Generator | null, to: Generator): Generator { return g ? Object.assign(g, to, { left: Math.ceil(g.left * 2) === Math.ceil(to.left * 2) ? g.left : to.left }) : to; }
const cooked = (d: Dish) => Math.floor(d.secs / 4) * 4, dishRow = (d: Dish) => [mm(d.x), mm(d.y), mm(d.z), RECIPE_IDS.indexOf(d.id), d.n, cooked(d), things(d.used), ...(d.slot === undefined && !d.mix ? [] : [d.slot ?? -1, ...(d.iron || d.mix ? [d.iron ? 1 : 0] : []), ...(d.mix ? [d.mix] : [])])];
/** What cooks, in the same way. As long as both are as far, your own finer count stays: a pot that is done does not go back when somebody takes a bowl. */
export function simmered(d: Dish, to: Dish) { if (!equal(dishRow(d), dishRow(to))) Object.assign(d, { id: to.id, n: to.n, secs: d.id === to.id && cooked(d) === cooked(to) ? d.secs : to.secs, used: to.used, iron: to.iron, mix: to.mix }); }
/** Its own pieces and the rest apart, so what does not change has not to be gone through again. */
export function* piecesOf({ pieces, worn }: Pick<Standing, 'pieces' | 'worn'>): IterableIterator<[string, Row]> {
  for (const p of pieces) yield [keyOf(p), pack([p])[0]];
  for (const [k, v] of Object.entries(worn)) yield [`town:${k}`, v];
}
export function* restOf(s: Omit<Standing, 'pieces' | 'worn'>): IterableIterator<[string, Row]> {
  for (const p of s.things) yield [nameOf.thing(p), [mm(p.x), mm(p.y), mm(p.z), mm(p.yaw), p.label ?? '', c2(p.until ?? 0), p.off ? 1 : 0, things(p.pack?.stacks ?? []), p.shut ? 1 : 0, ...(p.rain || p.tight ? [Math.floor(p.rain ?? 0), p.tight ? 1 : 0] : p.wax ? [Math.ceil(p.wax)] : p.dry ? [hungRow(p.dry)] : p.soil ? [bedRow(p.soil)] : p.trap ? [TRAP.indexOf(p.trap.is), Math.floor(p.trap.h), p.trap.n] : [])]];
  for (const p of s.things) if (p.more) for (const t of TABS_) { const k = p.more[t]; if (k) yield [nameOf.tab(p, t), [t === 'upkeep' ? c2(p.more.due * 100) : 0, things(k.stacks)]]; }
  for (const b of s.boxes) yield [nameOf.box(b), [mm(b.x), mm(b.y), mm(b.z), mm(b.yaw), b.label, things(b.pack.stacks), b.shut ? 1 : 0]];
  for (const r of s.rolls) yield [nameOf.roll(r), [mm(r.x), mm(r.y), mm(r.z), mm(r.yaw), (r.cans ? 1 : 0) + (r.bag ? 2 : 0)]];
  for (const f of s.fires) yield [nameOf.fire(f), [mm(f.x), mm(f.y), mm(f.z), c2(f.until), ...(f.grate ? [1] : [])]];
  // these can lie in the very same spot: then the second waits until the first is gone, or the two would be told in turns forever
  const once = new Set<string>(), first = (k: string) => !once.has(k) && !!once.add(k);
  for (const l of s.laid ?? []) if (first(nameOf.game(l))) yield [nameOf.game(l), [mm(l.x), mm(l.y), mm(l.z), mm(l.yaw), KINDS.indexOf(l.kind), mm(l.size), l.buck ? 1 : 0]];
  for (const b of s.bags ?? []) if (first(nameOf.bag(b))) yield [nameOf.bag(b), [mm(b.x), mm(b.y), mm(b.z), b.spare ? 1 : 0, things(b.stacks)]];
  for (const b of s.baits ?? []) if (first(nameOf.bait(b))) yield [nameOf.bait(b), [mm(b.x), mm(b.y), mm(b.z), b.left]];
  for (const d of s.dishes ?? []) if (first(nameOf.dish(d))) yield [nameOf.dish(d), dishRow(d)]; // after the fires: a dish needs one under it
  for (const [i, until] of s.camps ?? []) yield [`camp:${i}`, [c2(until)]];
  for (const p of s.plans ?? []) yield [`plan:${keyOf(p)}`, pack([p])[0]];
  for (const q of s.sites ?? []) yield [nameOf.site(q), [mm(q.x), mm(q.y), mm(q.z), mm(q.yaw), things(partsIn(q))]];
  // these change by themselves all the time, on both computers alike: only in steps
  for (const [i, b] of s.beds.entries()) yield [`bed:${i}`, bedRow(b)];
  if (s.gen) yield ['gen', genRow(s.gen)];
}
export function* rowsOf(s: Standing): IterableIterator<[string, Row]> { yield* piecesOf(s); yield* restOf(s); }

export type Found = { is: 'piece'; p: Piece } | { is: 'town'; v: number[] } | { is: 'thing'; t: Placed } | { is: 'tab'; due: number; stacks: Stack[] } | { is: 'box'; b: Box } | { is: 'roll'; r: Roll } | { is: 'fire'; f: Fire } | { is: 'bed'; i: number; crop: CropId | null; wet: number; grown: number; fed: boolean } | { is: 'gen'; g: Generator } | { is: 'game'; l: Laid } | { is: 'bag'; b: Bag } | { is: 'bait'; b: Bait } | { is: 'dish'; d: Dish } | { is: 'camp'; i: number; until: number } | { is: 'plan'; p: Piece } | { is: 'site'; s: Site };
/** What a row that came in stands for, or null if it makes no sense. */
export function found(key: string, row: Row): Found | null {
  if (!row) return null; const [kind, id] = key.split(':'), numbers = (n: number) => row.length >= n && row.slice(0, n).every((v) => typeof v === 'number' && Number.isFinite(v)), [x, y, z, yaw] = row as number[], here = () => numbers(4) && Math.abs(x) <= FURTHEST && Math.abs(z) <= FURTHEST && Math.abs(y) <= 2000, stacks = (v: unknown) => (Array.isArray(v) ? thingsOf(v) : []);
  switch (kind) {
    case 'kit': { const p = unpack([row])[0]; return p && keyOf(p) === key ? { is: 'piece', p } : null; }
    case 'town': return row.length === 3 && numbers(3) ? { is: 'town', v: row as number[] } : null;
    case 'thing': return Object.hasOwn(FURNISH, id) && here() ? { is: 'thing', t: thingOf(id as FurnId, { x, y, z, yaw }, furn(id as FurnId).holds && typeof row[4] === 'string' ? written(row[4]) : '', stacks(row[7]), typeof row[5] === 'number' ? Math.max(0, Math.min(1e6, row[5])) : 0, row[6] === 1, row[8] === 1, {}, { rain: typeof row[9] === 'number' ? row[9] : 0, tight: row[10] === 1, dry: row[9], wax: typeof row[9] === 'number' ? row[9] : 0, soil: id === 'planter_box' && Array.isArray(row[9]) ? { crop: CROP_IDS[row[9][0] as number], wet: row[9][1], grown: row[9][2], fed: row[9][3] === 1 } : undefined, trap: [row[9], row[10], row[11]] }) } : null;
    case 'tab': return numbers(1) && Array.isArray(row[1]) ? { is: 'tab', due: x < 0 ? -1 : Math.min(1, x / 100), stacks: stacks(row[1]) } : null;
    case 'box': return here() ? { is: 'box', b: boxesOf([{ x, y, z, yaw, label: typeof row[4] === 'string' ? written(row[4]) : '', stacks: stacks(row[5]), ...(row[6] === 1 ? { shut: true as const } : {}) }])[0] } : null;
    case 'roll': return here() ? { is: 'roll', r: { x, y, z, yaw, ...(row[4] === 1 || row[4] === 3 ? { cans: true } : {}), ...(row[4] === 2 || row[4] === 3 ? { bag: true as const } : {}) } } : null;
    case 'fire': return here() ? { is: 'fire', f: { x, y, z, until: yaw, ...(row[4] === 1 ? { grate: true as const } : {}) } } : null;
    case 'game': { const g = here() && numbers(7) ? gameOf({ kind: KINDS[row[4] as number], size: row[5], buck: row[6] === 1 }) : null; return g && { is: 'game', l: { ...g, x, y, z, yaw } }; }
    case 'bag': return here() && Array.isArray(row[4]) ? { is: 'bag', b: { x, y, z, stacks: stacks(row[4]), ...(yaw === 1 ? { spare: true as const } : {}) } } : null;
    case 'bait': { const b = here() ? baitsOf([{ x, y, z, left: yaw }])[0] : undefined; return b ? { is: 'bait', b } : null; }
    case 'dish': { const d = here() && numbers(6) ? dishesOf([{ x, y, z, id: RECIPE_IDS[row[3] as number], n: row[4] as number, secs: row[5] as number, used: stacks(row[6]), ...(typeof row[7] === 'number' ? { slot: row[7] } : {}), ...(row[8] === 1 ? { iron: true as const } : {}), mix: row[9] as string | undefined }])[0] : undefined; return d ? { is: 'dish', d } : null; }
    case 'camp': { const i = Number(id); return Number.isInteger(i) && i >= 0 && numbers(1) ? { is: 'camp', i, until: x } : null; }
    case 'site': { const s = here() && Array.isArray(row[4]) ? siteOf({ id, x, y, z, yaw, has: Object.fromEntries(stacks(row[4]).map((k) => [k.id, k.n])) }) : null; return s && { is: 'site', s }; }
    case 'plan': { const p = unpack([row])[0]; return p && `plan:${keyOf(p)}` === key ? { is: 'plan', p } : null; }
    case 'bed': { const i = Number(id), [c, wet, grown] = row as number[], crop = CROP_IDS[c] ?? null; return Number.isInteger(i) && i >= 0 && numbers(3) ? { is: 'bed', i, crop, wet: Math.max(0, Math.min(1, wet)), grown: crop ? Math.max(0, Math.min(CROPS[crop].ripe, grown)) : 0, fed: !!crop && row[3] === 1 } : null; }
    case 'gen': { const g = numbers(8) ? generatorOf({ x, y, z, yaw, left: row[4], on: row[5] === 1, held: row[6] === 1, propane: row[7] === 1 }) : null; return g && { is: 'gen', g }; }
    default: return null;
  }
}
