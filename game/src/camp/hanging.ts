/** Hangs a thing from its end: its longest side straight down, from 0. */
import { Box3, Group, Vector3, type Object3D } from 'three/webgpu';

export function longest(thing: Object3D, long: number): Group {
  const o = thing.clone(), turn = new Group(), out = new Group(), box = new Box3(), size = new Vector3(), mid = new Vector3(); o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); turn.add(o); out.add(turn);
  turn.updateMatrixWorld(true); box.setFromObject(turn).getSize(size); if (size.x >= size.y && size.x >= size.z) turn.rotation.z = Math.PI / 2; else if (size.z >= size.y) turn.rotation.x = Math.PI / 2;
  turn.scale.setScalar(long / Math.max(size.x, size.y, size.z)); out.updateMatrixWorld(true); box.setFromObject(out).getCenter(mid); turn.position.set(-mid.x, -box.max.y, -mid.z); return out;
}
