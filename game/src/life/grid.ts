/**
 * Power and water for your home: sources, what joins and splits them, batteries and tanks, and a breaker box with six lines. Pure rules, no drawing, not in the game yet.
 * One set of rules for both: a cable or a hose goes from an "out" to an "in". The plan is docs/POWER_AND_WATER.md.
 * Too little is no power cut: whoever comes last in the box's order gets less, then nothing. Too much on one line trips its breaker, and that one waits for you.
 */
import { sunDirection } from '../land/world/clock';

export type Medium = 'power' | 'water';
/** `source` gives, `store` keeps, `join` makes one of many, `split` many of one, `box` is the breaker box, `use` takes. */
type Role = 'source' | 'store' | 'join' | 'split' | 'box' | 'use';
type Part = {
  name: string; medium: Medium; role: Role; /** How many cables go in and out. */ ins: number; outs: number;
  /** What it gives or takes at the most. One bulb is 1. */ n?: number; /** How much it keeps (bulb hours, or bottles of water). */ keeps?: number;
};
export const LINES = 6;
export const PARTS = {
  generator: { name: 'Generator', medium: 'power', role: 'source', ins: 0, outs: 1, n: 6 }, panel: { name: 'Solar panel', medium: 'power', role: 'source', ins: 0, outs: 1, n: 2 }, battery: { name: 'Battery', medium: 'power', role: 'store', ins: 1, outs: 1, n: 2, keeps: 6 },
  merger: { name: 'Merger', medium: 'power', role: 'join', ins: 4, outs: 1 }, splitter: { name: 'Splitter', medium: 'power', role: 'split', ins: 1, outs: 4 }, breaker: { name: 'Breaker box', medium: 'power', role: 'box', ins: 1, outs: LINES },
  /** What stands near it hangs on it without a cable you see (`hang`). */ outlet: { name: 'Outlet', medium: 'power', role: 'split', ins: 1, outs: 8 },
  lamp: { name: 'Lamp', medium: 'power', role: 'use', ins: 1, outs: 0, n: 1 }, fridge: { name: 'Fridge', medium: 'power', role: 'use', ins: 1, outs: 0, n: 1 }, freezer: { name: 'Freezer', medium: 'power', role: 'use', ins: 1, outs: 0, n: 2 }, flood: { name: 'Floodlight', medium: 'power', role: 'use', ins: 1, outs: 0, n: 3 }, heater: { name: 'Heater', medium: 'power', role: 'use', ins: 1, outs: 0, n: 4 },
  /** Takes power, and gives water in the other net while it has enough: see `pumps`. */ pump: { name: 'River pump', medium: 'power', role: 'use', ins: 1, outs: 0, n: 2 },
  intake: { name: 'Pump outlet', medium: 'water', role: 'source', ins: 0, outs: 1, n: 6 }, barrel: { name: 'Rain barrel', medium: 'water', role: 'source', ins: 0, outs: 1, n: 0.5 }, tank: { name: 'Tank', medium: 'water', role: 'store', ins: 1, outs: 1, n: 6, keeps: 30 },
  tee: { name: 'T-piece', medium: 'water', role: 'join', ins: 3, outs: 1 }, fork: { name: 'T-piece', medium: 'water', role: 'split', ins: 1, outs: 3 }, sprinkler: { name: 'Sprinkler', medium: 'water', role: 'use', ins: 1, outs: 0, n: 2 }, tap: { name: 'Tap', medium: 'water', role: 'use', ins: 1, outs: 0, n: 1 },
} as const satisfies Record<string, Part>;
export type PartId = keyof typeof PARTS;
export const PART_IDS = Object.keys(PARTS) as PartId[];
const part = (id: PartId): Part => PARTS[id];

/** One of the six: the first is the last to go dark. `strain`: how long it has carried too much (game hours). */
export type Wire = { name: string; on: boolean; tripped: boolean; strain: number };
export type Piece = { id: number; part: PartId; x: number; y: number; z: number; /** Switched off by hand. */ off?: true; /** What is in a battery or a tank, or how many hours of gas. */ left?: number; lines?: Wire[] };
/** From an "out" of one to an "in" of another, both counted from 0. */
export type Cable = { from: number; out: number; to: number; into: number };
export type Grid = { pieces: Piece[]; cables: Cable[] };
/** What the sky is like. `gloom`: 0 broken cloud, 1 low and dark (`land/world/lighting.ts`). `pumps`: which intakes have a pump that runs. */
export type Sky = { hour: number; gloom: number; pumps?: ReadonlySet<number> };

