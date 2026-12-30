/** Red alder, bigleaf maple, paper birch and willow: one stem or several, limbs that climb to the light, and sprays of leaves round the outside. */
import { type Vec3, v3, add, sub, scale, dot, norm } from '../../util/vec';
import { between } from '../../util/rng';
import type { PlantMesh } from '../generator';
import { PICTURES, type PictureName } from '../pictures';
import { DEG, UP, MeshBuilder, along, bole, bough, flare, part, smooth, strip, tube, type BarkName, type Lit, type Skin } from '../mesh';

export type Habit = {
  bark: BarkName; /** Metres of bark one picture covers. */ size: number; picture: PictureName; /** How much larger than life its sprays are. */ scale: number;
  /** Stems from one root, and how far they lean apart (degrees). */ stems: number; lean: number;
  /** Where the crown starts, and how wide it is from the trunk, as shares of the height. */ crown: number; wide: number; limbs: number; /** Degrees a limb climbs at its foot and at its tip. */ climb: readonly [number, number];
  /** Sprays on a limb, and how far they hang (degrees). */ sprays: number; hang: number; fold: number; roots: number; flare: number; wander: number; /** Moss, on the trunk and on the limbs (0 to 1). */ moss: number; mossy: number;
  /** Ferns that grow on it; dead branches. */ ferns: number; snags: number;
};
export const ALDER: Habit = { bark: 'alder', size: 0.9, picture: 'alder', scale: 1.75, stems: 1, lean: 0, crown: 0.42, wide: 0.24, limbs: 24, climb: [38, 24], sprays: 8, hang: 12, fold: 0.35, roots: 5, flare: 0.3, wander: 0.9, moss: 0.7, mossy: 0.3, ferns: 0, snags: 5 };
export const MAPLE: Habit = { bark: 'maple', size: 1, picture: 'maple', scale: 1.5, stems: 2, lean: 10, crown: 0.3, wide: 0.33, limbs: 24, climb: [48, 22], sprays: 8, hang: 22, fold: 0.4, roots: 6, flare: 0.45, wander: 0.7, moss: 1.3, mossy: 1.25, ferns: 12, snags: 2 };
export const BIRCH: Habit = { bark: 'birch', size: 0.75, picture: 'birch', scale: 1.7, stems: 1, lean: 0, crown: 0.34, wide: 0.19, limbs: 26, climb: [58, 10], sprays: 7, hang: 44, fold: 0.3, roots: 4, flare: 0.25, wander: 0.5, moss: 0.35, mossy: 0.1, ferns: 0, snags: 3 };
export const WILLOW: Habit = { bark: 'dead', size: 0.8, picture: 'willow', scale: 1.5, stems: 4, lean: 22, crown: 0.22, wide: 0.36, limbs: 26, climb: [56, 40], sprays: 8, hang: 8, fold: 0.25, roots: 4, flare: 0.3, wander: 0.5, moss: 0.8, mossy: 0.4, ferns: 0, snags: 3 };

const swing = (s: number) => 0.016 * Math.pow(Math.max(0, s), 1.5);

