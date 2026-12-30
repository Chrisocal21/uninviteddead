/** Shapes for what is wound, tied or pulled over a weapon. They are measured on the weapon itself, so they sit tight on whatever is there. */
import * as THREE from 'three/webgpu';
import { mulberry32 } from '../land/util/rng';

const AROUND = 36, TURN = Math.PI * 2;
/** A weapon cut across: the middle of the cut, and how far out it goes all the way round, as if a cloth were pulled tight over it (m). */
export type Girth = { x: number; z: number; r: Float32Array };
/** What something is wound round: its girth anywhere along y. */
export type Body = (y: number) => Girth;
export const pipe = (r: number, x = 0, z = 0): Body => { const g = { x, z, r: new Float32Array(AROUND).fill(r) }; return () => g; };
/** The smallest shape without hollows round all of these points. */
function tight(points: [number, number][]): Girth {
  const p = points.sort((a, b) => a[0] - b[0] || a[1] - b[1]), side = (list: [number, number][]) => { const h: [number, number][] = []; for (const q of list) { while (h.length > 1) { const [a, b] = [h[h.length - 2], h[h.length - 1]]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break; h.pop(); } h.push(q); } h.pop(); return h; };
  const hull = [...side(p), ...side([...p].reverse())], xs = hull.map((q) => q[0]), zs = hull.map((q) => q[1]), x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2, r = new Float32Array(AROUND);
  for (let i = 0; i < AROUND; i++) { const dx = Math.cos((i / AROUND) * TURN), dz = Math.sin((i / AROUND) * TURN); let far = Infinity; hull.forEach((a, k) => { const b = hull[(k + 1) % hull.length], nx = b[1] - a[1], nz = a[0] - b[0], on = nx * dx + nz * dz; if (on > 1e-9) far = Math.min(far, (nx * (a[0] - x) + nz * (a[1] - z)) / on); }); r[i] = Number.isFinite(far) ? far : 0; }
  return { x, z, r };
}
/** Everything under each thing, cut across at these heights along the y of the frame beside it. `near`: what is further off than this does not count: lowest and highest x, lowest and highest z. */
export function bodyOf(all_: [thing: THREE.Object3D, frame: THREE.Object3D][], heights: number[], near: [number, number, number, number]): Body {
  const m = new THREE.Matrix4(), reach = new THREE.Box3(), cuts = heights.map(() => [] as [number, number][]), low = Math.min(...heights), high = Math.max(...heights);
  for (const [of, frame] of all_) { of.updateWorldMatrix(true, true); frame.updateWorldMatrix(true, false); const inverse = frame.matrixWorld.clone().invert(); of.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return; const g = o.geometry as THREE.BufferGeometry; m.multiplyMatrices(inverse, o.matrixWorld); if (!g.boundingBox) g.computeBoundingBox();
    reach.copy(g.boundingBox!).applyMatrix4(m); if (reach.max.y < low || reach.min.y > high || reach.max.x < near[0] || reach.min.x > near[1] || reach.max.z < near[2] || reach.min.z > near[3]) return; // nowhere near
    const at = g.getAttribute('position'), index = g.index, n = index ? index.count : at.count, e = m.elements, p = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) { const x = at.getX(i), y = at.getY(i), z = at.getZ(i); p[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { // each side of each triangle, once from its lower to its upper end
      let a = (index ? index.getX(i + k) : i + k) * 3, b = (index ? index.getX(i + ((k + 1) % 3)) : i + ((k + 1) % 3)) * 3; if (p[a + 1] > p[b + 1]) [a, b] = [b, a]; const y0 = p[a + 1], y1 = p[b + 1]; if (y1 <= y0 || y1 < low || y0 > high) continue;
      for (let h = 0; h < heights.length; h++) { const y = heights[h]; if (y < y0 || y > y1) continue; const t = (y - y0) / (y1 - y0), x = p[a] + (p[b] - p[a]) * t, z = p[a + 2] + (p[b + 2] - p[a + 2]) * t; if (x >= near[0] && x <= near[1] && z >= near[2] && z <= near[3]) cuts[h].push([x, z]); }
    }
  }); }
  const found = heights.map((y, i) => [y, cuts[i]] as const).filter(([, c]) => c.length > 2), ys = found.map(([y]) => y), all = found.map(([, c]) => tight(c));
  return all.length ? blend(ys, all) : pipe(0.015);
}
export const blend = (ys: number[], all: Girth[]): Body => (y) => {
  if (all.length === 1 || y <= ys[0]) return all[0]; if (y >= ys[ys.length - 1]) return all[all.length - 1];
  let i = 0; while (y > ys[i + 1]) i++; const k = (y - ys[i]) / (ys[i + 1] - ys[i]), a = all[i], b = all[i + 1]; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, r: a.r.map((r, j) => r + (b.r[j] - r) * k) };
};
/** The same, this much thicker (m). */
export const thicker = (on: Body, by: number): Body => (y) => { const g = on(y); return { ...g, r: g.r.map((r) => r + by) }; };
/** The place on it in this direction (radians from +x towards +z), `off` metres out from it. */
export function onto(on: Body, y: number, angle: number, off = 0, to = new THREE.Vector3()): THREE.Vector3 {
  const g = on(y), f = ((((angle / TURN) % 1) + 1) % 1) * AROUND, i = Math.floor(f), k = f - i, r = g.r[i % AROUND] * (1 - k) + g.r[(i + 1) % AROUND] * k + off; return to.set(g.x + Math.cos(angle) * r, y, g.z + Math.sin(angle) * r);
}

