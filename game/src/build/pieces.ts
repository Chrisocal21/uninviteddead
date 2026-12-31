/** The building kit: what the pieces are, where they fit, and what holds them up. The same pieces make your base and the town's houses. Pure rules, no drawing. The 3 m grid and snapping to edges come from Chris's Least Concern (`building/placement.ts`). */
import type { Pt } from '../land/valley/types';
import { FURTHEST } from '../world/places';
import { BEAMS, COVERS, FLOORS, LININGS, PAINTS, WALLS, type Sort } from './skins';
import type { Cost } from './stuff';

/** A save names them by their place in this list: new ones go at the end. */
export const KINDS = ['foundation', 'wall', 'window', 'door', 'floor', 'stairs', 'slope', 'ridge', 'arch', 'wide', 'half', 'rail', 'post', 'steps'] as const;
export type Kind = (typeof KINDS)[number];
/**
 * `x`, `z`: the middle of a square one, or of a wall's outer face, or of the edge that steps go down from. `y`: the top of a foundation or floor, or the floor a wall or stairs stand on, or a roof's lower edge.
 * `yaw`: the way (sin, cos) is out of a wall, and down a roof or stairs. `w` across that way and `d` along it (m), so a house of any size can be made of them.
 */
export type Piece = { kind: Kind; x: number; y: number; z: number; yaw: number; w: number; d: number; mat: number; paint: number; /** What the room sees of a wall (`LININGS`). */ lining?: number; /** How far a roof's lower edge is over the walls. */ up: number; /** A door that stands open. */ open: boolean; /** What has been knocked off it. */ hurt?: number; /** A window without its glass, or a door that is broken down. */ gone?: boolean; /** A window of the town that the years broke, and nobody since (`world/broken.ts`). Not kept: it follows from where it is. */ lost?: boolean; /** Part of the town: it stays up. */ town?: boolean; /** How old it is, if somebody said so (`world/age.ts`). */ age?: number };
export const NAMES: Record<Kind, string> = { foundation: 'Foundation', wall: 'Wall', window: 'Window', door: 'Door', floor: 'Floor', stairs: 'Stairs', slope: 'Roof', ridge: 'Roof ridge', arch: 'Open doorway', wide: 'Big window', half: 'Low wall', rail: 'Railing', post: 'Post', steps: 'Front steps' };
/** What one takes in wood. `costOf` has the rest. */
export const COSTS: Record<Kind, { plank: number; nails: number }> = { foundation: { plank: 3, nails: 4 }, wall: { plank: 2, nails: 3 }, window: { plank: 2, nails: 4 }, door: { plank: 3, nails: 5 }, floor: { plank: 2, nails: 3 }, stairs: { plank: 3, nails: 4 }, slope: { plank: 2, nails: 3 }, ridge: { plank: 2, nails: 3 }, arch: { plank: 2, nails: 3 }, wide: { plank: 2, nails: 5 }, half: { plank: 1, nails: 2 }, rail: { plank: 1, nails: 3 }, post: { plank: 1, nails: 2 }, steps: { plank: 2, nails: 3 } };
/** One square, one storey, how thick walls and floors are, and how steep a roof is (m). */
export const CELL = 3, STOREY = 2.75, THICK = 0.22, DECK = 0.18, SLOPE = 0.7;
/** How high a low wall and a railing are, and how thick a post is (m). */
export const LOW = 1.05, RAIL = 1, POST = 0.16;
/** How far off you can put one, how far a foundation reaches down, and how far up a hill you can build before you need another (m). */
export const REACH = 8, DEEP = 4, CLEAR = 0.2;

