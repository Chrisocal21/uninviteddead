/**
 * Puts right what you left standing, when the land has changed since you saved: the ground round the buildings is dug away and filled up now (`world/seat.ts`).
 * A base goes up or down with the ground under it, all in one piece and with whatever stands on it. Nothing ends up in the ground or high over it, and nothing is lost. Pure rules, no drawing.
 */
import { CLEAR, edges, filed, groundUnder, isDeck, over, pack, rests, unpack, type Piece } from '../build/pieces';
import { YARD } from '../land/valley/generate/pads';
import { sdPolygon } from '../land/valley/geom';
import { GENERATOR_VERSION, type Pt } from '../land/valley/types';
import type { Save } from './save';

type HeightAt = (x: number, z: number) => number;
/** How far ground may come over a foundation, as when you build one, and how much further off the ground than it was built one may stand (m). */
const IN = 0.02, OFF = 0.3;

/** Which pieces belong together: what rests on what, and foundations edge to edge at one height. What hangs on a house of the town (`town`) is left out: those stay where they are. */
export function bases(own: Piece[], town: Piece[]): Piece[][] {
  const by = filed([...own, ...town]), up = new Map<Piece, Piece>(), groups = new Map<Piece, Piece[]>();
  const top = (p: Piece): Piece => { let q = p; for (let n = up.get(q); n; n = up.get(q)) q = n; for (let r = p; r !== q;) { const n = up.get(r)!; up.set(r, q); r = n; } return q; };
  const join = (p: Piece, q: Piece) => { const a = top(p), b = top(q); if (a !== b) up.set(a, b); }, beside = (p: Piece, q: Piece) => Math.abs(q.y - p.y) < 0.3 && edges(p).some((e) => edges(q).some((f) => Math.hypot(e.x - f.x, e.z - f.z) < 0.6));
  for (const p of own) { const near = by(p, 6.5); for (const q of rests(p, near)) join(p, q); if (p.kind === 'foundation') for (const q of near) if (q !== p && q.kind === 'foundation' && beside(p, q)) join(p, q); }
  const fixed = new Set(town.map(top)); for (const p of own) { const g = top(p); if (!fixed.has(g)) (groups.get(g) ?? groups.set(g, []).get(g)!).push(p); }
  return [...groups.values()];
}
/** How far a base has to go up (or down, below 0) to stand on the ground as it is now. */
export function shift(base: Piece[], heightAt: HeightAt): number {
  const over_ = base.filter((p) => p.kind === 'foundation').map((p) => p.y - groundUnder(p, heightAt).hi); if (!over_.length) return 0;
  const least = Math.min(...over_); return least < -IN || least > CLEAR + OFF ? CLEAR - least : 0;
}

/** `town`: the houses made of the kit; `outlines`: every building's: further off than their yards the land is as it was. */
export function settle(s: Save, heightAt: HeightAt, town: Piece[], outlines: Pt[][]): Save {
  if (s.land === GENERATOR_VERSION) return s;
  const own = unpack(s.built), plans = unpack(s.plans), decks: { p: Piece; by: number }[] = [];
  for (const base of bases([...own, ...plans], town)) {
    if (!base.some((p) => p.kind === 'foundation' && outlines.some((o) => sdPolygon(p, o) < YARD + 3))) continue;
    const by = shift(base, heightAt); if (by) for (const p of base) if (isDeck(p.kind)) decks.push({ p: { ...p }, by }); if (by) for (const p of base) p.y += by;
  }
  const ride = <T extends { x: number; y: number; z: number }>(o: T): T => { const on = decks.find(({ p }) => over(p, o.x, o.z, 0.1) && o.y > p.y - 0.3 && o.y < p.y + 1.2); return on ? { ...o, y: o.y + on.by } : o; };
  return { ...s, land: GENERATOR_VERSION, built: pack(own), plans: pack(plans), boxes: s.boxes.map(ride), bags: s.bags.map(ride), rolls: s.rolls.map(ride), fires: s.fires.map(ride), laid: s.laid.map(ride), ...(s.power?.place === s.place && !s.power.held ? { power: ride(s.power) } : {}) };
}