/** A grid of places as a surface. It faces away from `inside(row)`. `sharp`: with a crease along every line of it. */
function surface(grid: THREE.Vector3[][], uv: (i: number, j: number) => [number, number], inside: (i: number) => THREE.Vector3, sharp = false): THREE.BufferGeometry {
  const n = grid.length, wide = grid[0].length, cols = sharp ? Array.from({ length: (wide - 1) * 2 }, (_, k) => (k + 1) >> 1) : Array.from({ length: wide }, (_, k) => k), w = cols.length, p = new Float32Array(n * w * 3), t = new Float32Array(n * w * 2), index: number[] = [];
  grid.forEach((row, i) => cols.forEach((c, j) => { row[c].toArray(p, (i * w + j) * 3); [t[(i * w + j) * 2], t[(i * w + j) * 2 + 1]] = uv(i, c); }));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < w - 1; j += sharp ? 2 : 1) { const a = i * w + j; index.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const i = Math.floor(n / 2), j = Math.floor((wide - 1) / 2), a = grid[i][j], b = grid[Math.min(i + 1, n - 1)][j], c = grid[i][j + 1]; // which way did that come out?
  if (b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().sub(inside(i))) < 0) for (let k = 0; k < index.length; k += 3) [index[k + 1], index[k + 2]] = [index[k + 2], index[k + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(t, 2)); g.setIndex(index); g.computeVertexNormals(); g.userData.laid = true; return g;
}
/** Slow, smooth ups and downs from -1 to 1. */
const wander = (rnd: () => number) => { const a = [0, 1, 2].map(() => rnd() * TURN), f = [0.31 + rnd() * 0.1, 0.77 + rnd() * 0.2, 1.9 + rnd() * 0.5]; return (t: number) => (Math.sin(t * f[0] * TURN + a[0]) + 0.6 * Math.sin(t * f[1] * TURN + a[1]) + 0.3 * Math.sin(t * f[2] * TURN + a[2])) / 1.9; };
/** A strip wound round it from one end to the other, each turn over the edge of the one before. The top of its picture is the edge that lies on top, and the bottom is dark, where the next turn covers it. */
export function wound(on: Body, o: { from: number; to: number; turns: number; wide: number; thick: number; loose?: number; seed: number; start?: number; tile?: number }): THREE.BufferGeometry {
  const rnd = mulberry32(o.seed), along = wander(rnd), across = wander(rnd), high = wander(rnd), dir = Math.sign(o.to - o.from), steps = Math.round(o.turns * 40), cut = [[-0.5, 0.2], [-0.487, 1.42], [-0.28, 1.4], [0.1, 1], [0.5, 0.3]], grid: THREE.Vector3[][] = [], loose = o.loose ?? 0;
  for (let i = 0; i <= steps; i++) {
    const s = i / 40, mid = o.from + (o.to - o.from) * (s / o.turns) + loose * along(s), wide = o.wide * (1 + 0.14 * across(s)), end = Math.min(1, s * 4 + 0.05, (o.turns - s) * 4 + 0.05), a = (o.start ?? 0) + s * TURN;
    grid.push(cut.map(([u, h], j) => onto(on, mid + dir * u * wide, a, o.thick * h * end * (j ? 1 + 0.22 * high(s * 2.7 + j * 0.37) : 1))));
  }
  const tile = o.tile ?? 0.08, long = grid.map(() => 0); for (let i = 1; i <= steps; i++) long[i] = long[i - 1] + grid[i][2].distanceTo(grid[i - 1][2]);
  const bare = (i: number) => 1 - 0.5 * Math.min(1, Math.max(0, (i / 40 - o.turns + 1.2) * 6)); // no turn lies over the last one, so it gets the half of its picture without the shadow
  return surface(grid, (i, j) => [long[i] / tile, 1 - (cut[j][0] + 0.5) * bare(i)], (i) => { const g = on(grid[i][2].y); return new THREE.Vector3(g.x, grid[i][2].y, g.z); });
}
/** Pulled over it like a sock: `thick(k, angle)` along it, from 0 to 1, and round it. `grain`: the picture lies along it, as in wood. */
export function sleeve(on: Body, o: { from: number; to: number; rows: number; tile: number; grain?: boolean; thick: (k: number, angle: number) => number }): THREE.BufferGeometry {
  const grid: THREE.Vector3[][] = [];
  for (let i = -1; i <= o.rows + 1; i++) { const k = Math.min(1, Math.max(0, i / o.rows)), y = o.from + (o.to - o.from) * k, lip = i < 0 || i > o.rows; grid.push(Array.from({ length: AROUND + 1 }, (_, j) => { const a = (j / AROUND) * TURN; return onto(on, y, a, lip ? 0 : o.thick(k, a)); })); }
  const r = on((o.from + o.to) / 2).r.reduce((s, v) => s + v, 0) / AROUND; return surface(grid, (i, j) => { const a = ((j / AROUND) * TURN * r) / o.tile, b = grid[i][0].y / o.tile + (i < 0 ? 0.02 : 0); return o.grain ? [b, a] : [a, b]; }, (i) => { const g = on(grid[i][0].y); return new THREE.Vector3(g.x, grid[i][0].y, g.z); });
}
/** Something long that is cut the same all the way: a cord, a strap, a strip of cloth. `cut` goes round it, sideways and up; `up` says where up is. */
export function sweep(path: THREE.Vector3[], cut: [number, number][], o: { up?: (i: number) => THREE.Vector3; closed?: boolean; tile: number; sharp?: boolean; thin?: (k: number) => number }): THREE.BufferGeometry {
  const n = path.length, at = (i: number) => (o.closed ? path[((i % (n - 1)) + (n - 1)) % (n - 1)] : path[Math.min(n - 1, Math.max(0, i))]), t = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0.13, 1, 0.31).normalize(), last = new THREE.Vector3(), long = [0];
  const grid = path.map((p, i) => {
    t.copy(at(i + 1)).sub(at(i - 1)).normalize(); last.copy(o.up ? o.up(i) : up); last.addScaledVector(t, -last.dot(t)); if (last.lengthSq() < 1e-8) last.set(1, 0, 0).addScaledVector(t, -t.x); last.normalize(); up.copy(last); side.crossVectors(t, last);
    if (i) long.push(long[i - 1] + p.distanceTo(path[i - 1])); const k = o.thin?.(i / (n - 1)) ?? 1; return [...cut, cut[0]].map(([a, b]) => p.clone().addScaledVector(side, a * k).addScaledVector(last, b * k));
  });
  const edge = [...cut, cut[0]], far = [0]; for (let j = 1; j < edge.length; j++) far.push(far[j - 1] + Math.hypot(edge[j][0] - edge[j - 1][0], edge[j][1] - edge[j - 1][1]));
  return surface(grid, (i, j) => [long[i] / o.tile, 1 - far[j] / far[far.length - 1]], (i) => path[i], o.sharp); // the outside of a strip gets the upper, light half of its picture
}
const ring = (r: number, n = 6): [number, number][] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TURN) * r, Math.sin((i / n) * TURN) * r]);
/** A cord along these places. */
export const cord = (path: THREE.Vector3[], r: number, closed = false) => sweep(path, ring(r), { tile: 0.02 * (r / 0.0032), closed });
/** A cord wound round it, turn by turn, from one end to the other. */
export function coil(on: Body, from: number, to: number, r: number, o: { gap?: number; start?: number; seed?: number } = {}): THREE.BufferGeometry {
  const step = r * 2 * (o.gap ?? 1.02), turns = Math.abs(to - from) / step, n = Math.round(turns * 28), uneven = wander(mulberry32(o.seed ?? 5));
  return cord(Array.from({ length: n + 1 }, (_, i) => { const s = i / 28; return onto(on, from + Math.sign(to - from) * step * (s + 0.12 * uneven(s * 1.3)), (o.start ?? 0) + s * TURN, r * (0.82 + 0.12 * uneven(s * 0.9 + 4))); }), r);
}
/** A flat strip through these places, bent like something soft. */
export const strip = (points: THREE.Vector3[], wide: number, thick: number, up: THREE.Vector3, o: { tile?: number; n?: number; thin?: (k: number) => number } = {}) => sweep(new THREE.CatmullRomCurve3(points).getPoints(o.n ?? 14), [[-wide / 2, 0], [-wide / 2, thick], [0, thick * 1.25], [wide / 2, thick], [wide / 2, 0]], { up: () => up, tile: o.tile ?? 0.08, sharp: true, thin: o.thin });
/** Round and round on itself, like a bandage in a drawer. It stands on y, `wide` high. */
export function rolled(o: { inner: number; turns: number; wide: number; thick: number; seed: number; tail?: number }): THREE.BufferGeometry {
  const rnd = mulberry32(o.seed), uneven = wander(rnd), n = Math.round(o.turns * 30), path: THREE.Vector3[] = []; let a = 0, r = o.inner;
  for (let i = 0; i <= n; i++) { a = (i / 30) * TURN; r = o.inner + (i / 30) * o.thick * 1.18; path.push(new THREE.Vector3(Math.cos(a) * r * (1 + 0.03 * uneven(i / 30)), o.thick * 0.9 * uneven(i / 41), Math.sin(a) * r * (1 - 0.03 * uneven(i / 30)))); }
  const end = path[n], out = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)); for (let i = 1; i <= 8 && o.tail; i++) path.push(end.clone().addScaledVector(out, (o.tail * i) / 8).add(new THREE.Vector3(Math.cos(a) * 0.004 * Math.sin(i * 0.7), -0.0004 * i * i, Math.sin(a) * 0.004 * Math.sin(i * 0.7))));
  const w = o.wide / 2; return sweep(path, [[-w, 0], [-w, o.thick], [w, o.thick], [w, 0]], { up: (i) => path[i].clone().setY(0).normalize(), tile: 0.08, sharp: true });
}
/** Lumpy, like a knot or a wad of steel wool. */
export function lump(size: [number, number, number], seed: number, rough = 0.18, detail = 2): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.5, detail), p = g.getAttribute('position'), one = new Map<string, number>(), index = Array.from({ length: p.count }, (_, i) => { const k = `${p.getX(i).toFixed(4)} ${p.getY(i).toFixed(4)} ${p.getZ(i).toFixed(4)}`, had = one.get(k); if (had !== undefined) return had; one.set(k, i); return i; }), rnd = mulberry32(seed), waves = Array.from({ length: 5 }, () => [rnd() * 7 - 3.5, rnd() * 7 - 3.5, rnd() * 7 - 3.5, rnd() * TURN]), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + (rough * waves.reduce((s, [a, b, c, d]) => s + Math.sin(v.x * a * 2 + v.y * b * 2 + v.z * c * 2 + d), 0)) / 5; p.setXYZ(i, v.x * k * size[0], v.y * k * size[1], v.z * k * size[2]); }
  g.setIndex(index); g.computeVertexNormals(); return g;
}