export const isPane = (k: Kind) => k === 'window' || k === 'wide';
export const isWall = (k: Kind) => k === 'wall' || k === 'door' || k === 'arch' || isPane(k);
/** Stands on the edge of a floor like a wall, but holds nothing up and shuts nobody out. */
export const isLow = (k: Kind) => k === 'half' || k === 'rail';
export const onEdge = (k: Kind) => isWall(k) || isLow(k);
export const isRoof = (k: Kind) => k === 'slope' || k === 'ridge';
export const isDeck = (k: Kind) => k === 'foundation' || k === 'floor';
/** What this one can be made of. */
export const skinsOf = (k: Kind): readonly { name: string; sort: Sort; tough: number }[] => (isWall(k) || k === 'half' ? WALLS : isRoof(k) ? COVERS : k === 'rail' || k === 'post' ? BEAMS : FLOORS);
export const painted = (k: Kind) => onEdge(k) || k === 'post';
/** Which have a side for the room. */
export const lined = (k: Kind) => isWall(k);
/** What one takes, in what it is made of. A door or a window in a stone wall still takes some wood. */
export function costOf(k: Kind, mat: number): Cost {
  const { plank, nails } = COSTS[k], s = skinsOf(k)[mat]?.sort ?? 'wood', framed = k === 'door' || isPane(k);
  if (s === 'stone') return framed ? { plank: 1, nails: 2, stones: plank * 2 - 1 } : { stones: plank * 2 };
  if (s === 'metal') return { nails, scrap: plank, ...(k === 'wall' || isRoof(k) ? { plank: 1 } : {}) };
  return { plank, nails, ...(skinsOf(k)[mat]?.name.includes('carpet') ? { cloth: 1 } : {}) };
}

/** From the piece's own frame to the world, and back: `u` to its right as seen from inside looking out, `v` out. */
export const at = (p: Piece, u: number, v: number): Pt => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return { x: p.x + u * c + v * s, z: p.z - u * s + v * c }; };
export const into = (p: Piece, x: number, z: number) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = x - p.x, dz = z - p.z; return { u: dx * c - dz * s, v: dx * s + dz * c }; };
/** How high a roof is over its lower edge, `v` out from its middle. */
export const pitch = (p: Piece, v: number) => SLOPE * (p.kind === 'ridge' ? p.d / 2 - Math.abs(v) : p.d / 2 - v);
export const over = (p: Piece, x: number, z: number, spare = 0) => { const { u, v } = into(p, x, z); return Math.abs(u) <= p.w / 2 + spare && Math.abs(v) <= p.d / 2 + spare; };
/** The four edges of a square one: the middle, the way out, and how long. `off`: how far it is from there to the next one's middle, less half of that one. */
export const edges = (p: Piece) => [0, 1, 2, 3].map((k) => { const yaw = p.yaw + (k * Math.PI) / 2, side = k % 2 ? p.w / 2 : p.d / 2; return { yaw, x: p.x + Math.sin(yaw) * side, z: p.z + Math.cos(yaw) * side, long: k % 2 ? p.d : p.w, deep: k % 2 ? p.w : p.d }; });

const close = (a: Pt, b: Pt, m = 0.35) => Math.abs(a.x - b.x) < m && Math.abs(a.z - b.z) < m;
const level = (a: number, b: number) => Math.abs(a - b) < 0.3;
/** The way something faces, whole turns taken out. */
const same = (a: number, b: number) => Math.cos(a - b) > 0.98;
/** The top of the walls a roof stands on. */
export const eaveOf = (p: Piece) => p.y - p.up;
/** The four corners of a square one. */
export const corners = (p: Piece): Pt[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => at(p, (u * p.w) / 2, (v * p.d) / 2));
/** Anything at all on this edge. */
export const edgeOn = (all: Piece[], e: Pt, y: number) => all.find((q) => onEdge(q.kind) && level(q.y, y) && close(q, e));
export const postOn = (all: Piece[], c: Pt, y: number) => all.find((q) => q.kind === 'post' && level(q.y, y) && close(q, c));
/** Is the wall on this edge, whichever way it looks? */
export const wallOn = (all: Piece[], e: Pt, y: number) => all.find((q) => isWall(q.kind) && level(q.y, y) && close(q, e));
export const deckOn = (all: Piece[], c: Pt, y: number) => all.find((q) => isDeck(q.kind) && level(q.y, y) && close(q, c));
export const roofOn = (all: Piece[], c: Pt, eave: number) => all.find((q) => isRoof(q.kind) && level(eaveOf(q), eave) && close(q, c, 0.8));
/** The middle of the next square over an edge. */
const beyond = (e: ReturnType<typeof edges>[number]): Pt => ({ x: e.x + (Math.sin(e.yaw) * e.deep) / 2, z: e.z + (Math.cos(e.yaw) * e.deep) / 2 });
/** Do two square ones share an edge? They need not be the same size. */
const joined = (a: Piece, b: Piece) => edges(a).some((e) => edges(b).some((f) => close(e, f, 0.6)));