/** How long a cable may be (m), how much one line carries, how long it flickers before it trips (game hours: four seconds), and how far an outlet reaches (m). */
export const LONG = 20, CARRIES = 6, FLICKERS = 4 / 60, REACH = 5;
export const newLines = (): Wire[] => Array.from({ length: LINES }, (_, i) => ({ name: `Line ${i + 1}`, on: true, tripped: false, strain: 0 }));
export const placed = (id: number, of: PartId, at: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 }): Piece => ({ id, part: of, x: at.x, y: at.y, z: at.z, ...(part(of).keeps ? { left: 0 } : {}), ...(part(of).role === 'box' ? { lines: newLines() } : {}) });

/** What a panel gets of the sun, 0 to 1: by how high it stands and how heavy the sky hangs. */
export function sunOn({ hour, gloom }: Pick<Sky, 'hour' | 'gloom'>): number { const high = Math.min(1, Math.max(0, sunDirection(hour).y) / 0.9); return high * (1 - 0.7 * Math.min(1, Math.max(0, (gloom - 0.2) / 0.8))); }
/** What it gives right now. */
export function gives(p: Piece, sky: Sky): number {
  const { n = 0, role } = part(p.part); if (role !== 'source' || p.off) return 0;
  return p.part === 'panel' ? n * sunOn(sky) : p.part === 'generator' ? ((p.left ?? 0) > 0 ? n : 0) : p.part === 'intake' ? (sky.pumps?.has(p.id) ? n : 0) : p.part === 'barrel' ? n * (0.4 + 0.6 * sky.gloom) : n;
}

const into = (g: Grid, id: number) => g.cables.filter((c) => c.to === id);
/** Would this go round in a circle? */
const loops = (g: Grid, c: Cable): boolean => { const seen = new Set<number>(), up = (id: number): boolean => { if (id === c.to) return true; if (seen.has(id)) return false; seen.add(id); return into(g, id).some((k) => up(k.from)); }; return up(c.from); };
/** Puts a cable on. Why not, or ''. */
export function connect(g: Grid, c: Cable): string {
  const a = g.pieces.find((p) => p.id === c.from), b = g.pieces.find((p) => p.id === c.to); if (!a || !b || a === b) return 'That does not go together';
  const from = part(a.part), to = part(b.part); if (from.medium !== to.medium) return from.medium === 'power' ? 'That is for water, not for power' : 'That is for power, not for water';
  if (!(c.out >= 0 && c.out < from.outs)) return `Nothing comes out of the ${from.name.toLowerCase()} there`; if (!(c.into >= 0 && c.into < to.ins)) return `Nothing goes into the ${to.name.toLowerCase()} there`;
  if (g.cables.some((k) => (k.from === c.from && k.out === c.out) || (k.to === c.to && k.into === c.into))) return 'There is one on it already';
  if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > LONG) return `Too far. It reaches ${LONG} m`; if (loops(g, c)) return 'That goes round in a circle';
  g.cables.push({ from: c.from, out: c.out, to: c.to, into: c.into }); return '';
}
/** The next free place for a cable on this side of it, or null. */
export const free = (g: Grid, p: Piece, side: 'out' | 'into'): number | null => { const n = side === 'out' ? part(p.part).outs : part(p.part).ins; for (let i = 0; i < n; i++) if (!g.cables.some((c) => (side === 'out' ? c.from === p.id && c.out === i : c.to === p.id && c.into === i))) return i; return null; };
export const cut = (g: Grid, c: Cable): void => { g.cables = g.cables.filter((k) => !(k.from === c.from && k.out === c.out)); };
/** It is gone, and every cable on it. */
export const remove = (g: Grid, id: number): void => { g.pieces = g.pieces.filter((p) => p.id !== id); g.cables = g.cables.filter((c) => c.from !== id && c.to !== id); };

/** What hangs on an outlet without a cable of its own: the nearest one within reach, in the same room. */
export function hang<T extends { id: number; x: number; y: number; z: number }>(outlets: readonly T[], uses: readonly T[], same: (a: T, b: T) => boolean = () => true): Map<number, number> {
  const out = new Map<number, number>(); for (const u of uses) { let near = REACH, at: T | null = null; for (const o of outlets) { const d = Math.hypot(o.x - u.x, o.y - u.y, o.z - u.z); if (d <= near && same(o, u)) { near = d; at = o; } } if (at) out.set(u.id, at.id); } return out;
}

