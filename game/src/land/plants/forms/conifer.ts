/** Douglas fir, western hemlock and western redcedar, from knee high to three centuries old: a trunk, and boughs that each wear a picture of a whole branch. */
import { type Vec3, v3, add, scale, norm } from '../../util/vec';
import { between } from '../../util/rng';
import type { PlantMesh } from '../generator';
import type { PictureName } from '../pictures';
import { DEG, UP, MeshBuilder, along, bole, bough, flare, knots, part, smooth, strip, tube, type BarkName, type Lit, type Skin } from '../mesh';

type Knots = readonly (readonly [number, number])[];
export type Habit = {
  bark: BarkName; /** Metres of bark one picture covers. */ size: number; pictures: readonly PictureName[];
  /** Where the living crown starts and how long its longest bough is, as shares of the height; how long the boughs are from its foot (0) to its top (1). */ crown: number; reach: number; shape: Knots; boughs: number;
  /** Degrees a bough climbs at its foot, middle and tip: the lowest ones and the highest. */ low: readonly [number, number, number]; high: readonly [number, number, number];
  /** How far a bough's two sides hang, how much steeper its side sprays do (degrees), and how broad it is for its length. */ fold: number; hang: number; broad: number;
  /** How far down the small branches under a bough hang, as a share of its length: from the side they are most of what is seen. */ veil: number;
  /** Roots, how much they swell the foot, and folds that run up from them. */ roots: number; flare: number; flutes: number;
  /** What its top is: a spire, one that nods over, or a dead spike. */ top: 'spire' | 'nod' | 'dead';
  /** Dead branches left under the crown; places where boughs are missing; the share of boughs that are dead; how much longer they are on one side. */ snags: number; gaps: number; dead: number; lop: number;
  /** How far the trunk wanders (m), and how mossy it is (0 to 1). */ wander: number; moss: number;
};

export const YOUNG: Knots = [[0, 0.8], [0.1, 1], [0.45, 0.72], [0.8, 0.36], [1, 0.05]];
/** One that grew among others: its lowest boughs are dying of shade. */
const FOREST: Knots = [[0, 0.42], [0.12, 0.78], [0.32, 1], [0.62, 0.78], [0.86, 0.42], [1, 0.08]];
/** Two or three hundred years old: broad at the top, with holes. */
export const OLD: Knots = [[0, 0.4], [0.12, 0.85], [0.28, 0.7], [0.5, 1], [0.8, 0.8], [1, 0.32]];

export const FIR: Habit = { bark: 'fir', size: 1.15, pictures: ['fir', 'fir2'], crown: 0.46, reach: 0.125, shape: FOREST, boughs: 74, low: [-4, -14, 6], high: [42, 36, 34], fold: 0.62, hang: 26, broad: 1.12, veil: 0.26, roots: 6, flare: 0.4, flutes: 0, top: 'spire', snags: 13, gaps: 2, dead: 0.04, lop: 0.15, wander: 0.2, moss: 0.75 };
export const HEMLOCK: Habit = { bark: 'hemlock', size: 0.85, pictures: ['hemlock', 'hemlock2'], crown: 0.24, reach: 0.15, shape: YOUNG, boughs: 82, low: [2, -20, -36], high: [34, 6, -26], fold: 0.7, hang: 34, broad: 1.15, veil: 0.24, roots: 7, flare: 0.5, flutes: 0.03, top: 'nod', snags: 10, gaps: 1, dead: 0.03, lop: 0.12, wander: 0.15, moss: 1 };
export const CEDAR: Habit = { bark: 'cedar', size: 0.95, pictures: ['cedar', 'cedar2'], crown: 0.17, reach: 0.155, shape: YOUNG, boughs: 78, low: [-16, -38, 16], high: [34, 2, 14], fold: 0.8, hang: 52, broad: 1.1, veil: 0.36, roots: 8, flare: 0.95, flutes: 0.09, top: 'spire', snags: 8, gaps: 1, dead: 0.03, lop: 0.15, wander: 0.12, moss: 0.55 };