/** What this one would rest on: any one of them will do. */
export function rests(p: Piece, all: Piece[]): Piece[] {
  if (p.kind === 'foundation') return [];
  if (p.kind === 'steps') return all.filter((q) => q.kind === 'foundation' && level(q.y, p.y) && edges(q).some((e) => close(e, p)));
  if (p.kind === 'post') return all.filter((q) => q !== p && ((isDeck(q.kind) && level(q.y, p.y) && corners(q).some((c) => close(c, p, 0.5))) || (q.kind === 'post' && level(q.y + STOREY, p.y) && close(q, p))));
  if (onEdge(p.kind)) return all.filter((q) => q !== p && ((isDeck(q.kind) && level(q.y, p.y) && edges(q).some((e) => close(e, p))) || (isWall(q.kind) && level(q.y + STOREY, p.y) && close(q, p))));
  if (p.kind === 'stairs') return all.filter((q) => isDeck(q.kind) && level(q.y, p.y) && close(q, p));
  const top = isRoof(p.kind) ? eaveOf(p) : p.y, sides = edges(p), ends = corners(p);
  return all.filter((q) => q !== p && ((isWall(q.kind) && level(q.y + STOREY, top) && sides.some((e) => close(e, q))) || (q.kind === 'post' && level(q.y + STOREY, top) && ends.some((c) => close(c, q, 0.6))) || (isRoof(p.kind) ? isRoof(q.kind) && level(eaveOf(q), top) && joined(p, q) : (isDeck(q.kind) && level(q.y, top) && joined(p, q)) || (q.kind === 'stairs' && level(q.y + STOREY, top) && joined(p, q)))));
}
const near = (all: Piece[], p: Pt, r = 5) => all.filter((q) => Math.abs(q.x - p.x) < r && Math.abs(q.z - p.z) < r);
/** The same for a lot of questions about one lot of pieces: they are filed by where they stand first. */
export function filed(all: Piece[]) {
  const S = 6, cells = new Map<string, Piece[]>(), k = (v: number) => Math.floor(v / S); for (const p of all) { const c = `${k(p.x)},${k(p.z)}`; (cells.get(c) ?? cells.set(c, []).get(c)!).push(p); }
  return (p: Pt, r = 5): Piece[] => { const out: Piece[] = []; for (let j = k(p.z - r); j <= k(p.z + r); j++) for (let i = k(p.x - r); i <= k(p.x + r); i++) for (const q of cells.get(`${i},${j}`) ?? []) if (Math.abs(q.x - p.x) < r && Math.abs(q.z - p.z) < r) out.push(q); return out; };
}
/** What would come down if this one went. */
export function falls(gone: Piece, all: Piece[]): Piece[] {
  const left = all.filter((q) => q !== gone), by = filed(left), up = new Set(left.filter((q) => q.kind === 'foundation')), wait = left.filter((q) => !up.has(q)).map((q) => ({ q, on: rests(q, by(q)) }));
  for (let more = true; more;) { more = false; for (const { q, on } of wait) if (!up.has(q) && on.some((o) => up.has(o))) { up.add(q); more = true; } }
  return left.filter((q) => !up.has(q));
}

type Vec = { x: number; y: number; z: number };
/** What the world has to say about a spot. */
export type Land = { heightAt(x: number, z: number): number; /** Why nothing can stand here, or null. */ taken(x: number, z: number, y: number, r: number): string | null };
export type Try = { piece: Piece; /** Why not, or null when it can go up. */ no: string | null; /** The spot you look at, before any turning. */ from?: string };
/** The grid a loose foundation keeps to on open ground (m), and how far off it still lines up with a base. */
export const GRID = 1, LINED = 40;
/** What you mean to build: `turn`: how often you turned it. */
export type Plan = { kind: Kind; mat: number; paint: number; lining?: number; turn: number; /** Which way a loose foundation lies. */ yaw: number; /** Snapping is off: a foundation goes exactly where you look. */ loose?: boolean };

