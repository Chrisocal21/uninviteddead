/** Looks after your homes: which ring each fire and workbench makes, what every bench has to keep up, and what the days do to it. Pure rules, no drawing. */
import type { Placed } from '../build/furnish';
import { costOf, type Piece } from '../build/pieces';
import { strengthOf } from '../build/siege';
import type { Cost } from '../build/stuff';
import type { Pt } from '../land/valley/types';
import { along } from '../world/plots';
import { COST, type Way } from '../world/ways';
import { added, daysLeft, groundIn, houseCost, keepUp, loadOf, weathered } from './bench';
import { ringsOf, within, yardOf, type Burns, type Ring } from './circle';

/** Foundations whose edges are this near belong to one house (m). */
const NEXT = 0.7;
/** The outline of each house you built yourself: round all of its foundations. */
export function builtHouses(floors: readonly Pick<Piece, 'x' | 'z' | 'w' | 'd' | 'yaw'>[]): Pt[][] {
  const left = [...floors], out: Pt[][] = []; while (left.length) {
    const house = [left.pop()!]; for (let i = 0; i < house.length; i++) for (let k = left.length - 1; k >= 0; k--) if (Math.hypot(left[k].x - house[i].x, left[k].z - house[i].z) < (Math.max(left[k].w, left[k].d) + Math.max(house[i].w, house[i].d)) / 2 + NEXT) house.push(...left.splice(k, 1));
    out.push(hull(house.flatMap((f) => { const c = Math.cos(f.yaw), s = Math.sin(f.yaw); return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => { const u = (a * f.w) / 2, v = (b * f.d) / 2; return { x: f.x + u * c + v * s, z: f.z - u * s + v * c }; }); })));
  } return out;
}
/** A band round all of them. */
function hull(all: Pt[]): Pt[] {
  const p = [...all].sort((a, b) => a.x - b.x || a.z - b.z), half = (q: Pt[]) => { const h: Pt[] = []; for (const c of q) { while (h.length > 1) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x) > 1e-9) break; h.pop(); } h.push(c); } h.pop(); return h; }; return [...half(p), ...half(p.reverse())];
}

export type Home = { bench: Placed; ring: Ring; pieces: Piece[]; ways: Way[]; load: Cost; /** How many days it lasts yet. */ left: number };
/** How often what the days cost is worked out (days). */
const STEP = 1 / 48;
export function createKeeper(o: { /** The town's houses, by their outlines. */ houses: readonly (readonly Pt[])[]; fires: readonly (Pt & Burns & { y: number })[]; benches(): Placed[]; /** What you built yourself. */ pieces(): readonly Piece[]; /** Goes up with every change to them. */ turns(): number; ways: readonly Way[]; hours(): number }) {
  let at = -1, mine: Pt[][] = [], owed = 0, covered = new Set<Way>(); const mid = (w: Way) => along(w.side, (w.hole.from + w.hole.to) / 2);
  const houses = () => { if (at !== o.turns()) { at = o.turns(); mine = builtHouses(o.pieces().filter((p) => p.kind === 'foundation')); } return [...o.houses, ...mine]; };
  /** Every home, and what belongs to it. Where two rings overlap, the bench that stood there first looks after it. */
  const homes = (): Home[] => {
    const all = houses(), pieces = new Set(o.pieces()), ways = new Set(o.ways.filter((w) => w.boards > 0)); return o.benches().map((bench) => {
      const ring = ringsOf([], [bench], all, 0)[0], in_ = [ring], p = [...pieces].filter((q) => within(q, in_)), w = [...ways].filter((q) => within(mid(q), in_)); for (const q of p) pieces.delete(q); for (const q of w) ways.delete(q);
      const house = yardOf(bench, o.houses), boards = w.reduce((n, q) => n + q.boards, 0), load = loadOf(added(house ? houseCost(groundIn(house)) : {}, ...p.map((q) => costOf(q.kind, q.mat)), { plank: boards * COST.board.plank, nails: boards * COST.board.nails }));
      return { bench, ring, pieces: p, ways: w, load, left: daysLeft(bench.more!.upkeep, load, bench.more!.due) };
    });
  };
  return {
    rings: (): Ring[] => ringsOf(o.fires, o.benches(), houses(), o.hours()),
    homes,
    /** The boards a bench looks after: they do not age like the others. */ get covered(): ReadonlySet<Way> { return covered; },
    /** Time goes by. `lead`: it is your game, so you take the material out. What happened since last time, or null if it is not time yet: how long each board was left alone (days), and how much each piece has lost now. */
    pass(days: number, lead: boolean): { bare: Map<Way, number>; hurt: [Piece, number][] } | null {
      owed += Math.max(0, days); if (owed < STEP) return null; const gone = owed, bare = new Map<Way, number>(), hurt: [Piece, number][] = []; owed = 0; covered = new Set();
      for (const h of homes()) {
        const m = h.bench.more!, got = lead ? keepUp(m.upkeep, h.load, m.due, gone) : { kept: Math.min(gone, h.left), due: m.due }, alone = gone - got.kept; m.due = got.due; for (const w of h.ways) { covered.add(w); if (alone > 0) bare.set(w, alone); }
        if (lead) for (const p of h.pieces) { const was = p.hurt ?? 0, is = weathered(was, strengthOf(p), got.kept, alone); if (Math.abs(is - was) > 1e-6) hurt.push([p, is]); }
      } return { bare, hurt };
    },
  };
}
