/** Mesh-building helpers shared by the plant forms: a growable vertex buffer, tubes of bark, strips that wear a picture of leaves, and curves. */
import { type Vec3, v3, add, sub, scale, dot, cross, norm, len, lerp } from '../util/vec';
import type { PlantMesh } from './generator';
import { PICTURES, PICTURE_NAMES, type Picture, type PictureName } from './pictures';

export type Material = PlantMesh['groups'][number]['material'];
export const DEG = Math.PI / 180, UP: Readonly<Vec3> = v3(0, 1, 0);
/** The barks, in the order of their layers (tools/trees/bark.py makes them). */
export const BARKS = ['fir', 'hemlock', 'cedar', 'alder', 'maple', 'birch', 'dead'] as const;
export type BarkName = (typeof BARKS)[number];

/**
 * What a corner carries besides its place: how far its branch swings it in a strong wind (m); how far it flutters (m, leaves) or how
 * mossy it is (0 to 1, bark); its look (`lookOf`); and how much of the sky it sees (0 to 1).
 */
export type Info = [number, number, number, number];
/** Which picture or bark it wears, as a whole number, and in what is left over when its branch swings (0 to 1): one number for both. */
export const lookOf = (layer: number, phase: number) => layer + 0.1 + 0.8 * (phase - Math.floor(phase));

/** Rotates `v` about the unit axis `k` by `a` radians (Rodrigues). */
export function rotate(v: Vec3, k: Vec3, a: number): Vec3 {
  const c = Math.cos(a), s = Math.sin(a);
  return add(add(scale(v, c), scale(cross(k, v), s)), scale(k, dot(k, v) * (1 - c)));
}
/** Any unit vector perpendicular to the unit vector `d`. */
export const perpendicular = (d: Vec3) => norm(cross(d, Math.abs(d.y) < 0.9 ? v3(0, 1, 0) : v3(1, 0, 0)));
/** 0 below `a`, 1 above `b`, and smooth between. */
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The value at `x` of a line through `[x, value]` points. */
export function knots(k: readonly (readonly [number, number])[], x: number): number {
  let i = 1; while (i < k.length - 1 && x > k[i][0]) i++;
  const [a, va] = k[i - 1], [b, vb] = k[i], t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return va + (vb - va) * t;
}

/** Growable mesh: `begin` says what the next triangles are made of, and `build` puts each material's together. */
export class MeshBuilder {
  private p: number[] = []; private n: number[] = []; private uv: number[] = []; private inf: number[] = [];
  private idx: Record<Material, number[]> = { bark: [], leaf: [], rock: [] };
  private now: number[] = this.idx.bark;
  get tris() { return (this.idx.bark.length + this.idx.leaf.length + this.idx.rock.length) / 3; }
  get vertices() { return this.p.length / 3; }

  begin(material: Material) { this.now = this.idx[material]; }
  vert(p: Vec3, n: Vec3, u: number, v: number, info: Info): number {
    this.p.push(p.x, p.y, p.z);
    this.n.push(n.x, n.y, n.z);
    this.uv.push(u, v);
    this.inf.push(info[0], info[1], info[2], info[3]);
    return this.p.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) { this.now.push(a, b, c); }
  quad(a: number, b: number, c: number, d: number) { this.now.push(a, b, c, a, c, d); }

  build(): PlantMesh {
    const groups: PlantMesh['groups'] = [], all: number[] = [];
    for (const material of ['bark', 'leaf', 'rock'] as const) if (this.idx[material].length) { groups.push({ start: all.length, count: this.idx[material].length, material }); for (const i of this.idx[material]) all.push(i); }
    return { positions: new Float32Array(this.p), normals: new Float32Array(this.n), uvs: new Float32Array(this.uv), info: new Float32Array(this.inf), indices: new Uint32Array(all), groups };
  }
}

// ---------- curves ----------

/**
 * A branch's middle line: from `from`, heading `az` round the trunk, `l` m long in `n` steps, climbing `rise(s)` radians at each point
 * along it (s from 0 to 1) and turned `turn` radians by its tip. It lies along the ground, `floor`, rather than go into it.
 */
export function bough(from: Vec3, az: number, l: number, n: number, rise: (s: number) => number, turn = 0, floor = -Infinity): Vec3[] {
  const out = [from]; let p = from;
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n, e = rise(s), a = az + turn * s, c = Math.cos(e);
    p = add(p, scale(v3(c * Math.cos(a), Math.sin(e), c * Math.sin(a)), l / n)); if (p.y < floor) p = v3(p.x, floor, p.z);
    out.push(p);
  }
  return out;
}
/** The point `s` (0 to 1) of the way along a line of points, and the way it heads there. */
export function along(path: readonly Vec3[], s: number): { p: Vec3; d: Vec3 } {
  const n = path.length - 1, f = Math.min(n - 1e-6, Math.max(0, s * n)), i = Math.floor(f);
  return { p: lerp(path[i], path[i + 1], f - i), d: norm(sub(path[i + 1], path[i])) };
}
/** `n` steps of a line of points, from `s0` to `s1` of its length: the same line with fewer corners. */
export const part = (path: readonly Vec3[], s0: number, s1: number, n: number): Vec3[] => Array.from({ length: n + 1 }, (_, i) => along(path, s0 + ((s1 - s0) * i) / n).p);