const focus = (p: Piece): Vec => ({ x: p.x, y: isWall(p.kind) || p.kind === 'post' ? p.y + 1.2 : p.kind === 'stairs' || isRoof(p.kind) ? p.y + 0.8 : isLow(p.kind) ? p.y + 0.5 : p.y, z: p.z });
/** How far a piece is off your line of sight, a little more for further away, or Infinity. */
function aimed(p: Piece, eye: Vec, d: Vec, most: number): number {
  const f = focus(p), x = f.x - eye.x, y = f.y - eye.y, z = f.z - eye.z, t = x * d.x + y * d.y + z * d.z;
  if (t < 0.2 || t > REACH) return Infinity;
  const off = Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t);
  return off < most ? off + t * 0.12 : Infinity;
}
/** Under a square one: the highest and lowest the ground gets. */
export function groundUnder(p: Piece, heightAt: Land['heightAt']) {
  let hi = -Infinity, lo = Infinity;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const q = at(p, (i * p.w) / 4, (j * p.d) / 4), h = heightAt(q.x, q.z); hi = Math.max(hi, h); lo = Math.min(lo, h); }
  return { hi, lo };
}

/** Every spot this kind of piece could go, next to what is there already. */
export function slots(plan: Plan, all: Piece[], eye: Vec, d: Vec): Piece[] {
  const { kind, mat, paint, turn } = plan, out: Piece[] = [], base = { kind, mat, paint, up: 0, open: false, ...(plan.lining && lined(kind) ? { lining: plan.lining } : {}) }, round_ = near(all, eye, REACH + 6), quarter = (turn * Math.PI) / 2;
  const add = (p: Piece) => { if (!out.some((q) => close(q, p, 0.2) && level(q.y, p.y))) out.push(p); };
  // only what is by your line of sight, each with its own neighbors: a big base has hundreds of pieces
  const flat = Math.hypot(d.x, d.z) || 1, from = round_.filter((f) => { const x = f.x - eye.x, z = f.z - eye.z, t = Math.min(REACH, Math.max(0, (x * d.x + z * d.z) / flat)); return Math.hypot(x - (d.x / flat) * t, z - (d.z / flat) * t) < 4.4; }).map((f) => ({ f, by: near(round_, f, 6.5) }));
  if (kind === 'foundation') {
    for (const { f, by } of from) if (f.kind === 'foundation') for (const e of edges(f)) {
      const p = { ...base, x: e.x + (Math.sin(e.yaw) * CELL) / 2, z: e.z + (Math.cos(e.yaw) * CELL) / 2, y: f.y, yaw: e.yaw, w: e.long, d: CELL };
      if (!by.some((q) => q.kind === 'foundation' && (over(q, p.x, p.z, -0.3) || over(p, q.x, q.z, -0.3)))) add(p);
    }
  } else if (onEdge(kind)) {
    for (const { f, by } of from) if (isDeck(f.kind)) for (const e of edges(f)) { if (!edgeOn(by, e, f.y)) add({ ...base, x: e.x, z: e.z, y: f.y, yaw: e.yaw, w: e.long, d: THICK }); }
    for (const { f: q, by } of from) if (isWall(q.kind) && !edgeOn(by, q, q.y + STOREY)) add({ ...base, x: q.x, z: q.z, y: q.y + STOREY, yaw: q.yaw, w: q.w, d: THICK });
  } else if (kind === 'post') {
    for (const { f, by } of from) if (isDeck(f.kind)) for (const c of corners(f)) if (!postOn(by, c, f.y)) add({ ...base, ...c, y: f.y, yaw: f.yaw, w: 0.5, d: 0.5 });
  } else if (kind === 'steps') {
    for (const { f, by } of from) if (f.kind === 'foundation') for (const e of edges(f)) { const c = beyond({ ...e, deep: 1 }); if (!by.some((q) => (q.kind === 'foundation' && over(q, c.x, c.z)) || (q.kind === 'steps' && close(q, e)))) add({ ...base, x: e.x, z: e.z, y: f.y, yaw: e.yaw, w: e.long, d: 1 }); }
  } else if (kind === 'stairs') {
    for (const { f, by } of from) if (isDeck(f.kind) && !deckOn(by, f, f.y + STOREY) && !by.some((q) => q.kind === 'stairs' && level(q.y, f.y) && close(q, f))) {
      // up and away from you
      const from = Math.atan2(-d.x, -d.z), k = Math.round((from - f.yaw) / (Math.PI / 2)), odd = (k + turn) % 2 !== 0;
      add({ ...base, x: f.x, z: f.z, y: f.y, yaw: f.yaw + (k * Math.PI) / 2 + quarter, w: odd ? f.d : f.w, d: odd ? f.w : f.d });
    }
  } else for (const { f, by } of from) if (isDeck(f.kind)) {
    const steps = (c: Pt, y: number) => by.some((q) => q.kind === 'stairs' && level(q.y + STOREY, y) && close(q, c));
    for (let n = 1; n < 4; n++) {
      const y = f.y + n * STOREY, square: Piece = { ...base, x: f.x, z: f.z, y, yaw: f.yaw, w: f.w, d: f.d };
      if (kind === 'floor') { if (!deckOn(by, f, y) && !steps(f, y) && rests(square, by).length) add(square); }
      else if (!roofOn(by, f, y)) { const p = lean(square, by, d, turn); if (rests(p, by).length) add(p); }
    }
    // a floor also goes on past the walls
    if (kind === 'floor' && f.kind === 'floor') for (const e of edges(f)) { const c = beyond(e); if (!deckOn(by, c, f.y) && !steps(c, f.y)) add({ ...base, ...c, y: f.y, yaw: e.yaw, w: e.long, d: e.deep }); }
  }
  return out;
}
/** Which way a roof goes on this square, and how high it starts. */
function lean(square: Piece, by: Piece[], d: Vec, turn: number): Piece {
  const eave = square.y, ways = edges(square).map((e, k) => {
    const p: Piece = { ...square, yaw: e.yaw, w: k % 2 ? square.d : square.w, d: k % 2 ? square.w : square.d }, opposite = edges(p)[2], below = roofOn(by, beyond(e), eave), above = roofOn(by, beyond(opposite), eave);
    const rises = (q: Piece | undefined, yaw: number) => (q?.kind === 'slope' && same(q.yaw, yaw) ? q.up + SLOPE * q.d : null);
    const from = rises(below, e.yaw), other = rises(above, e.yaw + Math.PI), beside = [1, 3].map((s) => roofOn(by, beyond(edges(p)[s]), eave)).find((q) => q?.kind === p.kind && (same(q.yaw, e.yaw) || (p.kind === 'ridge' && same(q.yaw, e.yaw + Math.PI)))), wall = wallOn(by, e, eave - STOREY);
    let score = (Math.sin(e.yaw) * -d.x + Math.cos(e.yaw) * -d.z) * 0.5, up = 0;
    if (p.kind === 'ridge') { if (from !== null || other !== null) { score += 12; up = from ?? other!; } else if (beside) { score += 8; up = beside.up; } else if (wall) score += 2; }
    else if (wall && !below) score += other !== null ? 16 : 12; // it meets the one on the other side
    else if (from !== null) { score += 10 - from * 0.5; up = from; }
    if (beside) { score += 6; up = beside.up; }
    return { p: { ...p, up, y: eave + up }, score };
  });
  const best = ways.indexOf([...ways].sort((a, b) => b.score - a.score)[0]);
  return ways[(best + (((turn % 4) + 4) % 4)) % 4].p;
}

