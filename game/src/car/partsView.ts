/** Draws the bolt-on parts: steel tube, plate and plank, made here to fit the El Cajon, in the car's own metres. The bull bar and the roof basket began as Project Baja's (`build_accessories.py`). Placeholders until there are better ones. */
import { BoxGeometry, BufferAttribute, Color, CylinderGeometry, Group, Matrix4, Mesh, Quaternion, TorusGeometry, Vector3, type BufferGeometry, type Material } from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dated } from './aged';
import type { PartId } from './parts';

type V = [number, number, number];
type Finish = [color: number, rough: number, metal: number];
const BLACK: Finish = [0x1d2023, 0.62, 0.55], BARE: Finish = [0x6d6f70, 0.5, 0.75], RUST: Finish = [0x5e3a25, 0.9, 0.2], WOOD: Finish = [0x6f5940, 0.95, 0], STRAP: Finish = [0x7d6c4a, 0.95, 0], ROPE: Finish = [0x8b8577, 0.9, 0.1];
/** High enough to be past the sills: these rust in spots, not from below. */
const OVER = 0.6;
const Y = new Vector3(0, 1, 0), ONE = new Vector3(1, 1, 1);

/** Joins bits of steel and wood into one shape, in the car's own paint: how rough and metal each is travels with its color. */
class Shop {
  private bits: BufferGeometry[] = [];
  private add(g: BufferGeometry, f: Finish, m: Matrix4) {
    const [color, rough, metal] = f;
    const n = g.getAttribute('position').count, c = new Color(color), rgb = new Float32Array(n * 3), finish = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { rgb.set([c.r, c.g, c.b], i * 3); finish.set([rough, metal], i * 2); }
    g.deleteAttribute('uv'); g.setAttribute('color', new BufferAttribute(rgb, 3)); g.setAttribute('finish', new BufferAttribute(finish, 2)); g.clearGroups(); this.bits.push(dated(g.applyMatrix4(m), f === BLACK ? 'paint' : f === BARE || f === RUST ? 'bright' : 'cloth', OVER));
  }
  tube(f: Finish, r: number, ...points: V[]) { // each bend and end is capped by its neighbor's end
    for (let i = 1; i < points.length; i++) { const a = new Vector3(...points[i - 1]), way = new Vector3(...points[i]).sub(a), long = way.length(); this.add(new CylinderGeometry(r, r, long + r * 0.7, 8), f, new Matrix4().compose(a.addScaledVector(way, 0.5), new Quaternion().setFromUnitVectors(Y, way.normalize()), ONE)); }
    return this;
  }
  box(f: Finish, size: V, at: V, turn: V = [0, 0, 0]) { const q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), turn[0]).multiply(new Quaternion().setFromAxisAngle(Y, turn[1])); this.add(new BoxGeometry(...size), f, new Matrix4().compose(new Vector3(...at), q, ONE)); return this; }
  ring(f: Finish, r: number, thick: number, at: V) { this.add(new TorusGeometry(r, thick, 6, 12), f, new Matrix4().makeRotationY(Math.PI / 2).setPosition(...at)); return this; }
  done() { const g = mergeGeometries(this.bits)!; this.bits.forEach((b) => b.dispose()); return g; }
}
const both = (draw: (s: 1 | -1) => void) => { draw(1); draw(-1); };

