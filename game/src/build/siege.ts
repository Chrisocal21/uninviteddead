/** The dead and what is built of the kit: the rooms in it, the ways into them, what gives first, and what it takes to mend. Pure rules, no drawing. */
import type { Vec } from '../gun/cast';
import type { Pt } from '../land/valley/types';
import { BEAT, BLOW, gapes, holds, type Breach } from '../world/ways';
import { LOW, STOREY, THICK, at, costOf, edgeOn, edges, falls, filed, into, isLow, isPane, isWall, onEdge, over, skinsOf, type Kind, type Land, type Piece } from './pieces';
import { lines, type Cost } from './stuff';
import { holeOf } from './stand';

/** What each piece takes in wood (one blow is 5.75, about 5 a second from one of them). Nothing else is ever hit. */
export const STRENGTH: Partial<Record<Kind, number>> = { wall: 300, window: 200, wide: 200, door: 160, foundation: 600 };
/** What this one takes: brick and steel hold longer. The town's own doors are all alike. */
export const strengthOf = (p: Piece) => (STRENGTH[p.kind] ?? Infinity) * (p.town ? 1 : (skinsOf(p.kind)[p.mat]?.tough ?? 1));
/** Higher than this they do not step up, higher than this they cannot climb in, and higher than this they reach only what the wall stands on (m). */
const STEP = 0.45, CLIMBS = 1.9, ARMS = 1.35;

/** A part of a base with no walls across it. `floor`: the top of its lowest foundation. */
export type Room = { floor: number; cells: Piece[] };
/** A wall, a window, a door, or nothing at all, between two rooms. The way out of it (`side`) is towards `outer`. Null is out in the open. */
export type Gate = Breach & { piece: Piece | null; inner: Room | null; outer: Room | null };
/** A way one of them could go: from which side, and how long the rest takes after it (s). */
export type Chance<T extends Breach = Breach> = { way: T; out: boolean; more: number };

/** The strength it has left, 0 to 1. */
export const sound = (p: Piece) => Math.max(0, 1 - (p.hurt ?? 0) / strengthOf(p));
/** What you get back for it: no more than its share, and never so much that a new one costs less than mending it. */
export const refund = (p: Piece): Cost => { const k = p.gone && p.kind === 'door' ? 0 : sound(p), m = mends(p); return Object.fromEntries(lines(costOf(p.kind, p.mat)).map(([s, all]) => [s, Math.max(0, Math.min(Math.floor(all * k + 1e-6), all - (m?.[s] ?? 0)))])); };
/** What it takes to mend, or null when there is nothing wrong with it. */
export function mends(p: Piece): Cost | null {
  const sort = skinsOf(p.kind)[p.mat]?.sort, stone = sort === 'stone', metal = sort === 'metal'; if (p.kind === 'door' && p.gone) return stone ? { plank: 1, nails: 2 } : metal ? { scrap: 2, nails: 4 } : { plank: 2, nails: 4 };
  const lost = 1 - sound(p); if (lost < 0.001 && !p.gone) return null;
  const big = p.gone || lost > 0.5 ? 1 : 0; if (stone) return { stones: 1 + big }; return { [metal ? 'scrap' : 'plank']: big, nails: lost > 0.25 ? 2 : 1 };
}
export function mend(p: Piece) { if (p.kind === 'door' && p.gone) p.open = false; delete p.hurt; delete p.gone; }
/** One blow. What gave way, if anything did; `down` is what is not there any more, with all it held up. */
export function strike(p: Piece, all: Piece[], by = BLOW): { gave: 'door' | 'glass' | 'wall' | null; down: Piece[] } {
  if (isPane(p.kind) && !p.gone) { p.gone = true; return { gave: 'glass', down: [] }; }
  const most = strengthOf(p); if (!STRENGTH[p.kind] || (p.town && p.kind !== 'door')) return { gave: null, down: [] };
  p.hurt = (p.hurt ?? 0) + by; if (p.hurt < most) return { gave: null, down: [] };
  if (p.kind === 'door') { p.gone = p.open = true; delete p.hurt; return { gave: 'door', down: [] }; }
  return { gave: 'wall', down: [p, ...falls(p, all)] };
}

