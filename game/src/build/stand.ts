/** What you bump into, stand on and hit your head on in anything made of the kit. Pure rules, no drawing. */
import type { Solid } from '../gun/cast';
import type { Pt } from '../land/valley/types';
import { climbs, type Climb } from '../world/climbs';
import { pierced, type Hole } from '../world/inside';
import { DECK, DEEP, STOREY, THICK, at, deckOn, edges, groundUnder, into, isDeck, isRoof, isWall, over, pitch, type Land, type Piece } from './pieces';

/** How high a step you take without climbing (m). */
const STEP = 0.5, SLICES = 5, BUCKET = 6;
/** The opening in a wall, seen from outside from its left end. */
export const holeOf = (p: Piece): Hole | null => (p.kind === 'door' ? { from: p.w / 2 - 0.65, to: p.w / 2 + 0.65, y0: 0, y1: 2.1 } : p.kind === 'window' ? { from: p.w / 2 - 0.5, to: p.w / 2 + 0.5, y0: 0.9, y1: 2.1 } : null);
const quad = (p: Piece, u0: number, u1: number, v0: number, v1: number): Pt[] => [at(p, u0, v0), at(p, u1, v0), at(p, u1, v1), at(p, u0, v1)];
/** The steps from a door down to the ground: how far down, and how far out they reach. */
export function stepsOf(p: Piece, all: Piece[], heightAt: Land['heightAt']): { drop: number; long: number } | null {
  if (p.kind !== 'door') return null;
  const on = all.find((q) => q.kind === 'foundation' && Math.abs(q.y - p.y) < 0.3 && edges(q).some((e) => Math.hypot(e.x - p.x, e.z - p.z) < 0.35)), out = at(p, 0, 1); if (!on || deckOn(all, at(p, 0, on.d / 2), p.y) || all.some((q) => q.kind === 'foundation' && over(q, out.x, out.z))) return null;
  let long = 0.5, drop = 0;
  for (let i = 0; i < 4; i++) { const g = at(p, 0, long); drop = p.y - heightAt(g.x, g.z); long = 0.5 + 0.3 * Math.ceil(drop / 0.2); }
  return drop > 0.1 && drop < DEEP ? { drop, long } : null;
}
/** Its solid parts, for bullets and for looking at. */
export function solidsOf(p: Piece): Solid[] {
  if (isWall(p.kind)) {
    const h = holeOf(p), wood = p.mat !== 4 && p.mat !== 5, half = p.w / 2, box = (a: number, b: number, y0: number, y1: number): Solid => ({ points: quad(p, a - half, b - half, -THICK, 0), y0: p.y + y0, y1: p.y + y1, wood });
    const list = pierced(p.w, h ? [h] : [], STOREY).map(([a, b, y0, y1]) => box(a, b, y0, y1));
    if (h && p.kind === 'door' && !p.open) list.push(box(h.from, h.to, h.y0, h.y1));
    return list;
  }
  if (p.kind === 'foundation') return [{ points: quad(p, -p.w / 2, p.w / 2, -p.d / 2, p.d / 2), y0: p.y - DEEP - 1, y1: p.y }];
  if (p.kind === 'floor') return [{ points: quad(p, -p.w / 2, p.w / 2, -p.d / 2, p.d / 2), y0: p.y - DECK, y1: p.y, wood: true }];
  if (p.kind === 'stairs') return Array.from({ length: SLICES }, (_, i) => ({ points: quad(p, -p.w / 2, p.w / 2, p.d / 2 - ((i + 1) * p.d) / SLICES, p.d / 2 - (i * p.d) / SLICES), y0: p.y, y1: p.y + (STOREY * (i + 0.5)) / SLICES, wood: true }));
  return [];
}
/** What stops a body from the side: less than the solid where a foot could step up on it. */
function sidesOf(p: Piece): Climb[] {
  if (p.kind === 'floor' || isRoof(p.kind)) return [];
  if (isWall(p.kind)) return solidsOf(p);
  if (p.kind === 'foundation') return solidsOf(p).map((s) => ({ ...s, y1: s.y1 - STEP + 0.05 }));
  return solidsOf(p).map((s, i) => ({ ...s, y1: p.y + (STOREY * i) / SLICES - 0.45 })).filter((s) => s.y1 > s.y0);
}

export function standOf(all: Piece[], heightAt: Land['heightAt']) {
  const solids = all.flatMap(solidsOf), steps = all.flatMap((p) => { const s = stepsOf(p, all, heightAt); return s ? [{ p, ...s }] : []; });
  const flights: Climb[] = steps.flatMap(({ p, drop, long }) => { const n = Math.max(1, Math.round((long - 0.5) / 0.3)); return Array.from({ length: n }, (_, i) => ({ points: quad(p, -0.85, 0.85, i ? 0.5 + (i - 1) * 0.3 : 0, 0.5 + i * 0.3), y0: p.y - drop - 1, y1: p.y - (drop * (i + 1)) / n - 0.4 })).filter((s) => s.y1 > p.y - drop); });
  const sides = climbs([...all.flatMap(sidesOf), ...flights]), tops = climbs(all.filter((p) => isDeck(p.kind) || isWall(p.kind)).flatMap(solidsOf));
  const cells = new Map<string, Piece[]>(), cell = (v: number) => Math.floor(v / BUCKET), doors = new Map<string, typeof steps>();
  const file = <T,>(m: Map<string, T[]>, x: number, z: number, r: number, v: T) => { for (let j = cell(z - r); j <= cell(z + r); j++) for (let i = cell(x - r); i <= cell(x + r); i++) { const k = `${i},${j}`; (m.get(k) ?? m.set(k, []).get(k)!).push(v); } };
  for (const p of all) if (!isWall(p.kind)) file(cells, p.x, p.z, Math.hypot(p.w, p.d) / 2, p);
  for (const s of steps) file(doors, s.p.x, s.p.z, s.long + 1, s);
  const here = (x: number, z: number) => (cells.get(`${cell(x)},${cell(z)}`) ?? []).filter((p) => over(p, x, z));
  const floorAt = (x: number, z: number, feet = Infinity) => {
    let y = -Infinity; const most = feet + STEP + 0.05;
    for (const p of here(x, z)) {
      if (feet === Infinity && p.kind !== 'foundation') continue; // the dead keep to the ground
      const top = isDeck(p.kind) ? p.y : p.kind === 'stairs' ? p.y + STOREY * (0.5 - into(p, x, z).v / p.d) : p.y + pitch(p, into(p, x, z).v) + 0.1;
      if (top <= most && top > y) y = top;
    }
    for (const { p, drop, long } of doors.get(`${cell(x)},${cell(z)}`) ?? []) { const { u, v } = into(p, x, z); if (Math.abs(u) < 0.85 && v > -0.1 && v < long) { const top = p.y - drop * Math.max(0, (v - 0.4) / (long - 0.4)); if (top <= most && top > y) y = top; } }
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
    edge(x: number, z: number, r = 0.3) {
      const f = here(x, z).find((p) => p.kind === 'foundation'); if (!f || f.y - heightAt(x, z) < STEP) return false;
      return [[r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => f.y - Math.max(heightAt(x + a, z + b), floorAt(x + a, z + b)) > STEP);
    },
  };
}
export type Stand = ReturnType<typeof standOf>;
/** How far down a foundation goes. */
export const footing = (p: Piece, heightAt: Land['heightAt']) => p.y - groundUnder(p, heightAt).lo + 0.5;