export type Flow = {
  /** 0 to 1 of what each one needs. */ got: Map<number, number>; /** What each line of a box carries, and what is asked of it. */ lines: Map<number, { has: number; wants: number }[]>;
  /** What the sources give, what is used, and what goes into the stores and comes out of them. */ made: number; used: number; fills: Map<number, number>; drains: Map<number, number>;
};
/** Who gets how much at this moment. The order: the lines of the box from the first to the last, then whoever was placed first. `last`: how long this has to do for (h), so that a nearly empty battery does not promise too much. */
export function flow(g: Grid, sky: Sky, last = 1 / 60): Flow {
  const by = new Map(g.pieces.map((p) => [p.id, p])), rest = new Map<number, number>(), out = new Map<number, number>(), carried = new Map<string, number>(), got = new Map<number, number>(), lines: Flow['lines'] = new Map(), fills = new Map<number, number>(), drains = new Map<number, number>(); let made = 0, used = 0;
  for (const p of g.pieces) { const { role, n = 0 } = part(p.part); if (role === 'source') { const k = gives(p, sky); rest.set(p.id, k); made += k; } else if (role === 'store') out.set(p.id, p.off ? 0 : Math.min(n, (p.left ?? 0) / last)); if (role === 'box') lines.set(p.id, Array.from({ length: LINES }, () => ({ has: 0, wants: 0 }))); }
  /** Every way up from here: which sources or stores are at the end, and through which lines it goes. Null in `via`: a breaker is off on the way. */
  const up = (id: number, of: Role, seen = new Set<number>()): { id: number; via: string[] }[] => into(g, id).flatMap((c) => {
    const p = by.get(c.from); if (!p || seen.has(p.id)) return []; const { role } = part(p.part), on = new Set(seen).add(p.id);
    if (role === 'source') return of === 'source' ? [{ id: p.id, via: [] }] : [];
    if (role === 'box') { const w = p.lines?.[c.out]; if (p.off || !w || !w.on || w.tripped) return []; return up(p.id, of, on).map((k) => ({ ...k, via: [...k.via, `${p.id} ${c.out}`] })); }
    const more = p.off ? [] : up(p.id, of, on); return role === 'store' && of === 'store' ? [...more, { id: p.id, via: [] }] : more;
  });
  /** Takes up to `n` from the ends of those ways. */
  const draw = (ways: { id: number; via: string[] }[], from: Map<number, number>, n: number): number => { let had = 0; for (const w of ways) { const k = Math.min(n - had, from.get(w.id) ?? 0); if (k <= 1e-9) continue; from.set(w.id, from.get(w.id)! - k); if (from === out) drains.set(w.id, (drains.get(w.id) ?? 0) + k); for (const v of w.via) carried.set(v, (carried.get(v) ?? 0) + k); had += k; } return had; };
  /** The place in the order: the line it hangs on, whatever is in between. */
  const rank = (id: number, seen = new Set<number>()): number => { let best = LINES; for (const c of into(g, id)) { const p = by.get(c.from); if (!p || seen.has(p.id)) continue; seen.add(p.id); best = Math.min(best, part(p.part).role === 'box' ? c.out : rank(p.id, seen)); } return best; };
  const asked = (id: number, n: number, seen = new Set<number>()) => { for (const c of into(g, id)) { const p = by.get(c.from); if (!p || seen.has(p.id)) continue; seen.add(p.id); if (part(p.part).role === 'box') { lines.get(p.id)![c.out].wants += n; } asked(p.id, n, seen); } };
  const uses = g.pieces.filter((p) => part(p.part).role === 'use').map((p, i) => ({ p, i, at: rank(p.id) })).sort((a, b) => a.at - b.at || a.i - b.i);
  for (const { p } of uses) { const n = part(p.part).n ?? 0; if (p.off || !n) { got.set(p.id, 0); continue; } asked(p.id, n); const first = draw(up(p.id, 'source'), rest, n), had = first + draw(up(p.id, 'store'), out, n - first); got.set(p.id, Math.min(1, had / n)); used += had; }
  // what is left over goes into what keeps it, evenly round
  const stores = g.pieces.filter((p) => part(p.part).role === 'store' && !p.off); for (let round = 0; round < 3; round++) for (const p of stores) { const { keeps = 0 } = part(p.part), room = Math.max(0, (keeps - (p.left ?? 0)) / last + (drains.get(p.id) ?? 0) - (fills.get(p.id) ?? 0)), share = round < 2 ? room / 2 : room, ways = up(p.id, 'source'), all = ways.reduce((s, w) => s + (rest.get(w.id) ?? 0), 0), k = draw(ways, rest, Math.min(share, round < 2 ? all / Math.max(1, stores.length) : all)); if (k) fills.set(p.id, (fills.get(p.id) ?? 0) + k); }
  for (const [id, all] of lines) all.forEach((l, i) => { l.has = carried.get(`${id} ${i}`) ?? 0; });
  return { got, lines, made, used, fills, drains };
}
/** Time goes by. Batteries and tanks fill and empty, gas burns, and a line that carries too much trips. Which boxes and lines did. */
export function pass(g: Grid, hours: number, sky: (ahead: number) => Sky): { id: number; line: number }[] {
  const trips: { id: number; line: number }[] = []; let t = 0;
  while (hours - t > 1e-9) {
    const dt = Math.min(0.25, hours - t), now = sky(t), f = flow(g, now, dt);
    for (const p of g.pieces) {
      const { role, keeps = 0 } = part(p.part);
      if (role === 'store') p.left = Math.min(keeps, Math.max(0, (p.left ?? 0) + ((f.fills.get(p.id) ?? 0) - (f.drains.get(p.id) ?? 0)) * dt));
      else if (p.part === 'generator' && !p.off) p.left = Math.max(0, (p.left ?? 0) - dt);
      else if (p.lines) f.lines.get(p.id)!.forEach((l, i) => { const w = p.lines![i]; if (!w.on || w.tripped) return; w.strain = l.has > CARRIES + 1e-6 ? w.strain + dt : 0; if (w.strain >= FLICKERS) { w.tripped = true; w.strain = 0; trips.push({ id: p.id, line: i }); } });
    }
    t += dt;
  }
  return trips;
}
/** You flip it. */
export const flip = (w: Wire): void => { if (w.tripped) { w.tripped = false; w.strain = 0; w.on = true; } else w.on = !w.on; };
/** How many hours the batteries still last at this rate, or null while they do not empty. */
export function lasts(g: Grid, f: Flow): number | null { const out = [...f.drains.values()].reduce((s, n) => s + n, 0) - [...f.fills.values()].reduce((s, n) => s + n, 0); return out <= 1e-6 ? null : g.pieces.reduce((s, p) => s + (f.drains.has(p.id) ? p.left ?? 0 : 0), 0) / out; }
/** What is wrong with it, in words, or ''. */
export function trouble(g: Grid, p: Piece, f: Flow): string {
  const { role, name, n = 0, medium } = part(p.part), it = name.toLowerCase(), bits = (k: number) => `${Math.max(1, Math.ceil(k - 1e-6))}`; if (p.off) return `The ${it} is switched off`; if (role !== 'source' && !into(g, p.id).length) return `Nothing comes into the ${it}`;
  if (role === 'box') { const i = p.lines!.findIndex((w) => w.tripped); return i < 0 ? '' : `${p.lines![i].name} tripped: too much on it`; }
  if (role !== 'use') return ''; const has = f.got.get(p.id) ?? 0; return has >= 1 - 1e-6 ? '' : has <= 0 ? `The ${it} gets no ${medium}` : `The ${it} needs ${bits(n * (1 - has))} more`;
}

