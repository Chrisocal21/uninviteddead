/**
 * One big shape that reaches over the whole land is always all drawn, however little of it you see. Cut into pieces of land, each piece is left out on its own when it is not in the picture, or not in a layer of shadow.
 * The corners and the list of them are still there only once: a piece is a stretch of that list.
 */
import { BufferAttribute, BufferGeometry, Mesh, Sphere, Vector3 } from 'three/webgpu';

/** The stretch of `g` that is `count` corners long from `from` on: the same numbers, with its own size. */
export function stretch(g: BufferGeometry, from: number, count: number): BufferGeometry {
  const part = new BufferGeometry(), at = g.getAttribute('position').array, of = g.index!.array, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const [name, a] of Object.entries(g.attributes)) part.setAttribute(name, a);
  part.setIndex(g.index); part.setDrawRange(from, count);
  for (let i = from; i < from + count; i++) for (let k = 0; k < 3; k++) { const v = at[of[i] * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  part.boundingSphere = new Sphere(new Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2);
  return part;
}

/** Cuts `mesh` into pieces of `size` m. The first of them is `mesh` itself, the others hang on it. Its list is put in another order, so nobody may remember places in it. */
export function inPieces(mesh: Mesh, size: number): Mesh {
  const g = mesh.geometry, at = g.getAttribute('position').array, of = g.index!.array, runs = new Map<string, number[]>();
  for (let t = 0; t < of.length; t += 3) { const key = `${Math.floor(at[of[t] * 3] / size)},${Math.floor(at[of[t] * 3 + 2] / size)}`; (runs.get(key) ?? runs.set(key, []).get(key)!).push(of[t], of[t + 1], of[t + 2]); }
  if (runs.size < 2) return mesh;
  const sorted = new Uint32Array(of.length); let n = 0; const starts = [...runs.values()].map((r) => { sorted.set(r, n); n += r.length; return [n - r.length, r.length] as const; });
  g.setIndex(new BufferAttribute(sorted, 1));
  starts.forEach(([from, count], i) => {
    const part = stretch(g, from, count); if (!i) { mesh.geometry = part; return; }
    const m = new Mesh(part, mesh.material); m.name = mesh.name; m.renderOrder = mesh.renderOrder; m.layers.mask = mesh.layers.mask; m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; mesh.add(m);
  });
  return mesh;
}
