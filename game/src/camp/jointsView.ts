/** The leg, the ribs, the skinned rabbit and the pelt as plain shapes made here, until the real models are there, and how each one lies and hangs by its grip points (`joints.ts`). Clean, like at a butcher's. */
import { Box3, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardNodeMaterial, Quaternion, Shape, ShapeGeometry, SphereGeometry, Vector2, Vector3, type Object3D } from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ANCHOR_NODES, JOINTS, type JointId } from './joints';

const MEAT = '#a03a38', DARK = '#7f2629', FAT = '#dcb8a2', BONE = '#ddd2b8', paint = (color: string, rough = 0.5) => new MeshStandardNodeMaterial({ color: new Color(color).multiplyScalar(0.42), roughness: rough, metalness: 0 });
const made = (color: string, all: BufferGeometry[], rough?: number) => { const g = all.length > 1 ? mergeGeometries(all.map((q) => (q.index ? q.toNonIndexed() : q)).map((q) => { q.deleteAttribute('uv'); return q; }))! : all[0], m = new Mesh(g, paint(color, rough)); m.castShadow = m.receiveShadow = true; return m; };
const ball = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, a = 12, b = 8) => new SphereGeometry(r, a, b).scale(sx, sy, sz).translate(x, y, z);
/** A round profile along the long way of it: how far along, and how thick there. */
const lathe = (p: readonly (readonly [number, number])[], n = 16) => new LatheGeometry(p.map(([x, r]) => new Vector2(r, x)), n).rotateZ(-Math.PI / 2);
/** Each lies as it would on a table: the long way from left to right, the side it lies on down. */
const SHAPES: Record<JointId, () => Object3D> = {
  leg: () => { const g = new Group(); g.add(
    made(MEAT, [lathe([[-0.25, 0], [-0.245, 0.03], [-0.21, 0.068], [-0.15, 0.09], [-0.08, 0.092], [0, 0.07], [0.07, 0.044], [0.13, 0.027], [0.19, 0.019], [0.2, 0]]).scale(1, 0.62, 1)]),
    made(DARK, [ball(0.05, -0.245, 0, 0, 0.22, 0.8, 1.1)]), made(BONE, [lathe([[-0.262, 0], [-0.262, 0.017], [-0.24, 0.017], [-0.24, 0]], 10), lathe([[0.17, 0.011], [0.22, 0.01], [0.235, 0.016], [0.248, 0.015], [0.25, 0]], 10)], 0.75),
    made(FAT, [ball(0.05, -0.15, 0.032, 0.012, 1.5, 0.52, 0.95), ball(0.02, 0.1, 0.006, 0.006, 3, 0.9, 1)])); return g; },
  ribs: () => { const g = new Group(), n = 8, at = (i: number) => (i - (n - 1) / 2) * 0.032, arch = (q: BufferGeometry) => { const p = q.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.014 - 1.7 * p.getZ(i) ** 2); q.computeVertexNormals(); return q; };
    g.add(made(MEAT, Array.from({ length: n }, (_, i) => arch(new CapsuleGeometry(0.0165, 0.13, 3, 7).rotateX(Math.PI / 2).scale(1, 0.72, 1).translate(at(i), 0, 0.002)))), made(FAT, Array.from({ length: n - 1 }, (_, i) => arch(new CapsuleGeometry(0.0055, 0.12, 2, 5).rotateX(Math.PI / 2).translate(at(i) + 0.016, 0.006, 0)))),
      made(DARK, [new CapsuleGeometry(0.02, 0.225, 3, 9).rotateZ(Math.PI / 2).scale(1, 0.85, 1).translate(0, 0.004, -0.082)]), made(BONE, Array.from({ length: n }, (_, i) => arch(new CylinderGeometry(0.0055, 0.0055, 0.2, 6, 4).rotateX(Math.PI / 2).translate(at(i), -0.011, 0.016))), 0.75)); return g; },
  rabbit: () => { const g = new Group(), leg = (x: number, z: number, long: number, thick: number, out: number) => lathe([[0, 0], [0.004, thick * 0.8], [long * 0.28, thick], [long * 0.62, thick * 0.55], [long * 0.94, thick * 0.3], [long, 0]], 9).rotateY(out).translate(x, 0, z);
    g.add(made('#b4584f', [lathe([[-0.115, 0], [-0.11, 0.016], [-0.085, 0.03], [-0.04, 0.036], [0, 0.031], [0.035, 0.034], [0.062, 0.026], [0.075, 0]], 14).scale(1, 0.9, 1), leg(0.022, 0.018, 0.113, 0.024, -0.1), leg(0.022, -0.018, 0.113, 0.024, 0.1), leg(-0.07, 0.022, 0.066, 0.014, Math.PI + 0.62), leg(-0.07, -0.022, 0.066, 0.014, Math.PI - 0.62)]),
      made(FAT, [ball(0.019, -0.03, 0.022, 0, 2.2, 0.5, 0.7), ball(0.01, 0.045, 0.02, 0.018, 2, 0.5, 0.8), ball(0.01, 0.045, 0.02, -0.018, 2, 0.5, 0.8)]), made(BONE, [ball(0.0075, 0.133, 0, 0.029, 1, 1, 1, 8, 6), ball(0.0075, 0.133, 0, -0.029, 1, 1, 1, 8, 6)], 0.75)); return g; },
  pelt: () => { const g = new Group(), half = [[0.15, 0.018], [0.125, 0.036], [0.115, 0.082], [0.088, 0.088], [0.075, 0.058], [0, 0.066], [-0.07, 0.064], [-0.096, 0.094], [-0.122, 0.082], [-0.122, 0.034], [-0.15, 0.014]] as const, s = new Shape();
    half.forEach(([x, z], i) => (i ? s.lineTo(x, z) : s.moveTo(x, z))); [...half].reverse().forEach(([x, z]) => s.lineTo(x, -z)); s.closePath();
    const sheet = (y: number, up: boolean) => { const q = new ShapeGeometry(s).rotateX(up ? -Math.PI / 2 : Math.PI / 2), p = q.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setY(i, y); q.computeVertexNormals(); return q; };
    const rim = made('#8a7358', [...half, ...[...half].reverse().map(([x, z]) => [x, -z] as const)].map(([x, z], i, all) => { const [x1, z1] = all[(i + 1) % all.length], d = Math.hypot(x1 - x, z1 - z); return new CylinderGeometry(0.006, 0.006, d + 0.006, 6).rotateZ(Math.PI / 2).rotateY(-Math.atan2(z1 - z, x1 - x)).translate((x + x1) / 2, 0, (z + z1) / 2); }), 1);
    g.add(made('#8a7358', [sheet(0.006, true)], 1), made('#d7b79e', [sheet(-0.006, false)], 0.8), rim, made('#a08a6c', [ball(0.03, 0.01, 0.005, 0, 3.6, 0.22, 0.8)], 1), made('#ece6da', [ball(0.016, -0.152, 0.003, 0, 1, 0.5, 1, 9, 6)], 1)); return g; },
};
export const plain = (id: JointId): Object3D => SHAPES[id]();

