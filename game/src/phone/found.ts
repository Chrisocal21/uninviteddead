/**
 * The places on your phone's map. There is no service, so it cannot tell where you are, or anybody else. A place goes on it once you have been there,
 * and stays. What you found is yours alone, like a recipe you read: somebody who plays with you has to go there too (Chris, Dec 30, 2026). Pure rules, no page.
 */
export type Poi = { /** Never change it: the save keeps it. */ id: string; name: string; x: number; z: number; /** This close, and it is on your map (m). */ near: number };
type Pt = { x: number; z: number };
/** At the door of a building; and by a camp, a place out in the open, or a road out of town (m). */
export const AT = { door: 11, camp: 16, open: 45, road: 60 } as const;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const poiId = (town: string, p: Pt) => `${town}:${p.x.toFixed(1)},${p.z.toFixed(1)}`;
/** Everything in a town that can go on it. */
export const poisOf = (town: string, all: { shops: readonly (Pt & { name: string })[]; camps: readonly Pt[]; open: readonly (Pt & { name: string })[]; roads: readonly (Pt & { name: string })[] }): Poi[] => {
  const put = (near: number) => (p: Pt & { name: string }): Poi => ({ id: poiId(town, p), name: cap(p.name), x: p.x, z: p.z, near });
  return [...all.shops.map(put(AT.door)), ...all.camps.map((c) => put(AT.camp)({ x: c.x, z: c.z, name: 'campsite' })), ...all.open.map(put(AT.open)), ...all.roads.map((r) => put(AT.road)({ ...r, name: `road to ${r.name}` }))];
};
/** The ones you have just come to. */
export const come = (all: readonly Poi[], had: ReadonlySet<string>, you: Pt): Poi[] => all.filter((p) => !had.has(p.id) && Math.hypot(p.x - you.x, p.z - you.z) < p.near);
/** For saves from before there was such a map: the places you have searched something in. `looked`: what was searched, named by where it is ("counter:71.0,212.4"). */
export const older = (all: readonly Poi[], looked: readonly string[], reach = 25): string[] => {
  const in_ = all.filter((p) => p.near <= AT.camp), out = new Set<string>();
  for (const k of looked) { const m = /:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(k); if (!m) continue; let best: Poi | null = null, far = reach; for (const p of in_) { const d = Math.hypot(p.x - +m[1], p.z - +m[2]); if (d < far) { far = d; best = p; } } if (best) out.add(best.id); }
  return [...out];
};
/** The most it keeps, and what was kept, as far as it makes sense. */
export const MOST = 500;
export const foundOf = (v: unknown): string[] => [...new Set((Array.isArray(v) ? v : []).filter((s): s is string => typeof s === 'string' && s.length > 0 && s.length <= 60))].slice(0, MOST);

/** Tells you about new ones, but not one after the other all down Main Street: it waits until there has been none for a while and nothing else is said. */
export const WAITS = 4;
export class News {
  private names: string[] = []; private quiet = 0;
  add(names: readonly string[]) { if (!names.length) return; this.names.push(...names); this.quiet = 0; }
  /** What to say now, or null. */
  update(dt: number, free: boolean): string | null { if (!this.names.length) return null; this.quiet += dt; if (this.quiet < WAITS || !free) return null; const say = newsOf(this.names); this.names = []; return say; }
}
export const newsOf = (names: readonly string[]) => `On your phone’s map now: ${names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}`;

/** A name on the map, as a box (px). */
export type Tag = { x: number; y: number; w: number; h: number };
/** Which names there is room for. The first ones win, so put what matters most in front. */
export const roomFor = (tags: readonly Tag[]): boolean[] => { const in_: Tag[] = []; return tags.map((t) => { if (in_.some((o) => t.x < o.x + o.w && o.x < t.x + t.w && t.y < o.y + o.h && o.y < t.y + t.h)) return false; in_.push(t); return true; }); };