const MAKE: Record<PartId, (k: Shop) => void> = {
  bullbar(k) {
    k.tube(BLACK, 0.032, [-0.86, 0.5, 2.68], [-0.78, 0.5, 2.88], [0.78, 0.5, 2.88], [0.86, 0.5, 2.68]).tube(BLACK, 0.026, [-0.42, 0.77, 2.87], [0.42, 0.77, 2.87]);
    k.tube(BLACK, 0.032, [-0.42, 0.34, 2.86], [-0.42, 0.98, 2.87], [-0.34, 1.05, 2.87], [0.34, 1.05, 2.87], [0.42, 0.98, 2.87], [0.42, 0.34, 2.86]);
    both((s) => { k.tube(BLACK, 0.024, [s * 0.42, 0.95, 2.87], [s * 0.74, 0.9, 2.86], [s * 0.84, 0.8, 2.82], [s * 0.84, 0.52, 2.8]); k.box(BARE, [0.012, 0.16, 0.34], [s * 0.42, 0.44, 2.72]); k.box(RUST, [0.07, 0.03, 0.07], [s * 0.42, 0.5, 2.88]); });
  },
  rambar(k) {
    k.box(BLACK, [1.36, 0.3, 0.14], [0, 0.49, 2.93]).box(BARE, [1.36, 0.02, 0.17], [0, 0.65, 2.92]).box(BLACK, [1.2, 0.16, 0.02], [0, 0.32, 2.92], [0.5, 0, 0]);
    both((s) => {
      k.box(BLACK, [0.36, 0.3, 0.13], [s * 0.83, 0.49, 2.86], [0, s * 0.42, 0]).box(BARE, [0.36, 0.02, 0.16], [s * 0.83, 0.65, 2.855], [0, s * 0.42, 0]).box(RUST, [0.012, 0.3, 0.145], [s * 0.675, 0.49, 2.932]);
      k.box(BARE, [0.016, 0.2, 0.36], [s * 0.4, 0.46, 2.72]).ring(BARE, 0.045, 0.014, [s * 0.5, 0.42, 3.03]).box(RUST, [0.05, 0.08, 0.03], [s * 0.5, 0.47, 3]);
      k.tube(BLACK, 0.028, [s * 0.3, 0.64, 2.9], [s * 0.3, 1.1, 2.88]).tube(BLACK, 0.026, [s * 0.52, 0.88, 2.88], [s * 0.84, 0.88, 2.83], [s * 0.9, 0.64, 2.8]).tube(BLACK, 0.022, [s * 0.69, 0.64, 2.88], [s * 0.69, 0.88, 2.855]);
      for (const x of [0.36, 0.6]) k.tube(BARE, 0.014, [s * x, 0.56, 2.995], [s * x, 0.56, 3.01]);
    });
    k.tube(BLACK, 0.034, [-0.52, 0.64, 2.9], [-0.52, 1.04, 2.88], [-0.44, 1.12, 2.88], [0.44, 1.12, 2.88], [0.52, 1.04, 2.88], [0.52, 0.64, 2.9]).tube(BLACK, 0.026, [-0.52, 0.88, 2.89], [0.52, 0.88, 2.89]);
    k.tube(ROPE, 0.052, [-0.14, 0.5, 3.03], [0.14, 0.5, 3.03]); both((s) => k.box(BARE, [0.05, 0.16, 0.13], [s * 0.18, 0.5, 3.03])); k.box(BARE, [0.16, 0.05, 0.02], [0, 0.42, 3.09]); // the winch
  },
  hoodrack(k) {
    const y = 1.2; k.tube(BLACK, 0.022, [-0.62, y, 1.3], [0.62, y, 1.3], [0.62, y, 2.2], [-0.62, y, 2.2], [-0.62, y, 1.3]);
    for (const z of [1.52, 1.75, 1.98]) k.tube(BLACK, 0.016, [-0.62, y, z], [0.62, y, z]);
    both((s) => { for (const [z, low] of [[1.34, 1.105], [2.16, 1.07]]) k.tube(BARE, 0.018, [s * 0.56, low, z], [s * 0.56, y, z]).box(RUST, [0.1, 0.014, 0.1], [s * 0.56, low + 0.012, z]); k.box(STRAP, [0.05, 0.008, 0.94], [s * 0.3, y + 0.024, 1.75]).box(BARE, [0.065, 0.016, 0.05], [s * 0.3, y + 0.03, 2.05]); });
  },
  roofrack(k) {
    const lo = 1.81, hi = 1.93, x = 0.63, z0 = -0.36, z1 = 0.55, loop = (y: number, r: number) => k.tube(BLACK, r, [-x, y, z0], [x, y, z0], [x, y, z1], [-x, y, z1], [-x, y, z0]);
    loop(lo, 0.018); loop(hi, 0.022);
    for (const [px, pz] of [[0, z0], [0, z1], ...[-1, 1].flatMap((s) => [z0, 0.095, z1].map((z) => [s * x, z]))]) k.tube(BLACK, 0.014, [px, lo, pz], [px, hi, pz]);
    for (let i = 0; i < 6; i++) k.box(WOOD, [1.2, 0.016, 0.125], [0, lo + 0.012, z0 + 0.08 + i * 0.15]);
    both((s) => { for (const z of [-0.24, 0.42]) k.tube(BARE, 0.016, [s * x, lo, z], [s * 0.7, 1.7, z]).box(RUST, [0.05, 0.02, 0.09], [s * 0.7, 1.7, z]); });
  },
};
const shapes = new Map<PartId, BufferGeometry>();
/** One of them, where it goes on the car. `metal`: the car's own material. */
export function partMesh(id: PartId, metal: Material): Group {
  let g = shapes.get(id); if (!g) { const k = new Shop(); MAKE[id](k); shapes.set(id, (g = k.done())); }
  const o = new Group(), m = new Mesh(g, metal); m.castShadow = m.receiveShadow = true; o.name = id; o.add(m); return o;
}
