/** Draws the stumps you leave, and a tree on its way down and lying there. The tree is the one that stood there. */
import { CylinderGeometry, Group, InstancedMesh, Matrix4, MeshStandardNodeMaterial, Quaternion, Vector3, type Object3D } from 'three/webgpu';
import type { Pt } from '../land/valley/types';
import { STUB, over } from './felling';

type Spot = { x: number; y: number; z: number; r: number };
const MANY = 300;
export type Down = Spot & { dir: Pt; high: number; /** Seconds since it went. */ t: number; /** How far over it ends up (radians): the ground is not level. */ flat: number; logs: number; branches: number; /** Against full grown. */ size: number; object: Object3D; landed: boolean };

export function createFelling() {
  const object = new Group(), bark = new InstancedMesh(new CylinderGeometry(0.92, 1.18, 1, 14, 1, true), new MeshStandardNodeMaterial({ color: '#3d3128', roughness: 1 }), MANY), wood = new InstancedMesh(new CylinderGeometry(0.92, 0.92, 0.02, 14), new MeshStandardNodeMaterial({ color: '#a98a5e', roughness: 0.95 }), MANY);
  object.name = 'felling'; for (const m of [bark, wood]) { m.count = 0; m.visible = false; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; object.add(m); }
  const m4 = new Matrix4(), q = new Quaternion(), axis = new Vector3(), at = new Vector3(), turn = new Matrix4(), back = new Matrix4(), none = new Quaternion();
  const stumps = (all: Spot[]) => {
    const some = all.slice(-MANY); some.forEach((s, i) => { bark.setMatrixAt(i, m4.compose(at.set(s.x, s.y + STUB / 2 - 0.15, s.z), none, new Vector3(s.r, STUB + 0.3, s.r))); wood.setMatrixAt(i, m4.compose(at.set(s.x, s.y + STUB, s.z), none, new Vector3(s.r, 1, s.r))); });
    for (const m of [bark, wood]) { m.count = some.length; m.visible = some.length > 0; m.instanceMatrix.needsUpdate = true; }
  };
  return {
    object, stumps,
    lay(d: Down) { d.object.matrixAutoUpdate = false; object.add(d.object); },
    /** Never throw its shape away: the trees that still stand are drawn with the same one, and the picture would freeze. */
    clear(d: Down) { object.remove(d.object); },
    update(all: Down[]) {
      for (const d of all) { // it turns about the edge of its stump
        const px = d.x + d.dir.x * d.r, pz = d.z + d.dir.z * d.r, py = d.y + STUB; axis.set(d.dir.z, 0, -d.dir.x);
        d.object.matrix.makeTranslation(px, py, pz).multiply(turn.makeRotationFromQuaternion(q.setFromAxisAngle(axis, d.flat * over(d.t)))).multiply(back.makeTranslation(-px, -py, -pz));
      }
    },
    warm(p: { x: number; y: number; z: number } | null) { stumps(p ? [{ ...p, r: 0.3 }] : []); },
  };
}