const spot = (o: Object3D, id: JointId, which: keyof typeof ANCHOR_NODES): Vector3 | null => { const n = o.getObjectByName(ANCHOR_NODES[which]); if (n) return n.getWorldPosition(new Vector3()); const p = JOINTS[id][which]; return p && new Vector3(...p); }, box = new Box3();
/** The same thing in metres and round its middle, the way the plain shapes are, whatever the model came like. Its anchors go along. */
export function fitted(o: Object3D, id: JointId): Group {
  const turn = new Group(), g = new Group(), size = new Vector3(), mid = new Vector3(); turn.add(o); g.add(turn); g.updateMatrixWorld(true); const own = !!o.getObjectByName(ANCHOR_NODES.place);
  if (own) { box.setFromObject(o).getCenter(mid); const down = spot(o, id, 'place')!.sub(mid).normalize(), to = new Quaternion().setFromUnitVectors(down, new Vector3(0, -1, 0)); turn.quaternion.copy(to); g.updateMatrixWorld(true); } // the side it lies on, down
  const ahead = own ? (spot(o, id, id === 'ribs' ? 'second' : 'hang') ?? new Vector3(1, 0, 0)).sub(box.setFromObject(g).getCenter(mid)) : null; if (ahead) { const spin = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(ahead.z, ahead.x)); turn.quaternion.premultiply(spin); g.updateMatrixWorld(true); } // and its thin end to the right
  box.setFromObject(g).getSize(size); turn.scale.setScalar(JOINTS[id].long / Math.max(size.x, size.y, size.z)); g.updateMatrixWorld(true); box.setFromObject(g).getCenter(mid); turn.position.sub(mid); g.updateMatrixWorld(true); return g;
}
/** It lies flat on what is at 0: touching, not floating and not sunk in. `long`: never longer than this (m), in a pan. */
export function laid(thing: Object3D, id: JointId, long = Infinity): Group { const g = new Group(), o = thing.clone(); o.visible = true; g.add(o); o.scale.multiplyScalar(Math.min(1, long / JOINTS[id].long)); g.updateMatrixWorld(true); o.position.y -= box.setFromObject(g).min.y; return g; }
/** It hangs by its own point, and that is at 0. */
export function hung(thing: Object3D, id: JointId): Group {
  const g = new Group(), turn = new Group(), o = thing.clone(); o.visible = true; turn.add(o); g.add(turn); g.updateMatrixWorld(true); const at = spot(o, id, 'hang')!; turn.quaternion.setFromUnitVectors(at.clone().setY(0).normalize(), new Vector3(0, 1, 0)); turn.position.copy(at.applyQuaternion(turn.quaternion).negate()); return g;
}
