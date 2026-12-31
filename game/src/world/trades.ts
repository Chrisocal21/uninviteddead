/** What each shop of a town sold, and how its front was built. All of it is made up. Pure rules, no drawing. */
import { mulberry32 } from '../land/util/rng';
import { sdPolygon } from '../land/valley/geom';
import type { Pic } from './pictures';
import type { Plot } from './plots';

/** Kinds of front, after the ones that stand in small towns up the valley: poured concrete, false fronts, brick, shakes, plaster. */
export type Style = 'concrete' | 'plaster' | 'falsefront' | 'theatre' | 'cream' | 'tavern' | 'cedar' | 'brick' | 'bank' | 'painted' | 'modern' | 'long' | 'steel' | 'firehall';
export type Trade = { sign: Pic; /** A small board that hangs out over the sidewalk. */ blade?: Pic; styles: readonly Style[] };
export const TRADES = {
  hardware: { sign: 'hardware', blade: 'tools_blade', styles: ['concrete'] }, cafe: { sign: 'cafe', blade: 'eat_blade', styles: ['plaster', 'painted'] }, barber: { sign: 'barber', blade: 'barber_blade', styles: ['falsefront'] },
  theatre: { sign: 'theatre', styles: ['theatre'] }, drugs: { sign: 'drugs', blade: 'rx_blade', styles: ['cream'] }, tavern: { sign: 'tavern', blade: 'beer_blade', styles: ['tavern'] }, shoes: { sign: 'shoes', styles: ['painted', 'brick'] },
  thrift: { sign: 'thrift', styles: ['modern', 'painted'] }, bank: { sign: 'bank', styles: ['bank'] }, grocery: { sign: 'grocery', blade: 'ice', styles: ['brick', 'modern'] }, market: { sign: 'market', blade: 'ice', styles: ['brick', 'painted'] },
  auto: { sign: 'auto', styles: ['long'] }, laundry: { sign: 'laundry', styles: ['modern', 'long'] }, tackle: { sign: 'tackle', blade: 'ice', styles: ['tavern', 'cedar'] }, bakery: { sign: 'bakery', styles: ['plaster', 'cream'] },
  books: { sign: 'books', blade: 'books_blade', styles: ['falsefront', 'brick'] }, radio: { sign: 'radio', styles: ['modern'] }, feed: { sign: 'feed', styles: ['cedar', 'steel'] }, antiques: { sign: 'antiques', styles: ['falsefront', 'cedar'] },
  pizza: { sign: 'pizza', blade: 'eat_blade', styles: ['modern', 'tavern'] }, video: { sign: 'video', styles: ['modern', 'long'] }, clinic: { sign: 'clinic', styles: ['modern'] }, saws: { sign: 'saws', styles: ['long', 'steel'] },
  hall: { sign: 'hall', styles: ['cream', 'brick'] }, quilts: { sign: 'quilts', styles: ['cream', 'plaster'] }, photo: { sign: 'photo', styles: ['painted', 'modern'] }, burger: { sign: 'burger', blade: 'eat_blade', styles: ['modern', 'long'] },
  sports: { sign: 'sports', styles: ['concrete', 'cedar'] }, florist: { sign: 'florist', styles: ['plaster', 'cream'] }, music: { sign: 'music', styles: ['brick', 'falsefront'] }, vets: { sign: 'vets', styles: ['long', 'concrete'] }, gas: { sign: 'gas', styles: ['modern', 'long'] },
  fire: { sign: 'fire_hall', styles: ['firehall'] },
} as const satisfies Record<string, Trade>;
export type TradeName = keyof typeof TRADES;
/** The shops that are always the same one: a spot in each. */
export type Fixed = { x: number; z: number; trade: TradeName }[];

/** Which shop is which. No two in a town are the same; when the names run out the rest stand empty (null). */
export function tradesOf(plots: Plot[], fixed: Fixed, luck: number): Map<number, TradeName | null> {
  const out = new Map<number, TradeName | null>(), rnd = mulberry32(luck);
  for (const f of fixed) { const i = plots.findIndex((q) => sdPolygon(f, q.p) < 0); if (i >= 0) out.set(i, f.trade); }
  const used = new Set(out.values()), left = (Object.keys(TRADES) as TradeName[]).filter((t) => !used.has(t) && t !== 'hall' && t !== 'vets' && t !== 'theatre' && t !== 'bank' && t !== 'clinic' && t !== 'fire'); for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
  const halls: TradeName[] = (['hall', 'vets'] as const).filter((t) => !used.has(t));
  plots.forEach((q, i) => { if (out.has(i)) return; if (q.kind === 'shop') out.set(i, left.pop() ?? null); else if (q.kind === 'public') out.set(i, halls.pop() ?? null); });
  return out;
}
