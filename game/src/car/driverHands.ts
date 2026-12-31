/** Your own two hands on the steering wheel, as you see them from the seat. They hang on the column, in the same gloves and sleeves as with a gun. Where they hold it is in `wheel.ts`. */
import { Group, Object3D, Quaternion, Vector3 } from 'three/webgpu';
import { FORE, UPPER } from '../gun/arm';
import { KNIFE_GRIP, PALM_GRIP, type Hold } from '../gun/hand';
import { handSocket } from '../gun/handSockets';
import { WHEEL, holdAt, type Side } from './wheel';
import { sleeved } from './wiresModel';

/** Arms are drawn at this much of their size, as with a gun. Your shoulders, in the car's own metres (left, up, ahead). */
const SIZE = 0.8, SHOULDER = { out: 0.19, y: 1.2, z: 0.03 };
/** The palm comes at the rim from outside and from your side of it (radians). */
const ROUND = 0.62;
export function createDriverHands() {
  const object = new Group(), up = new Vector3(0, 0, 1), lean = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -WHEEL.lean); object.name = 'hands on the wheel'; object.rotation.y = Math.PI; object.visible = false;
  const both = (['right', 'left'] as const).map((side: Side) => {
    const k = side === 'right' ? 1 : -1, { g, hand, arm } = sleeved(k), on = new Object3D(); g.add(on); object.add(g);
    // a spot on the rim for the palm, on something that goes round the middle of the wheel
    const socket = handSocket(on, `wheel, ${side}`, side, [k * (WHEEL.r + Math.cos(ROUND) * WHEEL.thick), 0, Math.sin(ROUND) * WHEEL.thick], [k * Math.sin(ROUND), 0, -Math.cos(ROUND)], [0, 1, 0], WHEEL.thick, WHEEL.thick);
    const holds: Hold = { grip: KNIFE_GRIP, socket }, opens: Hold = { grip: PALM_GRIP, socket };
    // the shoulder from the middle of the wheel, turned into the column's own way of standing
    const shoulder = new Vector3(-k * SHOULDER.out, SHOULDER.y - WHEEL.y, SHOULDER.z - WHEEL.z).applyQuaternion(lean); shoulder.x *= -1; shoulder.z *= -1;
    return { side, k, g, hand, arm, on, holds, opens, shoulder };
  });
  const wrist = new Vector3(), way = new Vector3(), elbow = new Vector3(), pole = new Vector3(), end = new Vector3(), thumb = new Vector3(), back = new Vector3();
  const A = FORE * SIZE, B = UPPER * SIZE;
  return {
    object, ready: Promise.all(both.map((b) => b.hand.ready)),
    /** `turned`: how far the front wheels are turned. `seen`: you look out of the seat, and both hands are free for this. */
    update(turned: number, seen: boolean) {
      object.visible = seen; if (!seen) return;
      for (const { side, k, hand, arm, on, holds, opens, shoulder } of both) {
        const angle = holdAt(side, turned); on.quaternion.setFromAxisAngle(up, side === 'right' ? angle : angle - Math.PI); on.updateMatrixWorld(true);
        hand.blendPose(holds, opens, 0); if (!hand.getWrist(wrist)) continue; hand.getSide(thumb);
        // from the wrist to the elbow and on to the shoulder, the elbow hanging out and down
        way.copy(shoulder).sub(wrist); const far = Math.min(way.length(), (A + B) * 0.995); way.normalize(); const along = (A * A - B * B + far * far) / (2 * far), off = Math.sqrt(Math.max(0, A * A - along * along));
        pole.set(k * 0.55, -1, 0.1); pole.addScaledVector(way, -pole.dot(way)).normalize(); elbow.copy(wrist).addScaledVector(way, along).addScaledVector(pole, off); end.copy(wrist).addScaledVector(way, far);
        back.copy(elbow).sub(wrist).normalize(); arm.pose(wrist.clone().divideScalar(SIZE), elbow.clone().divideScalar(SIZE), end.clone().divideScalar(SIZE), thumb); hand.bendWrist(back);
      }
    },
    /** Once while loading, so nothing has to be made while you play. */
    warm(on: boolean) { object.visible = on; },
  };
}
