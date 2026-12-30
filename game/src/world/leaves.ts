/** Every door in one drawing. Each has its own stretch of the mesh, and only one that moves is written again: a door on its own costs a drawing, one more for its glass, and another for every layer of shadow. */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardNodeMaterial, type Material } from 'three/webgpu';
import { Kit } from './kit';

let clear: MeshStandardNodeMaterial | null = null;
/** The panes of the doors and windows you can go through. */
export const clearGlass = () => (clear ??= new MeshStandardNodeMaterial({ color: '#9fb0ae', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, side: DoubleSide }));
/** Its glass, if it has any: left, right, bottom and top (m). */
export type Pane = readonly [number, number, number, number] | null;
/** Makes one door in the frame it hangs in: the hinge at zero, its foot on zero, shut along x. */
export type Leaf = (k: Kit) => Pane;

type Stretch = { from: number; n: number; mesh: Mesh; base: Float32Array; faces: Int8Array };
export function createLeaves(material: Material) {
  const object = new Group(), wood = new Mesh(new BufferGeometry(), material), glass = new Mesh(new BufferGeometry(), clearGlass()); let each: Stretch[][] = [];
  wood.name = 'doors wood'; wood.castShadow = wood.receiveShadow = true; glass.name = 'doors glass'; glass.renderOrder = 2; wood.frustumCulled = glass.frustumCulled = wood.visible = glass.visible = false; object.add(wood, glass);
  const write = (i: number, at: (s: Stretch, a: number, pos: Float32Array, nor: Int8Array) => void) => {
    for (const s of each[i]) {
      const p = s.mesh.geometry.getAttribute('position') as BufferAttribute, n = s.mesh.geometry.getAttribute('normal') as BufferAttribute; for (let a = s.from; a < s.from + s.n; a++) at(s, a, p.array as Float32Array, n.array as Int8Array);
      p.addUpdateRange(s.from * 3, s.n * 3); n.addUpdateRange(s.from * 4, s.n * 4); p.needsUpdate = n.needsUpdate = true;
    }
  };
  /** It is gone: all its corners in one spot, far below. */
  const hide = (i: number) => write(i, (_, a, pos) => { pos[a * 3] = pos[a * 3 + 2] = 0; pos[a * 3 + 1] = -500; });
  return {
    object, hide,
    /** Which doors there are. They show once they are put somewhere. */
    fill(all: Leaf[]) {
      const k = new Kit(), cuts: [number, number, Pane][] = all.map((make) => { const from = k.points; k.at(0, 0, 0); const pane = make(k); return [from, k.points - from, pane]; }), panes = cuts.filter((c) => c[2]);
      const g = new BufferGeometry(), pos = new Float32Array(panes.length * 12), nor = new Int8Array(panes.length * 16), idx = new Uint16Array(panes.length * 6);
      panes.forEach(([, , p], i) => { const [x0, x1, y0, y1] = p!; pos.set([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0], i * 12); for (let c = 0; c < 4; c++) nor[i * 16 + c * 4 + 2] = 127; idx.set([0, 1, 2, 0, 2, 3].map((v) => v + i * 4), i * 6); });
      g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 4, true)); g.setIndex(new BufferAttribute(idx, 1));
      wood.geometry.dispose(); glass.geometry.dispose(); wood.geometry = k.geometry(); glass.geometry = g; wood.visible = k.triangles > 0; glass.visible = panes.length > 0;
      const own = (mesh: Mesh) => ({ mesh, base: (mesh.geometry.getAttribute('position').array as Float32Array).slice(), faces: (mesh.geometry.getAttribute('normal').array as Int8Array).slice() }), w = own(wood), v = own(glass); let c = 0;
      each = cuts.map(([from, n, pane]) => [{ from, n, ...w }, ...(pane ? [{ from: c++ * 4, n: 4, ...v }] : [])]); all.forEach((_, i) => hide(i)); for (const m of [wood, glass]) for (const n of ['position', 'normal']) (m.geometry.getAttribute(n) as BufferAttribute).clearUpdateRanges(); // they go over whole the first time
    },
    /** Hangs one: where its hinge stands, which way it is turned, and how far it leans along itself (radians). */
    put(i: number, x: number, y: number, z: number, yaw: number, lean = 0) {
      const c = Math.cos(yaw), s = Math.sin(yaw), cl = Math.cos(lean), sl = Math.sin(lean);
      write(i, ({ base, faces }, a, pos, nor) => {
        const p = a * 3, n = a * 4, u = base[p] * cl - base[p + 1] * sl, w = base[p + 2], m = faces[n] * cl - faces[n + 1] * sl, o = faces[n + 2];
        pos[p] = x + u * c + w * s; pos[p + 1] = y + base[p] * sl + base[p + 1] * cl; pos[p + 2] = z - u * s + w * c;
        nor[n] = Math.round(m * c + o * s); nor[n + 1] = Math.round(faces[n] * sl + faces[n + 1] * cl); nor[n + 2] = Math.round(o * c - m * s);
      });
    },
  };
}
