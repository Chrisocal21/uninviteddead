/**
 * What stands in the yards the way it was left in 2019: a washing line with the wash still on it, a bicycle, a chair that fell over, a wheelbarrow, a hose, a grill on its side. Which house has what, and where. Pure rules, no drawing (`leftView.ts`).
 * Most of it is at the houses that tell of people (`age.ts`), a little elsewhere. Nothing of it is solid, and it keeps off every way to a door.
 */
import { sdPolygon } from '../land/valley/geom';
import type { Pt, Road } from '../land/valley/types';
import { luck, town, type Years } from './age';
import { corners, yawAlong, type Item } from './clutter';
import { BEGAN } from './places';
import { along, street, type Plot } from './plots';

export type YardKind = 'line' | 'bike' | 'chair' | 'barrow' | 'hose' | 'grill';
/** `lies`: on its side in the grass. A bicycle that does not lie leans on the wall behind it, and a hose starts there. `plot`: whose. */
export type InYard = Pt & { kind: YardKind; yaw: number; long: number; wide: number; lies: boolean; seed: number; plot: number };
/** Room it takes along the wall and out from it, and how far its middle is from the wall at least and at most (m). `back`: where nobody sees it from the front door. */
const TAKES: Record<YardKind, { long: number; wide: number; from: number; to: number; back?: true }> = {
  line: { long: 6, wide: 1.3, from: 2.6, to: 5, back: true }, bike: { long: 1.75, wide: 1.1, from: 2.2, to: 5 }, chair: { long: 0.95, wide: 0.8, from: 1.1, to: 3.2 }, barrow: { long: 1.45, wide: 0.75, from: 1.1, to: 3.4 }, hose: { long: 3.4, wide: 2.4, from: 1.35, to: 1.35 }, grill: { long: 1, wide: 0.9, from: 1.6, to: 3.8, back: true },
};
const KINDS = Object.keys(TAKES) as YardKind[];
/** To so many of the houses that tell of people, and of the others, and how far it keeps from a way to a door and from a street (m). */
const PEOPLE = 0.92, OTHERS = 0.24, WAY = 1.2, STREET = 1.4;
export type Round = { plots: readonly Plot[]; years: readonly Years[]; roads: Road[]; /** What stands in the streets and yards already. */ taken: readonly Item[]; /** The ways to the doors. */ ways: readonly { from: Pt; to: Pt }[]; /** Spots to leave empty. */ keep: readonly (Pt & { r: number })[]; /** Not at these: they can be rebuilt. */ not: ReadonlySet<number>; /** These have a grill that still stands. */ grills: ReadonlySet<number> };
const toWay = (p: Pt, w: { from: Pt; to: Pt }) => { const dx = w.to.x - w.from.x, dz = w.to.z - w.from.z, t = Math.min(1, Math.max(0, ((p.x - w.from.x) * dx + (p.z - w.from.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - w.from.x - dx * t, p.z - w.from.z - dz * t); };
/** The spots of a rectangle one looks at: its corners, the middles of its edges, its own middle. */
const spots = (c: Pt[]): Pt[] => [...c, ...c.map((p, i) => ({ x: (p.x + c[(i + 1) % 4].x) / 2, z: (p.z + c[(i + 1) % 4].z) / 2 })), { x: (c[0].x + c[2].x) / 2, z: (c[0].z + c[2].z) / 2 }];

export function yardsOf(o: Round): InYard[] {
  const out: InYard[] = []; if (town.age <= 0) return out;
  o.plots.forEach((q, i) => {
    const { fate } = o.years[i], X = q.p[0].x, Z = q.p[0].z, lot = (about: string) => luck(X, Z, about); if (fate === 'kept' || o.years[i].gone || o.not.has(i) || (q.kind !== 'house' && q.kind !== 'other') || lot('yard') > (fate === 'people' ? PEOPLE : OTHERS)) return;
    const near = o.plots.filter((v) => Math.abs(v.p[0].x - X) < 70 && Math.abs(v.p[0].z - Z) < 70), n = q.sides.length, many = fate === 'people' ? 2 + Number(lot('yard more') < 0.5) : 1, here = out.filter((v) => Math.hypot(v.x - X, v.z - Z) < 55).map((v) => v.kind);
    const order = KINDS.filter((k) => k !== 'grill' || !o.grills.has(i)).map((k) => [lot(`yard ${k}`) + here.filter((v) => v === k).length * 0.6 - (k === 'line' ? 0.12 : k === 'bike' ? 0.1 : 0), k] as const).sort((a, b) => a[0] - b[0]).map(([, k]) => k); let got = 0;
    for (const kind of order) {
      if (got >= many) break; const t = TAKES[kind], leans = kind === 'bike' && lot('bike leans') < 0.45, seed = Math.floor(lot(`yard ${kind} seed`) * 1e9), first = Math.floor(lot(`yard ${kind} side`) * 97);
      // the front first for what one should see from the street, beside the house and behind it for the rest
      const sides = (t.back ? [1, n - 1, 2, 3] : [0, 1, n - 1, 2]).map((k) => (q.front + ((k + (t.back ? first % 2 : 0)) % n)) % n).filter((k, j, all) => all.indexOf(k) === j);
      const spot = (() => {
        for (const k of sides) for (let j = 0; j < 14; j++) {
          const s = q.sides[k], u = s.L * ((luck(X, Z, `${kind} ${k}`) + j * 0.618) % 1), far = leans ? 0.42 : t.from + (t.to - t.from) * ((lot(`${kind} far`) + j * 0.29) % 1); if (s.L < 2.4 || (kind === 'line' && s.L < 4)) continue;
          const p = along(s, u, far), turn = leans || kind === 'hose' ? 0 : kind === 'line' ? (lot('line turn') - 0.5) * 0.16 : lot(`${kind} yaw`) * 6.28, yaw = yawAlong(s.ux, s.uz) + turn, long = t.long, wide = leans ? 0.6 : t.wide, all = spots(corners(p.x, p.z, yaw, long, wide));
          if (all.some((e) => near.some((v) => sdPolygon(e, v.p) < (leans ? 0.08 : v === q && kind === 'hose' ? 0.1 : 0.45)) || street(e, o.roads).d < STREET || o.ways.some((w) => Math.abs(w.from.x - e.x) < 40 && Math.abs(w.from.z - e.z) < 40 && toWay(e, w) < WAY) || Math.max(Math.abs(e.x), Math.abs(e.z)) > BEGAN - 110)) continue;
          if (o.keep.some((v) => Math.hypot(v.x - p.x, v.z - p.z) < v.r + long / 2) || o.taken.some((v) => v.kind !== 'paper' && Math.hypot(v.x - p.x, v.z - p.z) < 8 && (all.some((e) => sdPolygon(e, v.points) < 0.5) || v.points.some((e) => sdPolygon(e, corners(p.x, p.z, yaw, long, wide)) < 0.5))) || out.some((v) => Math.hypot(v.x - p.x, v.z - p.z) < (v.long + long) / 2 + 0.8)) continue;
          return { x: p.x, z: p.z, yaw, long, wide };
        }
        return null;
      })();
      if (spot) { out.push({ ...spot, kind, lies: kind === 'barrow' ? lot('barrow lies') < 0.5 : !leans, seed, plot: i }); got++; }
    }
  });
  return out;
}