/** Out of a save: whatever makes sense, and nothing else. */
export function gridOf(v: unknown): Grid {
  const bag = (x: unknown) => (x && typeof x === 'object' ? x : {}) as Record<string, unknown>, list = (x: unknown) => (Array.isArray(x) ? x : []), num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x), g: Grid = { pieces: [], cables: [] };
  for (const o of list(bag(v).pieces).slice(0, 400)) {
    const p = bag(o), { id, x, y, z } = p; if (!Number.isInteger(id) || g.pieces.some((q) => q.id === id) || !Object.hasOwn(PARTS, String(p.part)) || !num(x) || !num(y) || !num(z) || Math.abs(x) > 800 || Math.abs(z) > 800) continue;
    const now = placed(id as number, p.part as PartId, { x, y, z }), { keeps } = part(now.part); if (p.off === true) now.off = true; if (num(p.left)) { if (keeps) now.left = Math.min(keeps, Math.max(0, p.left)); else if (now.part === 'generator') now.left = Math.min(48, Math.max(0, p.left)); }
    if (now.lines) list(p.lines).slice(0, LINES).forEach((l, i) => { const w = bag(l); now.lines![i] = { name: typeof w.name === 'string' && w.name.trim() ? w.name.trim().slice(0, 18) : now.lines![i].name, on: w.on !== false, tripped: w.tripped === true, strain: 0 }; }); g.pieces.push(now);
  }
  for (const o of list(bag(v).cables).slice(0, 800)) { const { from, out, to, into: at } = bag(o); if ([from, out, to, at].every((n) => Number.isInteger(n))) connect(g, { from, out, to, into: at } as Cable); }
  return g;
}