/** How far a bough swings `s` metres out from the trunk, in a strong wind (m). */
const swing = (s: number) => 0.012 * Math.pow(Math.max(0, s), 1.6);

/** Both LODs of one `h` m tall whose trunk is `R` m thick at breast height. */
export function buildConifer(rng: () => number, h: number, R: number, o: Habit): [PlantMesh, PlantMesh] {
  const small = h < 4, wave = () => ({ a: between(rng, 0.5, 1.1), p: rng() * 2 * Math.PI, q: rng() * 2 * Math.PI }), wx = wave(), wz = wave(), nod = rng() * 2 * Math.PI, over = o.top === 'nod' ? 0.028 * h : 0;
  const drift = (w: typeof wx, t: number) => o.wander * t * (0.75 * Math.sin(2 * Math.PI * w.a * t + w.p) + 0.25 * Math.sin(5 * Math.PI * w.a * t + w.q) - 0.75 * Math.sin(w.p) * (1 - t));
  const at = (y: number): Vec3 => { const t = Math.max(0, y / h), n = over * smooth(0.9, 1, t) ** 2; return v3(drift(wx, t) + n * Math.cos(nod), y, drift(wz, t) + n * Math.sin(nod)); };
  const swell = flare(rng, o.roots, o.flare, 0.25 + 0.7 * R), folds = Math.round(between(rng, 5, 8)), fp = rng() * 7;
  const thick = (y: number) => R * (0.05 + 0.95 * Math.pow(Math.max(0, 1 - Math.max(0, y) / h), 0.82));
  const radius = (y: number, a: number) => thick(y) * swell(y, a) * (1 + o.flutes * (1 - smooth(1, 7, y)) * Math.cos(folds * a + fp + y * 0.3));

  // the boughs, closer together where they are shorter
  const y0 = o.crown * h, y1 = h * 0.975, reach = o.reach * h, spread = (u: number) => 1 / (0.35 + knots(o.shape, u)), steps = 64;
  const upTo = [0]; for (let i = 0; i < steps; i++) upTo.push(upTo[i] + spread((i + 0.5) / steps));
  const heightOf = (f: number) => { const want = f * upTo[steps]; let i = 0; while (i < steps - 1 && upTo[i + 1] < want) i++; return (i + (want - upTo[i]) / (upTo[i + 1] - upTo[i])) / steps; };
  const long = rng() * 2 * Math.PI, holes = Array.from({ length: o.gaps }, () => ({ a: rng() * 2 * Math.PI, u: between(rng, 0.05, 0.8), w: between(rng, 0.6, 1.1), t: between(rng, 0.06, 0.14) })), away = (a: number, b: number) => Math.abs(((((a - b) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
  type Spray = { at: number; az: number; l: number; rise: number; pic: PictureName; flip: boolean; phase: number };
  type Bough = { path: Vec3[]; l: number; u: number; az: number; pic: PictureName; under: PictureName; flip: boolean; phase: number; dead: boolean; from: number; sprays: Spray[] };
  const boughs: Bough[] = [], pick = () => o.pictures[Math.floor(rng() * o.pictures.length)];
  for (let i = 0; i < o.boughs; i++) {
    const u = heightOf(Math.min(0.999, Math.max(0, (i + 0.5 + (rng() - 0.5) * 0.9) / o.boughs))), az = i * 137.5 * DEG + (rng() - 0.5) * 34 * DEG, luck = rng(), hole = holes.some((g) => away(az, g.a) < g.w && Math.abs(u - g.u) < g.t);
    const l = Math.max(0.03 * h, reach * knots(o.shape, u) * (1 + o.lop * Math.cos(az - long)) * (luck < 0.1 ? between(rng, 0.45, 0.65) : between(rng, 0.78, 1.12))), y = y0 + (y1 - y0) * u, wob = (rng() - 0.5) * 14, w = Math.pow(u, 0.85);
    const climb = [0, 1, 2].map((k) => (o.low[k] + (o.high[k] - o.low[k]) * w + wob) * DEG), rise = (s: number) => knots([[0, climb[0]], [0.5, climb[1]], [1, climb[2]]], s), c = at(y);
    const path = bough(c, az, l, 8, rise, (rng() - 0.5) * 0.5, small ? 0.03 : -Infinity), dead = rng() < o.dead * (u < 0.3 ? 2.5 : 1) || (o.top === 'dead' && u > 0.86), sprays: Spray[] = [], first = rng() < 0.5 ? 1 : -1;
    for (let k = 0; k < 4; k++) {
      const s = 0.2 + 0.17 * k + 0.08 * (rng() - 0.5), under = k === 1, side = first * (k % 2 ? 1 : -1), turn = under ? (rng() - 0.5) * 0.7 : side * between(rng, 36, 62) * DEG;
      sprays.push({ at: s, az: az + turn, l: l * (0.6 - 0.36 * s) * between(rng, 0.85, 1.2), rise: rise(s) - (o.hang + (under ? 24 : 0) + rng() * 14) * DEG, pic: pick(), flip: rng() < 0.5, phase: rng() });
    }
    const b: Bough = { path, l, u, az, pic: pick(), under: pick(), flip: rng() < 0.5, phase: rng(), dead, from: Math.max(0.06, 1 - 4.8 / l), sprays };
    if (!hole || rng() < 0.2) boughs.push(b);
  }
  // what is left of the ones that died in the shade
  const snags = Array.from({ length: o.snags }, () => { const y = between(rng, Math.min(0.07 * h, y0 * 0.4), y0 + 0.12 * (h - y0)), l = between(rng, 0.35, 1) * Math.min(3.2, 0.09 * h), drop = between(rng, -4, 26) * DEG, az = rng() * 2 * Math.PI; return { path: bough(at(y), az, l, 4, (s) => -drop * (0.5 + s), (rng() - 0.5) * 0.4), l, flip: rng() < 0.5, phase: rng() }; });

  const wide = (y: number) => Math.max(0.35 * reach, reach * knots(o.shape, Math.min(1, Math.max(0, (y - y0) / (y1 - y0))))) * 0.95;
  const lit: Lit = (p, face) => {
    const c = at(p.y), x = p.x - c.x, z = p.z - c.z, r = Math.hypot(x, z), d = Math.min(1.1, r / wide(p.y)), out = r > 1e-3 ? v3(x / r, 0, z / r) : v3(0, 1, 0), up = Math.min(1, Math.max(0, (p.y - y0) / (y1 - y0)));
    return { n: norm(add(add(scale(out, 0.75 * Math.min(1, d)), scale(UP, 0.32 + 0.3 * up)), scale(face, 0.5))), light: Math.min(1, (0.3 + 0.7 * smooth(0.05, 0.95, d)) * (0.74 + 0.26 * Math.sqrt(up))) };
  };
  /** What hangs is lit as the crown there is, whichever way it is turned. */
  const hung: Lit = (p) => { const q = lit(p, v3(0, 0, 0)); return { n: q.n, light: q.light * 0.9 }; };
  const bare: Lit = (p, face) => ({ n: norm(add(face, scale(UP, 0.6))), light: 0.85 });
  const mossy = (p: Vec3) => o.moss * (1 - 0.75 * smooth(0.4, 0.22 * h, p.y));
  const shade = (p: Vec3) => (0.5 + 0.5 * smooth(-0.1, small ? 0.2 : 0.9, p.y)) * (1 - 0.5 * smooth(y0 - 0.06 * h, y0 + 0.12 * h, p.y));
  const wood: Skin = { bark: o.bark, size: Math.min(o.size, Math.max(0.12, 6.3 * R)), moss: mossy, light: shade };

  const lod = (near: boolean) => {
    const mb = new MeshBuilder(), foot = -Math.min(0.5, 0.12 + 0.6 * R);
    const rings = small ? (near ? [foot, 0.1, 0.3 * h, 0.65 * h, 0.96 * h] : [foot, 0.5 * h, 0.95 * h]) : near ? [foot, -0.05, 0.14, 0.34, 0.6, 1, 1.7, 2.8, 4.5] : [foot, 0.15, 0.7, 2.2];
    if (!small) { const n = near ? 11 : 5, a = rings[rings.length - 1]; for (let i = 1; i <= n; i++) rings.push(a + ((h * 0.985 - a) * i) / n); }
    bole(mb, rings, small ? (near ? 5 : 3) : near ? 14 : 7, at, radius, R, wood);
    for (const b of boughs) {
      const { l, phase } = b, sway = (s: number) => swing(l * s);
      if (near && b.from > 0.1) tube(mb, [b.path[0], along(b.path, b.from + 0.12).p], [0.016 + 0.009 * l, 0.01 + 0.004 * l], 3, { ...wood, size: 0.4, moss: () => o.moss * 0.7, light: () => 0.4, sway: (s) => sway(s * (b.from + 0.12)), phase });
      const L = l * (1 - b.from), pic = b.dead ? 'twigs' : b.pic;
      strip(mb, { picture: pic, path: part(b.path, b.from, 1, near && l > 1 ? 3 : 2), up: UP, wide: L * 0.5 * o.broad * (near ? 1 : 1.05), fold: b.dead ? 0.15 : o.fold, flip: b.flip, sway: [sway(b.from), sway(1)], flutter: 0.012 + 0.006 * L, phase }, b.dead ? bare : lit);
      if (b.dead) continue;
      const veil = L * o.veil, s0 = Math.max(b.from, 0.1), s1 = 0.98; // the small branches that hang from it: a sheet on its edge, most of it below
      if (!small) strip(mb, { picture: b.under, path: part(b.path, s0, s1, near ? 2 : 1).map((p) => v3(p.x, p.y - 0.42 * veil, p.z)), up: v3(-Math.sin(b.az), 0, Math.cos(b.az)), wide: 2.1 * veil, flip: !b.flip, sway: [sway(s0), sway(s1)], flutter: 0.02 + 0.008 * L, phase }, hung);
      for (const [k, s] of b.sprays.entries()) {
        if (near ? l < 0.5 && k > 1 : small ? k !== 1 && (k !== 0 || l < 0.35 * reach) : k !== 0 || l < 0.6 * reach) continue;
        const big = near ? 1 : 1.3, len = Math.min(3.4, s.l * big), p = along(b.path, s.at).p, path = bough(p, s.az, len, near && len > 1.2 ? 2 : 1, (q) => s.rise - 0.35 * o.hang * DEG * q, 0, small ? 0.03 : -Infinity), foot = sway(s.at);
        strip(mb, { picture: s.pic, path, up: UP, wide: len * 0.5 * o.broad * 1.08, fold: o.fold * 0.8, flip: s.flip, sway: [foot, foot + swing(len)], flutter: 0.012 + 0.006 * len, phase }, lit);
      }
    }
    for (const [i, s] of snags.entries()) if (near || i % 2 === 0) strip(mb, { picture: 'twigs', path: part(s.path, 0, 1, near ? 2 : 1), up: UP, wide: s.l * 0.5, fold: near ? 0.3 : 0, flip: s.flip, sway: [0, swing(s.l) * 0.5], flutter: 0.006, phase: s.phase }, bare);
    if (o.top !== 'dead') { // its leader, with the small boughs round it
      const l = small ? 0.3 * h : Math.min(3.6, 0.1 * h), from = h - l;
      const n = near ? 3 : 2, lead = Array.from({ length: n + 1 }, (_, i) => at(from + (l * i) / n));
      for (const turn of [0, 90]) strip(mb, { picture: o.pictures[turn ? 1 : 0], path: lead, up: v3(Math.cos(nod + turn * DEG), 0, Math.sin(nod + turn * DEG)), wide: l * 0.5, sway: [0, 0.03 * l], flutter: 0.02, phase: 0 }, lit);
    }
    return mb.build();
  };
  return [lod(true), lod(false)];
}
