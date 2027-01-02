/** Draws the bedrolls you have laid out: the same model the camps have, lying along the slope. */
import { Group, Matrix4, Vector3, type Object3D } from 'three/webgpu';
import { LONG, WIDE, onRoll, type Roll } from './bedroll';

export function createBedrolls(copy: (r: Roll) => Object3D, floorAt: (x: number, z: number, feet: number) => number) {
  const object = new Group(), drawn = new Map<Roll, Object3D>();
  object.name = 'bedrolls';
  const at = (r: Roll, u: number, v: number) => { const p = onRoll(r, u, v); return new Vector3(p.x, floorAt(p.x, p.z, r.y + 0.5), p.z); };
  return {
    object,
    /** Draws these, and takes away the rest. */
    show(rolls: Roll[]) {
      for (const [r, m] of drawn) if (!rolls.includes(r)) { object.remove(m); drawn.delete(r); }
      for (const r of rolls) {
        if (drawn.has(r)) continue;
        const m = copy(r), along = at(r, LONG / 2, 0).sub(at(r, -LONG / 2, 0)).normalize(), across = at(r, 0, WIDE / 2).sub(at(r, 0, -WIDE / 2)).normalize(), up = along.clone().cross(across).normalize();
        m.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(across, up, across.clone().cross(up)));
        m.position.set(r.x, r.y + 0.02, r.z);
        object.add(m); drawn.set(r, m);
      }
    },
  };
}