/** Both LODs of one `h` m tall whose trunk is `R` m thick at breast height. */
export function buildBroadleaf(rng: () => number, h: number, R: number, o: Habit): [PlantMesh, PlantMesh] {
  const y0 = o.crown * h, mid = (y0 + h) / 2, tall = (h - y0) / 2, rx = o.wide * h, az0 = rng() * 2 * Math.PI, lumps = [rng() * 7, rng() * 7, rng() * 7];
  /** How far a point is out in the crown: 0 its middle, 1 its edge, which is lumpy. */
  const out = (p: Vec3) => { const a = Math.atan2(p.z, p.x), lump = 1 + 0.14 * Math.sin(2 * a + lumps[0]) + 0.1 * Math.sin(3 * a + lumps[1] + p.y * 0.5) + 0.08 * Math.sin(p.y * 1.1 + lumps[2]); return Math.hypot(p.x / (rx * lump), (p.y - mid) / tall, p.z / (rx * lump)); };

  // stems: the first is the tallest; the others lean away from it
  type Stem = { path: Vec3[]; r: number; az: number; top: number };
  const stems: Stem[] = Array.from({ length: o.stems }, (_, i) => {
    const az = az0 + (i / o.stems) * 2 * Math.PI + (rng() - 0.5) * 0.7, lean = o.stems > 1 ? (o.lean * between(rng, 0.5, 1.15) * (i ? 1 : 0.45)) * DEG : 0, top = h * (i ? between(rng, 0.66, 0.88) : 0.93), l = top / Math.cos(lean * 0.6), n = 9, foot = o.stems > 1 ? 0.55 * R : 0;
    let p = v3(foot * Math.cos(az), 0, foot * Math.sin(az)), a = az; const path = [p];
    for (let k = 0; k < n; k++) { const s = (k + 0.5) / n, tilt = lean * (1.25 - 0.9 * s) + (rng() - 0.5) * (0.5 * o.wander) / Math.sqrt(h); a += (rng() - 0.5) * 0.9; p = add(p, scale(v3(Math.sin(tilt) * Math.cos(k ? a : az), Math.cos(tilt), Math.sin(tilt) * Math.sin(k ? a : az)), l / n)); path.push(p); }
    return { path, r: R * (o.stems > 1 ? (i ? between(rng, 0.5, 0.68) : 0.78) : 1), az, top: p.y };
  });
  const thick = (s: Stem, t: number) => s.r * (0.08 + 0.92 * Math.pow(1 - t, 0.9));

  type Limb = { path: Vec3[]; r: number; l: number; phase: number; sprays: { at: number; path: Vec3[]; l: number; flip: boolean; up: Vec3; big: boolean }[] };
  const limbs: Limb[] = [], H = PICTURES[o.picture].height * o.scale;
  for (let i = 0; i < o.limbs; i++) {
    const s = stems[i % 5 < 3 ? 0 : i % stems.length], f = (i + 0.3 + 0.4 * rng()) / o.limbs, y = y0 * 0.92 + (s.top * 0.97 - y0 * 0.92) * Math.pow(f, 0.85), t = Math.min(0.97, y / s.top), foot = along(s.path, t), u = Math.min(1, Math.max(0, (y - y0) / (h - y0)));
    const az = i * 137.5 * DEG + az0 + (rng() - 0.5) * 40 * DEG, tilt = (rng() - 0.5) * 16, climb = (q: number) => (o.climb[0] + (o.climb[1] - o.climb[0]) * q + tilt + 26 * u) * DEG;
    // as long as the crown is wide there
    let l = 0.12 * h; for (let g = 0; g < 14; g++) { const tip = bough(foot.p, az, l * 1.12, 4, climb)[4]; if (out(tip) > 0.86) break; l *= 1.12; }
    l *= between(rng, 0.72, 1.06); const path = bough(foot.p, az, l, 6, climb, (rng() - 0.5) * 0.9), sprays: Limb['sprays'] = [], turn0 = rng() < 0.5 ? 1 : -1;
    for (let k = 0; k <= o.sprays; k++) {
      const end = k === o.sprays, q = end ? 0.98 : 0.24 + (0.74 * (k + rng() * 0.8)) / o.sprays, a = along(path, q), c = norm(v3(a.p.x / rx, (a.p.y - mid) / tall, a.p.z / rx), UP), side = k % 2 ? turn0 : -turn0;
      const head = Math.atan2(a.d.z, a.d.x) + (end ? 0 : side * between(rng, 26, 78) * DEG), up = Math.asin(Math.max(-1, Math.min(1, a.d.y))) * 0.6 + c.y * 0.55 + (rng() - 0.5) * 0.5, len = H * between(rng, 0.74, 1.12) * (0.8 + 0.2 * Math.min(1, l / (0.2 * h)));
      const line = bough(a.p, head, len, 3, (g) => up - o.hang * DEG * (0.25 + 1.5 * g)), d = norm(sub(line[3], line[0])), look = norm(add(scale(c, 0.8), add(scale(UP, 0.55), v3((rng() - 0.5) * 0.9, (rng() - 0.5) * 0.5, (rng() - 0.5) * 0.9))));
      sprays.push({ at: q, path: line, l: len, flip: rng() < 0.5, up: norm(sub(look, scale(d, dot(look, d))), UP), big: end || k % 2 === 0 });
    }
    limbs.push({ path, r: Math.max(0.012, thick(s, t) * 0.5 * Math.sqrt(Math.min(1, l / (0.25 * h)))), l, phase: rng(), sprays });
  }
  const crowns = stems.map((s) => Array.from({ length: 4 }, (_, k) => { const a = k * 1.7 + rng(), p = along(s.path, 1 - 0.05 * k).p, len = H * between(rng, 0.7, 1); return { path: bough(p, a, len, 3, (g) => (k ? 0.5 : 1.35) - o.hang * DEG * g * 0.8), l: len, flip: rng() < 0.5, a }; }));
  const snags = Array.from({ length: o.snags }, () => { const s = stems[Math.floor(rng() * stems.length)], t = between(rng, 0.12, o.crown + 0.12), l = between(rng, 0.6, 1.9), az = rng() * 7; return { path: bough(along(s.path, t).p, az, l, 3, (q) => (0.35 - 0.5 * q) + 0.2 * Math.sin(az)), l, flip: rng() < 0.5 }; });
  // licorice ferns, in the moss of the trunk and of the lowest limbs
  const ferns = Array.from({ length: o.ferns }, (_, i) => { const on = i % 3 ? limbs[Math.floor(rng() * Math.min(9, limbs.length))].path : stems[i % stems.length].path, { p } = along(on, i % 3 ? between(rng, 0.06, 0.5) : between(rng, 0.1, 0.5)), az = rng() * 7; return Array.from({ length: 5 }, (_, k) => ({ path: bough(add(p, v3(0, i % 3 ? 0.06 : 0, 0)), az + (k - 2) * 0.62, between(rng, 0.28, 0.5), 3, (q) => 1 - 1.9 * q), frond: (k % 3) as 0 | 1 | 2 })); });

  const swell = flare(rng, o.roots, o.flare, 0.2 + 0.7 * R), leafy: Lit = (p, face) => {
    const d = Math.min(1.1, out(p)), c = norm(v3(p.x / rx, (p.y - mid) / tall, p.z / rx), UP), up = Math.min(1, Math.max(0, (p.y - y0) / (h - y0)));
    return { n: norm(add(add(scale(c, 0.7 * Math.min(1, d)), scale(UP, 0.35)), scale(dot(face, c) < 0 ? scale(face, -1) : face, 0.55))), light: Math.min(1, (0.34 + 0.66 * smooth(0.25, 1, d)) * (0.76 + 0.24 * up)) };
  };
  const plain: Lit = (p, face) => ({ n: norm(add(face, scale(UP, 0.7))), light: 0.85 }), shade = (p: Vec3) => (0.55 + 0.45 * smooth(-0.1, 0.8, p.y)) * (1 - 0.42 * smooth(y0, y0 + 0.2 * h, p.y));
  const wood: Skin = { bark: o.bark, size: Math.min(o.size, Math.max(0.2, 6.3 * R)), moss: (p) => o.moss * (1 - 0.6 * smooth(0.5, 0.45 * h, p.y)), light: shade };

  const lod = (near: boolean) => {
    const mb = new MeshBuilder(), foot = -Math.min(0.4, 0.12 + 0.6 * R);
    stems.forEach((s, i) => {
      const n = near ? 9 : 4, sides = near ? (i ? 8 : 12) : i ? 4 : 6;
      if (o.stems === 1) { // one trunk, with its roots
        const rings = near ? [foot, -0.04, 0.12, 0.3, 0.6, 1.1] : [foot, 0.12, 0.7], a = rings[rings.length - 1]; for (let k = 1; k <= n; k++) rings.push(a + ((s.top - a) * k) / n);
        bole(mb, rings, sides, (y) => { const q = along(s.path, Math.max(0, y / s.top)).p; return v3(q.x, y, q.z); }, (y, a2) => thick(s, Math.min(1, Math.max(0, y / s.top))) * swell(y, a2), s.r, wood);
      } else { const path = [add(s.path[0], v3(0, foot, 0)), ...part(s.path, 0.012, 1, n)]; tube(mb, path, path.map((p, k) => thick(s, Math.max(0, k - 1) / n) * (k < 2 ? 1 + o.flare * (k ? 0.45 : 1) : 1)), sides, wood); }
    });
    for (const b of limbs) {
      const sway = (s: number) => swing(b.l * s), n = near ? 4 : 2, end = near ? 0.92 : 0.7;
      tube(mb, part(b.path, 0, end, n), Array.from({ length: n + 1 }, (_, k) => b.r * (1 - 0.8 * (k / n) * end)), near ? 4 : 3, { ...wood, size: Math.min(wood.size, 0.5), moss: () => o.mossy, light: shade, sway: (s) => sway(s * end), phase: b.phase });
      for (const s of b.sprays) {
        if (!near && !s.big) continue;
        const k = near ? 1 : 1.42, foot = sway(s.at), path = near ? part(s.path, 0, 1, 2) : part(s.path.map((p) => add(s.path[0], scale(sub(p, s.path[0]), k))), 0, 1, 1);
        strip(mb, { picture: o.picture, path, up: s.up, wide: s.l * k * 0.5 * 1.08, fold: near ? o.fold : o.fold * 0.8, flip: s.flip, sway: [foot, foot + swing(s.l)], flutter: 0.03, phase: b.phase }, leafy);
      }
    }
    for (const c of crowns) for (const [k, s] of c.entries()) if (near || k < 3) strip(mb, { picture: o.picture, path: part(s.path, 0, 1, near ? 2 : 1), up: k ? UP : v3(Math.cos(s.a), 0, Math.sin(s.a)), wide: s.l * 0.54, fold: k ? o.fold : 0.15, flip: s.flip, sway: [0.03, 0.03 + swing(s.l)], flutter: 0.03, phase: 0.3 }, leafy);
    for (const [i, s] of snags.entries()) if (near || !(i % 2)) strip(mb, { picture: 'twigs', path: part(s.path, 0, 1, near ? 2 : 1), up: UP, wide: s.l * 0.5, flip: s.flip, sway: [0, 0.02], flutter: 0.005, phase: 0 }, plain);
    if (near) for (const f of ferns) for (const s of f) strip(mb, { picture: 'fern', frond: s.frond, path: s.path, up: UP, wide: 0.24, sway: [0, 0.01], flutter: 0.01, phase: 0 }, plain);
    return mb.build();
  };
  return [lod(true), lod(false)];
}