/** A loose foundation lines up with the base it is near, or with the map. */
function onGrid(p: Piece, all: Piece[], turn: number) {
  const base = all.filter((q) => q.kind === 'foundation' && !q.town && Math.hypot(q.x - p.x, q.z - p.z) < LINED).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0], k = (v: number, s: number) => Math.round(v / s) * s;
  if (!base) { p.x = k(p.x, GRID); p.z = k(p.z, GRID); return; }
  const { u, v } = into(base, p.x, p.z); Object.assign(p, at(base, k(u, CELL), k(v, CELL))); p.yaw = base.yaw + (turn * Math.PI) / 2;
}
/** The same wall on the next free edge of the floor it stands on, `turn` edges round. */
function round_(p: Piece, all: Piece[], turn: number): Piece {
  for (const q of near(all, p)) {
    if (!isDeck(q.kind) || !level(q.y, p.y)) continue;
    const es = edges(q), k = es.findIndex((e) => close(e, p) && same(e.yaw, p.yaw)); if (k < 0) continue;
    const free = [0, 1, 2, 3].map((i) => es[(k + i) % 4]).filter((e) => !edgeOn(all, e, q.y)), e = free[((turn % free.length) + free.length) % free.length]; if (!e) return p;
    return { ...p, x: e.x, z: e.z, yaw: e.yaw, w: e.long };
  }
  return p;
}

