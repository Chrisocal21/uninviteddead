/** How a piece of an animal (`joints.ts`) lies on a grate and hangs on a rack, by the grip points in its model. */
import { Box3, Group, Quaternion, Vector3, type Object3D } from 'three/webgpu';
import { ANCHOR_NODES, JOINTS, type JointId } from './joints';

const box = new Box3(), UP = new Vector3(0, 1, 0);
/** The same with its middle at 0, as all the things are. */
export function middled(o: Object3D): Group { const g = new Group(); g.add(o); g.updateMatrixWorld(true); o.position.sub(box.setFromObject(o).getCenter(new Vector3())); g.updateMatrixWorld(true); return g; }
/** It lies flat on what is at 0: touching, not floating and not sunk in. `long`: never longer than this (m), in a pan. */
export function laid(thing: Object3D, id: JointId, long = Infinity): Group { const g = new Group(), o = thing.clone(); o.visible = true; g.add(o); o.scale.multiplyScalar(Math.min(1, long / JOINTS[id].long)); g.updateMatrixWorld(true); o.position.y -= box.setFromObject(g).min.y; return g; }
/** It hangs by its own point, and that is at 0. */
export function hung(thing: Object3D): Group {
  const g = new Group(), turn = new Group(), o = thing.clone(); o.visible = true; turn.add(o); g.add(turn); g.updateMatrixWorld(true); const by = o.getObjectByName(ANCHOR_NODES.hang)!, at = by.getWorldPosition(new Vector3());
  turn.quaternion.setFromUnitVectors(UP.clone().applyQuaternion(by.getWorldQuaternion(new Quaternion())), UP); turn.position.copy(at.applyQuaternion(turn.quaternion).negate()); return g;
}