// ---------- bark ----------

/** How a piece of wood looks: its bark, how many metres of it one picture covers, how mossy it is, how much sky it sees, and how its branch swings. */
export type Skin = { bark: BarkName; size: number; moss: (p: Vec3) => number; light: (p: Vec3) => number; /** Metres, by how far along it (0 to 1). */ sway?: (s: number) => number; phase?: number };

/** Join rows of corners, each `sides + 1` long, into a skin. */
const weave = (mb: MeshBuilder, rows: number[], sides: number) => {
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < sides; j++) { const a = rows[i] + j, b = rows[i + 1] + j; mb.quad(a, a + 1, b + 1, b); }
};

/** A tube along `path` with `radii`, `sides` around, and flat caps on its ends if asked for. The bark is as large on thin wood as fits round it a whole number of times. */
export function tube(mb: MeshBuilder, path: readonly Vec3[], radii: readonly number[], sides: number, skin: Skin, caps: { start?: boolean; end?: boolean } = {}) {
  const rows: number[] = [], last = path.length - 1, z = lookOf(BARKS.indexOf(skin.bark), skin.phase ?? 0), round = Math.max(1, Math.round((2 * Math.PI * Math.max(...radii)) / skin.size)); mb.begin('bark');
  let side = perpendicular(norm(sub(path[1], path[0]))), v = 0;
  const ring = (i: number, t: Vec3, face: Vec3 | null) => {
    const bi = cross(t, side), at = mb.vertices, sway = skin.sway?.(i / last) ?? 0;
    for (let j = 0; j <= sides; j++) {
      const a = (2 * Math.PI * j) / sides, d = add(scale(side, Math.cos(a)), scale(bi, Math.sin(a))), p = add(path[i], scale(d, radii[i]));
      if (face) mb.vert(p, face, 0.5 + (0.5 * radii[i] * Math.cos(a)) / skin.size, 0.5 + (0.5 * radii[i] * Math.sin(a)) / skin.size, [sway, skin.moss(p) * 0.5, z, skin.light(p) * 0.8]);
      else mb.vert(p, d, (j / sides) * round, v, [sway, skin.moss(p), z, skin.light(p)]);
    }
    return at;
  };
  for (let i = 0; i <= last; i++) {
    const t = norm(sub(path[Math.min(last, i + 1)], path[Math.max(0, i - 1)]));
    side = norm(sub(side, scale(t, dot(side, t))), perpendicular(t)); // carried along without a twist
    if (i > 0) v += (len(sub(path[i], path[i - 1])) * round) / Math.max(0.03, Math.PI * (radii[i] + radii[i - 1]));
    rows.push(ring(i, t, null));
    if ((i === 0 && caps.start) || (i === last && caps.end)) {
      const out = i ? t : scale(t, -1), at = ring(i, t, out), c = mb.vert(path[i], out, 0.5, 0.5, [skin.sway?.(i / last) ?? 0, 0, z, skin.light(path[i]) * 0.8]);
      for (let j = 0; j < sides; j++) if (i) mb.tri(c, at + j, at + j + 1); else mb.tri(c, at + j + 1, at + j);
    }
  }
  weave(mb, rows, sides);
}

/**
 * A trunk: `at(y)` is its middle `y` m up and `radius(y, a)` how thick it is there, `a` radians round. `rings` are the heights that get a row of corners.
 * Its bark gets finer as the trunk gets thinner, as it does on a real one.
 */
export function bole(mb: MeshBuilder, rings: readonly number[], sides: number, at: (y: number) => Vec3, radius: (y: number, a: number) => number, thick: number, skin: Skin) {
  const z = lookOf(BARKS.indexOf(skin.bark), 0), round = Math.max(1, Math.round((2 * Math.PI * thick) / skin.size)), rows: number[] = []; let v = 0; mb.begin('bark');
  const on = (y: number, a: number) => { const c = at(y), r = radius(y, a); return v3(c.x + r * Math.cos(a), y, c.z + r * Math.sin(a)); };
  rings.forEach((y, i) => {
    if (i) v += ((y - rings[i - 1]) * round) / Math.max(0.25 * thick, (radius(y, 0) + radius(rings[i - 1], 0)) / 2) / (2 * Math.PI);
    rows.push(mb.vertices);
    for (let j = 0; j <= sides; j++) {
      const a = (-2 * Math.PI * j) / sides, p = on(y, a), n = norm(cross(sub(on(y + 0.05, a), on(y - 0.05, a)), sub(on(y, a + 0.05), on(y, a - 0.05)))), out = dot(n, v3(Math.cos(a), 0, Math.sin(a))) < 0 ? scale(n, -1) : n;
      mb.vert(p, out, (j / sides) * round, v, [0, skin.moss(p), z, skin.light(p)]);
    }
  });
  weave(mb, rows, sides);
}