/** The windows this look or shot goes through before `range` that still have their glass, the nearest first. `d` is one metre long. */
export function panes(all: Piece[], o: Vec, d: Vec, range: number): { p: Piece; t: number }[] {
  const out: { p: Piece; t: number }[] = [];
  for (const p of all) {
    if (!isPane(p.kind) || p.gone) continue;
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), over = d.x * s + d.z * c; if (Math.abs(over) < 1e-6) continue;
    const t = (-THICK / 2 - ((o.x - p.x) * s + (o.z - p.z) * c)) / over; if (t < 0 || t >= range) continue;
    const h = holeOf(p)!, u = into(p, o.x + d.x * t, o.z + d.z * t).u + p.w / 2, y = o.y + d.y * t - p.y;
    if (u > h.from && u < h.to && y > h.y0 && y < h.y1) out.push({ p, t });
  }
  return out.sort((a, b) => a.t - b.t);
}

/** The rooms of everything built, and the ways between them. Made again whenever a piece comes, goes, opens or breaks. */
export function siegeOf(all: Piece[], heightAt: Land['heightAt']) {
  const cells = all.filter((p) => p.kind === 'foundation'), rooms = new Map<Piece, Room>(), seams: { f: Piece; g: Piece | null; e: ReturnType<typeof edges>[number]; w: Piece | undefined }[] = [];
  const grounds = filed(cells), standing = filed(all.filter((q) => onEdge(q.kind))), first = new Map(cells.map((c, i) => [c, i])), seams_ = new Map<Piece, typeof seams>();
  for (const f of cells) { const by = grounds(f, 7), walls = standing(f), own: typeof seams = []; seams_.set(f, own); for (const e of edges(f)) { const q = { x: e.x + Math.sin(e.yaw) * 0.4, z: e.z + Math.cos(e.yaw) * 0.4 }, g = by.find((c) => c !== f && over(c, q.x, q.z)) ?? null; own.push({ f, g, e, w: edgeOn(walls, e, f.y) }); seams.push(own.at(-1)!); } }
  // squares with nothing between them are one room
  const root = new Map<Piece, Piece>(cells.map((c) => [c, c])), find = (c: Piece): Piece => { let r = c; while (root.get(r) !== r) r = root.get(r)!; root.set(c, r); return r; };
  for (const { f, g, w } of seams) if (g && !w && Math.abs(f.y - g.y) <= STEP) { const other = seams_.get(g)!.find((s) => s.g === f); if (!other?.w) root.set(find(f), find(g)); }
  for (const c of cells) { const r = find(c), room = rooms.get(r) ?? { floor: Infinity, cells: [] }; rooms.set(r, room); rooms.set(c, room); room.cells.push(c); room.floor = Math.min(room.floor, c.y); }
  const gates: Gate[] = [], seen = new Set<Piece>();
  for (const { f, g, e, w } of seams) {
    const a = rooms.get(f)!, b = g ? rooms.get(g)! : null; if (a === b || (w && seen.has(w)) || (g && !w && first.get(g)! < first.get(f)!)) continue;
    if (w) seen.add(w);
    const yaw = w?.yaw ?? e.yaw, long = w?.w ?? e.long, mid: Pt = w ?? e, ux = Math.cos(yaw), uz = -Math.sin(yaw), turned = Math.cos(yaw - e.yaw) < 0, start = { x: mid.x - (ux * long) / 2, z: mid.z - (uz * long) / 2 };
    const side = { a: start, c: { x: start.x + ux * long, z: start.z + uz * long }, L: long, ux, uz }, beyond = { x: e.x + Math.sin(e.yaw) * 0.6, z: e.z + Math.cos(e.yaw) * 0.6 }, rise = f.y - (g ? g.y : heightAt(beyond.x, beyond.z));
    const hole = w && holeOf(w), sill = hole && isPane(w!.kind) ? hole.y0 : 0, opening = hole ?? { from: long / 2 - 0.7, to: long / 2 + 0.7, y0: 0, y1: w ? 2.2 : 0.1 };
    const add = (piece: Piece | null, y0: number, y1: number, climb: boolean, shut: boolean) => gates.push({ key: `${mid.x.toFixed(1)},${mid.z.toFixed(1)}`, s: { floor: f.y }, side, hole: { ...opening, y0, y1 }, door: piece?.kind === 'door' ? piece : null, glass: !!piece && isPane(piece.kind) && !piece.gone, boards: 0, piece, inner: turned ? b : a, outer: turned ? a : b, climb, shut, get hurt() { return piece?.hurt ?? 0; }, set hurt(_) { /* kept on the piece */ }, get most() { return piece ? (piece.town && piece.kind !== 'door' ? Infinity : STRENGTH[piece.kind] ?? Infinity) : 0; } });
    if (Math.abs(rise) > ARMS && !(w?.kind === 'door' && rise > 0)) { if (rise > 0) add(f, -rise, 0, false, true); continue; } // too high for them: what it stands on
    if (w && isPane(w.kind)) add(w, sill, opening.y1, true, sill + Math.max(0, rise) > CLIMBS);
    else if (w && isLow(w.kind)) add(null, LOW, LOW + 1.2, true, LOW + Math.max(0, rise) > CLIMBS); // over it
    else if (w?.kind === 'arch') add(null, 0, opening.y1, rise > STEP, false);
    else if (w?.kind === 'door') add(w, 0, opening.y1, false, false);
    else add(w ?? null, 0, opening.y1, rise > STEP, !!w);
  }
  const seconds = (g: Gate) => (gapes(g) ? 0.5 : 1000 + (holds(g) / BLOW) * BEAT), known = new Map<string, Map<Room | null, number>>(), names = new Map<Room | null, number>([[null, 0]]); for (const r of rooms.values()) if (!names.has(r)) names.set(r, names.size);
  let blows = 0;
  /** How long it takes from every room to this one. `through`: also by way of the open. */
  const costs = (to: Room | null, through: boolean) => {
    const k = `${names.get(to)}${through}`, was = known.get(k); if (was) return was;
    const far = new Map<Room | null, number>([[to, 0]]), done = new Set<Room | null>();
    for (;;) {
      let r: Room | null | undefined, least = Infinity; for (const [q, c] of far) if (!done.has(q) && c < least) { least = c; r = q; } if (r === undefined) break; done.add(r);
      if (r === null && !through && to !== null) continue;
      for (const g of gates) { const q = g.inner === r ? g.outer : g.outer === r ? g.inner : undefined; if (q === undefined) continue; const c = least + seconds(g); if (c < (far.get(q) ?? Infinity)) far.set(q, c); }
    }
    known.set(k, far); return far;
  };
  const cellAt = (p: Vec) => { let best: Piece | null = null; for (const c of cells) if (c.y <= p.y + 0.4 && over(c, p.x, p.z) && (!best || c.y > best.y)) best = c; return best; };
  return {
    gates, cellAt,
    /** The room this is in or over, or null. */
    roomAt: (p: Vec): Room | null => { const c = cellAt(p); return c && rooms.get(c)!; },
    /** The ways out of one room (or in from the open) on the way to another, with what comes after each. */
    ways(from: Room | null, to: Room | null): Chance<Gate>[] {
      const far = costs(to, from !== null);
      return gates.flatMap((g) => { const out = g.outer === from, next = out ? g.inner : g.outer; if (!out && g.inner !== from) return []; const more = far.get(next) ?? Infinity; return Number.isFinite(more + seconds(g)) ? [{ way: g, out, more }] : []; });
    },
    /** What holds up the floor over them, for when they cannot get up there. */
    props: (room: Room): Chance<Gate>[] => gates.filter((g) => (g.inner === room || g.outer === room) && g.piece && isWall(g.piece.kind) && Number.isFinite(g.most!) && !g.piece.town).map((g) => ({ way: { ...g, door: null, glass: false, climb: false, shut: true, hole: { ...g.hole, y0: 0, y1: 2.2 }, hurt: g.piece!.hurt ?? 0, most: strengthOf(g.piece!) }, out: g.outer === room, more: 0 })),
    /** After a blow: what is weakest may not be the same any more. */
    struck() { if (++blows % 8 === 0) known.clear(); },
    /** How well this room is shut up: what lies between it and the open. */
    keeps(room: Room): 'door' | 'open' | 'glass' | 'shut' {
      const inside = new Set<Room | null>([room]); // rooms you can walk between count as one
      for (let more = true; more;) { more = false; for (const g of gates) for (const [a, b] of [[g.inner, g.outer], [g.outer, g.inner]]) if (a && b && inside.has(a) && !inside.has(b) && gapes(g)) { inside.add(b); more = true; } }
      const rim = gates.filter((g) => (g.inner === null && inside.has(g.outer)) || (g.outer === null && inside.has(g.inner)));
      return rim.some((g) => g.door && gapes(g)) ? 'door' : rim.some((g) => gapes(g) || (!!g.piece && isPane(g.piece.kind) && g.piece.gone)) ? 'open' : rim.some((g) => g.glass) ? 'glass' : 'shut';
    },
  };
}
export type Siege = ReturnType<typeof siegeOf>;