/** Where the piece in your hands would go for this look, or null when there is nothing for it to go on. */
export function place(plan: Plan, all: Piece[], eye: Vec, d: Vec, land: Land): Try | null {
  let best: Piece | null = null, least = Infinity;
  if (!(plan.loose && plan.kind === 'foundation')) for (const p of slots(plan, all, eye, d)) { const c = aimed(p, eye, d, plan.kind === 'foundation' ? 2 : 2.6); if (c < least) { least = c; best = p; } }
  if (!best && plan.kind === 'foundation') { // out on open ground
    let t = 0.5; while (t < REACH - 1 && eye.y + d.y * t > land.heightAt(eye.x + d.x * t, eye.z + d.z * t)) t += 0.25;
    const flat = Math.hypot(d.x, d.z) || 1, far = Math.max(2.4, Math.min(5.5, t * flat));
    best = { kind: 'foundation', x: eye.x + (d.x / flat) * far, z: eye.z + (d.z / flat) * far, y: 0, yaw: plan.yaw + (plan.turn * Math.PI) / (plan.loose ? 36 : 12), w: CELL, d: CELL, mat: plan.mat, paint: plan.paint, up: 0, open: false };
    if (!plan.loose) onGrid(best, all, plan.turn);
    best.y = groundUnder(best, land.heightAt).hi + CLEAR;
  }
  if (!best) return null;
  const from = `${best.x.toFixed(1)},${best.y.toFixed(1)},${best.z.toFixed(1)}`; if (onEdge(best.kind) && plan.turn) best = round_(best, all, plan.turn);
  return { piece: best, no: against(best, all, land), from };
}
export const BUILT = 'Something is built here already';
/** Why it cannot go there. */
export function against(p: Piece, all: Piece[], land: Land): string | null {
  if (p.kind === 'foundation') {
    const { hi, lo } = groundUnder(p, land.heightAt);
    if (hi > p.y + 0.02) return 'The ground is too high here';
    if (p.y - lo > DEEP) return 'It is too far down to the ground';
    if (near(all, p, 6).some((q) => q.kind === 'foundation' && [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => { const a = at(p, i * p.w * 0.46, j * p.d * 0.46); return over(q, a.x, a.z, -0.05); })))) return BUILT;
  }
  const box = p.kind === 'post' ? [{ x: p.x, z: p.z }] : p.kind === 'steps' ? [-1, 0, 1].map((i) => at(p, i * p.w * 0.4, 0.5)) : onEdge(p.kind) ? [-1, -0.5, 0, 0.5, 1].map((i) => at(p, i * (p.w / 2 - 0.15), -THICK / 2)) : [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => at(p, i * p.w * 0.45, j * p.d * 0.45)));
  for (const q of box) { const no = land.taken(q.x, q.z, p.y, onEdge(p.kind) || p.kind === 'post' ? 0.15 : p.kind === 'steps' ? 0.3 : 0.6); if (no) return no; }
  return null;
}
/** The piece you are looking at. */
export function pointed(all: Piece[], eye: Vec, d: Vec): Piece | null {
  let best: Piece | null = null, least = REACH;
  for (const p of near(all, eye, REACH + 3)) {
    const o = into(p, eye.x, eye.z), to = into(p, eye.x + d.x, eye.z + d.z), du = to.u - o.u, dv = to.v - o.v, w = onEdge(p.kind), thin = p.kind === 'post', half = thin ? POST : p.w / 2, v0 = w ? -THICK : thin ? -POST : p.kind === 'steps' ? 0 : -p.d / 2, v1 = w ? 0 : thin ? POST : p.kind === 'steps' ? 1.2 : p.d / 2;
    const y0 = isDeck(p.kind) ? p.y - DECK : p.y - (isRoof(p.kind) ? 0.1 : p.kind === 'steps' ? 0.6 : 0), y1 = isDeck(p.kind) || p.kind === 'steps' ? p.y : isRoof(p.kind) ? p.y + pitch(p, p.kind === 'ridge' ? 0 : -p.d / 2) : p.y + (isLow(p.kind) ? LOW : w || thin ? STOREY : STOREY * 0.8);
    let t0 = 0, t1 = least;
    for (const [a, v, lo, hi] of [[o.u, du, -half, half], [o.v, dv, v0, v1], [eye.y, d.y, y0, y1]]) { if (Math.abs(v) < 1e-9) { if (a < lo || a > hi) t1 = -1; continue; } const m = (lo - a) / v, n = (hi - a) / v; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); }
    if (t1 < t0) continue;
    if (isRoof(p.kind)) { // where the look meets the roof itself, not the box round it
      let hit = -1; for (let t = t0; t <= t1; t += 0.1) { const over_ = eye.y + d.y * t - p.y - pitch(p, o.v + dv * t); if (Math.abs(over_) < 0.2) { hit = t; break; } } if (hit < 0) continue; t0 = hit;
    }
    if (t0 < least) { least = t0; best = p; }
  }
  return best;
}

