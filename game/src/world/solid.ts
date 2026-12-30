/** What a body bumps into and stands on: building walls, bridge decks, their rails and piers. Pure rules, no drawing. */
import { sdPolygon } from '../land/valley/geom';
import { DECK_TOP, type Pt } from '../land/valley/types';

export type Deck = { x: number; z: number; y0: number; y1: number; ux: number; uz: number; length: number; half: number };
type End = { x: number; z: number; y: number };

export function deckOf(b: { half: number; a: End; b: End }): Deck {
  const length = Math.hypot(b.b.x - b.a.x, b.b.z - b.a.z);
  return { x: b.a.x, z: b.a.z, y0: b.a.y, y1: b.b.y, ux: (b.b.x - b.a.x) / length, uz: (b.b.z - b.a.z) / length, length, half: b.half };
}

/** Where a spot is on a bridge: metres along it, and to its side. */
const across = (d: Deck, x: number, z: number) => ({ t: (x - d.x) * d.ux + (z - d.z) * d.uz, side: (z - d.z) * d.ux - (x - d.x) * d.uz });
const level = (d: Deck, t: number) => d.y0 + ((d.y1 - d.y0) * Math.min(d.length, Math.max(0, t))) / d.length + DECK_TOP;

/** How high the bridge is here, or -Infinity beside it. */
export function onDeck(d: Deck, x: number, z: number): number {
  const { t, side } = across(d, x, z);
  return t < 0 || t > d.length || Math.abs(side) > d.half ? -Infinity : level(d, t);
}

/** The top of the rail over the deck (m), and how thick it is. */
export const RAIL = 1.12, RAIL_THICK = 0.2;
/** Where to stand instead, if a body of radius `r` with its feet at this height is in one of the bridge's rails. */
export function railPush(d: Deck, x: number, z: number, r: number, feet: number): Pt | null {
  const { t, side } = across(d, x, z), off = Math.abs(side), y = level(d, t);
  if (t < 0 || t > d.length || feet < y - 1.8 || feet > y + RAIL) return null; // under the deck, or jumping over
  const inner = d.half - RAIL_THICK - r, outer = d.half + r;
  if (off <= inner || off >= outer) return null;
  const to = (off < d.half ? inner : outer) - off, k = Math.sign(side) || 1; // sideways is (-uz, ux)
  return { x: x - d.uz * to * k, z: z + d.ux * to * k };
}

/** A bridge's piers, as outlines on the ground. `groundAt` says which are needed: none where the land is close under the deck. */
export function piers(d: Deck, groundAt: (x: number, z: number) => number): { t: number; down: number; points: Pt[] }[] {
  return [1, 2, 3].flatMap((k) => {
    const t = (d.length * k) / 4, x = d.x + d.ux * t, z = d.z + d.uz * t, down = groundAt(x, z) - level(d, t) + 0.06 - 1;
    const p = (a: number, s: number) => ({ x: x + d.ux * a - d.uz * d.half * s, z: z + d.uz * a + d.ux * d.half * s });
    return down < -2 ? [{ t, down, points: [p(-0.7, -0.75), p(0.7, -0.75), p(0.7, 0.75), p(-0.7, 0.75)] }] : [];
  });
}

const BUCKET = 32;
/** Turns tried before giving up on a spot (a gap too narrow for the body). */
const TRIES = 6;
/** Answers where to stand instead, if a body of radius `r` at (x, z) is in a wall. In a gap too narrow to stand in, it does what it can. */
export function walls(outlines: Pt[][]) {
  const at = (v: number) => Math.floor(v / BUCKET), cells = new Map<string, Pt[][]>();
  for (const o of outlines) {
    const xs = o.map((p) => p.x), zs = o.map((p) => p.z);
    for (let j = at(Math.min(...zs) - 2); j <= at(Math.max(...zs) + 2); j++) for (let i = at(Math.min(...xs) - 2); i <= at(Math.max(...xs) + 2); i++) {
      const k = `${i},${j}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(o);
    }
  }
  /** Out of one building, or null if it is not in the way. */
  const out = (p: Pt, o: Pt[], r: number): Pt | null => {
    const d = sdPolygon(p, o);
    if (d >= r - 1e-4) return null;
    let best = Infinity, to = p, nx = 0, nz = 0;
    o.forEach((a, i) => { // the nearest spot on the outline
      const b = o[(i + 1) % o.length], dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      const q = { x: a.x + dx * t, z: a.z + dz * t }, e = Math.hypot(p.x - q.x, p.z - q.z);
      if (e >= best) return;
      best = e; to = q; nx = p.x - q.x; nz = p.z - q.z;
      if (e < 1e-6) { // right on the wall: straight out from it
        const L = Math.hypot(dx, dz) || 1, s = sdPolygon({ x: q.x + (dz / L) * 0.01, z: q.z - (dx / L) * 0.01 }, o) > 0 ? 1 : -1;
        nx = (dz / L) * s; nz = (-dx / L) * s; best = 1e-9;
      }
    });
    const n = Math.hypot(nx, nz) || 1, k = ((d < -1e-6 ? -1 : 1) * (r + 0.001)) / n; // from inside, out through the wall
    return { x: to.x + nx * k, z: to.z + nz * k };
  };
  return (x: number, z: number, r: number): Pt | null => {
    let p: Pt = { x, z }, moved = false;
    for (let i = 0; i < TRIES; i++) {
      let hit = false; // out of one wall can be into the next: in an inside corner, or between two houses
      for (const o of cells.get(`${at(p.x)},${at(p.z)}`) ?? []) { const q = out(p, o, r); if (q) { p = q; hit = moved = true; } }
      if (!hit) break;
    }
    return moved ? p : null;
  };
}
