/** Draws the stumps you leave, and a tree on its way down and lying there. The tree is the one that stood there. */
import { Group, InstancedMesh, Matrix4, Quaternion, Vector3, type Object3D } from 'three/webgpu';
import type { Pt } from '../land/valley/types';
import { STUB, over } from './felling';
import { stumpShapes, stumpSkins } from './stump';

type Spot = { x: number; y: number; z: number; r: number };
const MANY = 300, /** How deep a stump goes into the ground, which may slope (m). */ SUNK = 0.3;
export type Down = Spot & { dir: Pt; high: number; /** Seconds since it went. */ t: number; /** How far over it ends up (radians): the ground is not level. */ flat: number; logs: number; branches: number; /** Against full grown. */ size: number; object: Object3D; landed: boolean };

export function createFelling() {
  const object = new Group(), shapes = stumpShapes(STUB + SUNK), skins = stumpSkins(), bark = new InstancedMesh(shapes.bark, skins.bark, MANY), wood = new InstancedMesh(shapes.wood, skins.wood, MANY);
  object.name = 'felling'; for (const m of [bark, wood]) { m.count = 0; m.visible = false; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; object.add(m); }
  const m4 = new Matrix4(), q = new Quaternion(), axis = new Vector3(), at = new Vector3(), turn = new Matrix4(), back = new Matrix4(), UP = new Vector3(0, 1, 0);
  const stumps = (all: Spot[]) => {
    const some = all.slice(-MANY); some.forEach((s, i) => { m4.compose(at.set(s.x, s.y - SUNK, s.z), q.setFromAxisAngle(UP, (s.x * 12.9 + s.z * 78.2) % 6.28), new Vector3(s.r, 1, s.r)); bark.setMatrixAt(i, m4); wood.setMatrixAt(i, m4); });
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
