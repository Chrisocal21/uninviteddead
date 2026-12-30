/** What you bump into, stand on and hit your head on in anything made of the kit. Pure rules, no drawing. */
import type { Solid } from '../gun/cast';
import type { Pt } from '../land/valley/types';
import { climbs, type Climb } from '../world/climbs';
import { pierced, type Hole } from '../world/inside';
import { DECK, DEEP, LOW, POST, RAIL, STOREY, THICK, at, deckOn, edges, filed, groundUnder, into, isDeck, isRoof, isWall, onEdge, over, pitch, skinsOf, type Kind, type Land, type Piece } from './pieces';

/** How high a step you take without climbing (m). */
const STEP = 0.5, SLICES = 5, BUCKET = 6;
/** The opening in a wall, seen from outside from its left end. */
const HOLES: Partial<Record<Kind, [half: number, y0: number, y1: number]>> = { door: [0.65, 0, 2.1], window: [0.5, 0.9, 2.1], arch: [1, 0, 2.2], wide: [1.05, 0.75, 2.15] };
export const holeOf = (p: Piece): Hole | null => { const h = HOLES[p.kind]; return h ? { from: p.w / 2 - h[0], to: p.w / 2 + h[0], y0: h[1], y1: h[2] } : null; };
const quad = (p: Piece, u0: number, u1: number, v0: number, v1: number): Pt[] => [at(p, u0, v0), at(p, u1, v0), at(p, u1, v1), at(p, u0, v1)];
type Steps = { drop: number; long: number; /** To each side of the middle. */ half: number };
/** The steps from a door down to the ground, or front steps of their own: how far down, and how far out they reach. */
export function stepsOf(p: Piece, all: Piece[], heightAt: Land['heightAt']): Steps | null {
  const down = (half: number): Steps | null => { let long = 0.5, drop = 0; for (let i = 0; i < 4; i++) { const g = at(p, 0, long); drop = p.y - heightAt(g.x, g.z); long = 0.5 + 0.3 * Math.ceil(drop / 0.2); } return drop > 0.1 && drop < DEEP ? { drop, long, half } : null; };
  if (p.kind === 'steps') return down(p.w / 2 - 0.03); if (p.kind !== 'door') return null;
  const on = all.find((q) => q.kind === 'foundation' && Math.abs(q.y - p.y) < 0.3 && edges(q).some((e) => Math.hypot(e.x - p.x, e.z - p.z) < 0.35)), out = at(p, 0, 1); if (!on || deckOn(all, at(p, 0, on.d / 2), p.y) || all.some((q) => (q.kind === 'foundation' && over(q, out.x, out.z)) || (q.kind === 'steps' && Math.hypot(q.x - p.x, q.z - p.z) < 0.35))) return null;
  return down(0.85);
}
/** Its solid parts, for bullets and for looking at. */
export function solidsOf(p: Piece): Solid[] {
  if (isWall(p.kind)) {
    const h = holeOf(p), wood = skinsOf(p.kind)[p.mat]?.sort !== 'stone', half = p.w / 2, box = (a: number, b: number, y0: number, y1: number): Solid => ({ points: quad(p, a - half, b - half, -THICK, 0), y0: p.y + y0, y1: p.y + y1, wood });
    const list = pierced(p.w, h ? [h] : [], STOREY).map(([a, b, y0, y1]) => box(a, b, y0, y1));
    if (h && p.kind === 'door' && !p.open) list.push(box(h.from, h.to, h.y0, h.y1));
    return list;
  }
  if (p.kind === 'half') return [{ points: quad(p, -p.w / 2, p.w / 2, -THICK, 0), y0: p.y, y1: p.y + LOW, wood: skinsOf(p.kind)[p.mat]?.sort !== 'stone' }];
  if (p.kind === 'rail') return [{ points: quad(p, -p.w / 2, p.w / 2, -0.12, -0.04), y0: p.y + RAIL - 0.08, y1: p.y + RAIL, wood: true }]; // a shot goes through between the bars
  if (p.kind === 'post') return [{ points: quad(p, -POST / 2, POST / 2, -POST / 2, POST / 2), y0: p.y, y1: p.y + STOREY, wood: true }];
  if (p.kind === 'foundation') return [{ points: quad(p, -p.w / 2, p.w / 2, -p.d / 2, p.d / 2), y0: p.y - DEEP - 1, y1: p.y }];
  if (p.kind === 'floor') return [{ points: quad(p, -p.w / 2, p.w / 2, -p.d / 2, p.d / 2), y0: p.y - DECK, y1: p.y, wood: true }];
  if (p.kind === 'stairs') return Array.from({ length: SLICES }, (_, i) => ({ points: quad(p, -p.w / 2, p.w / 2, p.d / 2 - ((i + 1) * p.d) / SLICES, p.d / 2 - (i * p.d) / SLICES), y0: p.y, y1: p.y + (STOREY * (i + 0.5)) / SLICES, wood: true }));
  return [];
}
/** A railing, for a body: all of it. */
const bar = (p: Piece): Climb => ({ points: quad(p, -p.w / 2, p.w / 2, -0.12, -0.04), y0: p.y, y1: p.y + RAIL });
/** What stops a body from the side: less than the solid where a foot could step up on it. */
function sidesOf(p: Piece): Climb[] {
  if (p.kind === 'floor' || p.kind === 'steps' || isRoof(p.kind)) return [];
  if (p.kind === 'rail') return [bar(p)]; if (onEdge(p.kind) || p.kind === 'post') return solidsOf(p);
  if (p.kind === 'foundation') return solidsOf(p).map((s) => ({ ...s, y1: s.y1 - STEP + 0.05 }));
  return solidsOf(p).map((s, i) => ({ ...s, y1: p.y + (STOREY * i) / SLICES - 0.45 })).filter((s) => s.y1 > s.y0);
}