const round = (v: number, k: number) => Math.round(v * k) / k;
/** What has changed about the town's own pieces: doors open or shut, broken ones, glass gone. */
export type Worn = Record<string, number[]>;
export const spotOf = (p: Piece) => `${KINDS.indexOf(p.kind)}:${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`, stateOf = (p: Piece) => [p.open ? 1 : 0, Math.round(p.hurt ?? 0), p.gone ? 1 : 0];
/** `as`: how the town was made, piece by piece. */
export function worn(all: Piece[], as: Map<string, string>): Worn { return Object.fromEntries(all.filter((p) => p.town && (p.kind === 'door' || p.kind === 'window') && as.get(spotOf(p)) !== stateOf(p).join()).map((p) => [spotOf(p), stateOf(p)])); }
export const fresh = (town: Piece[]) => new Map(town.map((p) => [spotOf(p), stateOf(p).join()]));
export function wear(town: Piece[], v: unknown) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return;
  for (const p of town) { const s = (v as Worn)[spotOf(p)]; if (!Array.isArray(s) || s.length < 3 || s.some((n) => typeof n !== 'number' || !Number.isFinite(n))) continue; p.open = s[0] === 1; if (s[1] > 0) p.hurt = s[1]; else delete p.hurt; if (s[2] === 1) p.gone = true; else delete p.gone; }
}
/** Its name, by where it stands. A wall that becomes a window keeps it. */
export const keyOf = (p: Piece) => `kit:${onEdge(p.kind) ? 'e' : isDeck(p.kind) ? 'd' : isRoof(p.kind) ? 'r' : p.kind === 'post' ? 'p' : 's'}:${[p.x, p.y, p.z].map((v) => round(v, 1000).toFixed(1)).join()}`;
/** As it is saved: a short row of numbers. */
export const pack = (all: Piece[]): number[][] => all.filter((p) => !p.town).map((p) => [KINDS.indexOf(p.kind), round(p.x, 1000), round(p.y, 1000), round(p.z, 1000), round(p.yaw, 1e6), round(p.w, 1000), round(p.d, 1000), p.mat, p.paint, round(p.up, 1000), p.open ? 1 : 0, Math.round(p.hurt ?? 0), p.gone ? 1 : 0, ...(p.lining ? [p.lining] : [])]);
/** `half`: from the middle of its place to the edge (m). */
export function unpack(v: unknown, half = FURTHEST): Piece[] {
  return (Array.isArray(v) ? v : []).flatMap((r) => {
    if (!Array.isArray(r) || r.length < 11 || r.some((n) => typeof n !== 'number' || !Number.isFinite(n))) return [];
    const [k, x, y, z, yaw, w, d, mat, paint, up, open, hurt = 0, gone = 0, lining = 0] = r as number[], kind = KINDS[k];
    if (!kind || Math.abs(x) > half || Math.abs(z) > half || w < 0.5 || w > 6 || d < 0.1 || d > 6) return [];
    return [{ kind, x, y, z, yaw, w, d, mat: skinsOf(kind)[mat] ? mat : 0, paint: PAINTS[paint] ? paint : 0, up, open: open === 1, ...(hurt > 0 ? { hurt } : {}), ...(gone === 1 ? { gone: true } : {}), ...(lining && LININGS[lining] ? { lining } : {}) }];
  });
}