/** Up or down the stairs after somebody on another floor: where to walk now, or null when there are none here. */
export function flight(all: Piece[], from: Vec, to: Vec): Pt | null {
  const rise = to.y - from.y, up = rise > 0; if (Math.abs(rise) < 0.3) return null; let best: Pt | null = null, least = Infinity;
  for (const p of all) {
    if (p.kind !== 'stairs' || Math.abs(p.x - from.x) > 14 || Math.abs(p.z - from.z) > 14) continue;
    const { u, v } = into(p, from.x, from.z), on = Math.abs(u) < p.w / 2 && Math.abs(v) < p.d / 2 + 0.45, h = from.y - p.y;
    if (on && h > -0.6 && h < STOREY + 0.3 && Math.abs(h - STOREY * (0.5 - v / p.d)) < 0.9) return at(p, 0, up ? -p.d / 2 - 0.7 : p.d / 2 + 0.6); // on them now
    if (Math.abs(rise) < 1.8 || Math.abs(up ? h : h - STOREY) > 0.6) continue;
    const foot = at(p, 0, up ? p.d / 2 + 0.3 : -p.d / 2 - 0.35), L = Math.hypot(foot.x - from.x, foot.z - from.z); if (L < least) { least = L; best = foot; }
  }
  return best;
}

/** The shut door of a base to go through on the way from one spot to another. */
export function doorBetween(all: Piece[], from: Pt, to: Pt, clear: (at: Pt) => boolean, far = 16): { piece: Piece; at: Pt; side(p: Pt): number } | null {
  let best: ReturnType<typeof doorBetween> = null, least = Infinity;
  for (const p of all) {
    if (p.kind !== 'door' || p.open || p.gone || Math.hypot(p.x - from.x, p.z - from.z) > far) continue;
    const off = (q: Pt) => into(p, q.x, q.z).v + THICK / 2, sign = Math.sign(off(from)) || 1; if (off(to) * sign > 0) continue;
    const spot = at(p, 0, -THICK / 2 + sign * 0.9), a = Math.hypot(spot.x - from.x, spot.z - from.z), L = a + Math.hypot(spot.x - to.x, spot.z - to.z);
    if (a < far && L < least && clear(spot)) { least = L; best = { piece: p, at: spot, side: (q) => off(q) * sign }; }
  }
  return best;
}