/** `near`: everything that stands round these, if they are only a part of it. */
export function standOf(all: Piece[], heightAt: Land['heightAt'], near: (p: Pt, r?: number) => Piece[] = filed(all)) {
  const by = near, solids = all.flatMap(solidsOf), steps = all.flatMap((p) => { const s = p.kind === 'door' || p.kind === 'steps' ? stepsOf(p, by(p, 7), heightAt) : null; return s ? [{ p, ...s }] : []; });
  const flights: Climb[] = steps.flatMap(({ p, drop, long, half }) => { const n = Math.max(1, Math.round((long - 0.5) / 0.3)); return Array.from({ length: n }, (_, i) => ({ points: quad(p, -half, half, i ? 0.5 + (i - 1) * 0.3 : 0, 0.5 + i * 0.3), y0: p.y - drop - 1, y1: p.y - (drop * (i + 1)) / n - 0.4 })).filter((s) => s.y1 > p.y - drop); });
  const sides = climbs([...all.flatMap(sidesOf), ...flights]), tops = climbs(all.flatMap((p) => (isDeck(p.kind) || isWall(p.kind) || p.kind === 'half' ? solidsOf(p) : p.kind === 'rail' ? [bar(p)] : [])));
  const cells = new Map<string, Piece[]>(), cell = (v: number) => Math.floor(v / BUCKET), doors = new Map<string, typeof steps>();
  const file = <T,>(m: Map<string, T[]>, x: number, z: number, r: number, v: T) => { for (let j = cell(z - r); j <= cell(z + r); j++) for (let i = cell(x - r); i <= cell(x + r); i++) { const k = `${i},${j}`; (m.get(k) ?? m.set(k, []).get(k)!).push(v); } };
  for (const p of all) if (isDeck(p.kind) || isRoof(p.kind) || p.kind === 'stairs') file(cells, p.x, p.z, Math.hypot(p.w, p.d) / 2, p);
  for (const s of steps) file(doors, s.p.x, s.p.z, s.long + 1, s);
  const here = (x: number, z: number) => (cells.get(`${cell(x)},${cell(z)}`) ?? []).filter((p) => over(p, x, z));
  const floorAt = (x: number, z: number, feet = Infinity) => {
    let y = -Infinity; const most = feet + STEP + 0.05;
    for (const p of here(x, z)) {
      if (feet === Infinity && p.kind !== 'foundation') continue; // the dead keep to the ground
      const top = isDeck(p.kind) ? p.y : p.kind === 'stairs' ? p.y + STOREY * (0.5 - into(p, x, z).v / p.d) : p.y + pitch(p, into(p, x, z).v) + 0.1;
      if (top <= most && top > y) y = top;
    }
    for (const { p, drop, long, half } of doors.get(`${cell(x)},${cell(z)}`) ?? []) { const { u, v } = into(p, x, z); if (Math.abs(u) < half && v > -0.1 && v < long) { const top = p.y - drop * Math.max(0, (v - 0.4) / (long - 0.4)); if (top <= most && top > y) y = top; } }
    return y;
  };
  return {
    solids, floorAt, push: sides.push, topAt: tops.topAt,
    /** The underside of whatever is over your head. */
    roofAt(x: number, z: number, feet: number) {
      let y = Infinity;
      for (const p of here(x, z)) { if (p.kind === 'foundation' || p.kind === 'stairs') continue; const under = p.kind === 'floor' ? p.y - DECK : p.y + pitch(p, into(p, x, z).v) - 0.12; if (under > feet + 0.6 && under < y) y = under; }
      return y;
    },
    /** On or in something built. */
    covers: (x: number, z: number) => here(x, z).length > 0,
    /** The edge of a foundation too high to step off: no way through on foot. */
    edge(x: number, z: number, r = 0.3, floor: (x: number, z: number) => number = floorAt) {
      const f = here(x, z).find((p) => p.kind === 'foundation'); if (!f || f.y - heightAt(x, z) < STEP) return false;
      return [[r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => f.y - Math.max(heightAt(x + a, z + b), floor(x + a, z + b)) > STEP);
    },
  };
}
export type Stand = ReturnType<typeof standOf>;
/** Everything built, house by house, so a door that swings does not mean working out the whole street again. `groupOf`: which house a piece is part of; whatever you build is one more. */
export function standsOf(all: Piece[], heightAt: Land['heightAt'], groupOf: (p: Piece) => number) {
  type Lot = { stand: Stand; x0: number; x1: number; z0: number; z1: number };
  const lots = new Map<number, Lot>(); let list: Lot[] = [], solids: Solid[] = [];
  const make = (only?: Set<number>) => {
    const by = filed(all), groups = new Map<number, Piece[]>(); for (const p of all) { const g = groupOf(p); if (!only || only.has(g)) (groups.get(g) ?? groups.set(g, []).get(g)!).push(p); }
    for (const g of only ?? [...lots.keys()]) if (!groups.has(g)) lots.delete(g);
    for (const [g, ps] of groups) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of ps) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } const m = 9; lots.set(g, { stand: standOf(ps, heightAt, by), x0: x0 - m, x1: x1 + m, z0: z0 - m, z1: z1 + m }); } // steps and roofs reach out past the walls
    list = [...lots.values()]; solids = list.flatMap((l) => l.stand.solids);
  }; make();
  const on = (l: Lot, x: number, z: number) => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1;
  const floorAt = (x: number, z: number, feet = Infinity) => { let y = -Infinity; for (const l of list) if (on(l, x, z)) y = Math.max(y, l.stand.floorAt(x, z, feet)); return y; };
  return {
    get solids() { return solids; }, floorAt,
    /** Again after these came, went, opened or shut. */
    again(changed: Piece[]) { const g = new Set(changed.map(groupOf)); for (const p of changed) for (const [k, l] of lots) if (on(l, p.x, p.z)) g.add(k); make(g); },
    push(x: number, z: number, r: number, feet: number) { let p = null as Pt | null; for (const l of list) if (on(l, x, z)) p = l.stand.push(p?.x ?? x, p?.z ?? z, r, feet) ?? p; return p; },
    topAt(x: number, z: number, most: number) { let y = -Infinity; for (const l of list) if (on(l, x, z)) y = Math.max(y, l.stand.topAt(x, z, most)); return y; },
    roofAt(x: number, z: number, feet: number) { let y = Infinity; for (const l of list) if (on(l, x, z)) y = Math.min(y, l.stand.roofAt(x, z, feet)); return y; },
    covers: (x: number, z: number) => list.some((l) => on(l, x, z) && l.stand.covers(x, z)),
    edge: (x: number, z: number, r = 0.3) => list.some((l) => on(l, x, z) && l.stand.edge(x, z, r, floorAt)),
  };
}
export type Stands = ReturnType<typeof standsOf>;
/** How far down a foundation goes. */
export const footing = (p: Piece, heightAt: Land['heightAt']) => p.y - groundUnder(p, heightAt).lo + 0.5;