/** Roots that swell the foot of a trunk: how much thicker it is `y` m up and `a` radians round. `n` of them, `much` at the ground, gone by about `high` m up. */
export function flare(rng: () => number, n: number, much: number, high: number): (y: number, a: number) => number {
  const roots = Array.from({ length: n }, (_, i) => ({ a: ((i + (rng() - 0.5) * 0.7) / n) * 2 * Math.PI, k: 0.6 + 0.8 * rng(), w: 5 + 6 * rng() }));
  return (y, a) => {
    const f = Math.exp(-Math.max(-0.4, y) / high); if (f < 0.01) return 1;
    let lobe = 0; for (const r of roots) lobe = Math.max(lobe, r.k * Math.exp(r.w * (Math.cos(a - r.a) - 1)));
    return 1 + much * f * (0.3 + 0.95 * lobe * Math.min(1, f * 1.6));
  };
}

// ---------- leaves ----------

/** How a corner of a strip is lit: the way it faces for the light, and how much of the sky it sees. */
export type Lit = (p: Vec3, face: Vec3) => { n: Vec3; light: number };
export type Strip = {
  picture: PictureName; /** Its middle, from the foot to the tip, with a row of corners at each point. */ path: readonly Vec3[]; /** Roughly where its upper side looks. */ up: Vec3;
  /** How wide the whole picture is (m). */ wide: number; /** How far its two sides hang (radians); 0: flat, with half the corners. */ fold?: number; flip?: boolean;
  /** One of the three fronds of the fern picture. */ frond?: 0 | 1 | 2; /** Show the picture from this height up (0 to 1). */ from?: number;
  /** Metres its foot and its tip swing, and its edges flutter, in a strong wind. */ sway: readonly [number, number]; flutter: number; phase: number;
};

const outlines = new Map<string, [number[], number[]]>();
/** How far left and right of its middle a picture's leaves go at each of `rows + 1` heights, so that straight edges between them leave nothing out. */
function outline(name: PictureName, rows: number, from: number): [number[], number[]] {
  const key = `${name} ${rows} ${from}`, had = outlines.get(key); if (had) return had;
  const p: Picture = PICTURES[name], fit = (edge: readonly number[]) => {
    const last = edge.length - 1, at = (v: number) => knots(edge.map((e, i) => [i / last, e] as const), v), w = Array.from({ length: rows + 1 }, (_, i) => at(from + ((1 - from) * i) / rows));
    for (let turn = 0; turn < 4; turn++) edge.forEach((e, k) => {
      const f = ((k / last - from) / (1 - from)) * rows; if (f < 0) return;
      const i = Math.min(rows - 1, Math.floor(f)), t = f - i, short = e - (w[i] * (1 - t) + w[i + 1] * t); if (short <= 0) return;
      const s = (1 - t) ** 2 + t * t; w[i] = Math.min(0.5, w[i] + (short * (1 - t)) / s); w[i + 1] = Math.min(0.5, w[i + 1] + (short * t) / s);
    });
    return w;
  };
  const out: [number[], number[]] = [fit(p.left), fit(p.right)]; outlines.set(key, out); return out;
}

/** A strip of leaves: a picture on a bent, folded band, cut close to what is in it. */
export function strip(mb: MeshBuilder, s: Strip, lit: Lit) {
  const rows = s.path.length - 1, from = s.from ?? 0, fold = s.fold ?? 0, z = lookOf(PICTURE_NAMES.indexOf(s.picture), s.phase), [left, right] = s.frond === undefined ? outline(s.picture, rows, from) : [[], []];
  const c = Math.cos(fold), h = Math.sin(fold), ids: number[][] = []; mb.begin('leaf');
  for (let i = 0; i <= rows; i++) {
    const p = s.path[i], d = norm(sub(s.path[Math.min(rows, i + 1)], s.path[Math.max(0, i - 1)])), side = norm(cross(d, s.up), perpendicular(d)), face = norm(cross(side, d)), t = i / rows, v = from + (1 - from) * t;
    const sway = s.sway[0] + (s.sway[1] - s.sway[0]) * t * Math.sqrt(t), row: number[] = [];
    const corner = (w: number, u: number, edge: number) => { const at = w ? add(p, add(scale(side, w * s.wide * c), scale(face, -Math.abs(w) * s.wide * h))) : p, q = lit(at, face); return mb.vert(at, q.n, u, v, [sway, s.flutter * (0.25 + 0.75 * t) * edge, z, q.light]); };
    if (s.frond !== undefined) { const m = (s.frond + 0.5) / 3; row.push(corner(-1 / 6, m - 1 / 6, 1), corner(1 / 6, m + 1 / 6, 1)); } else {
      const [l, r] = s.flip ? [right[i], left[i]] : [left[i], right[i]], k = s.flip ? -1 : 1;
      row.push(corner(-l, 0.5 - k * l, 1)); if (fold) row.push(corner(0, 0.5, 0.5)); row.push(corner(r, 0.5 + k * r, 1));
    }
    ids.push(row);
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j + 1 < ids[i].length; j++) mb.quad(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j]);
}
