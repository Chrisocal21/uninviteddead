/** The hunting rifle: how its pieces hang together and move. The shapes come from `tools/assets/guns.py`. */
import * as THREE from 'three/webgpu';
import { piece } from './guns';
import type { Grip } from './hand';
import { handSocket } from './handSockets';
import { bolted } from './rules';
import { mount, moving } from './weaponGeometry';

const smooth = (t: number) => { t = THREE.MathUtils.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** How far the bolt slides back (m), how far its handle turns up, and a trigger moves (radians). */
const TRAVEL = 0.074, LIFT = 1.02, PULL = 0.22;
/** The knob on the bolt's handle, and how thick it is (m). */
const KNOB = [0.0385, 0.033, 0.053] as const, THICK = 0.0084;
/** Where the foot of a round is on its way in (m), and how far its nose points up: at your belt, over the open action, and pressed down into it. */
const WAY = { belt: [-0.13, -0.27, 0.13, -0.5], over: [-0.012, 0.088, 0.004, -0.12], open: [0, 0.052, -0.002, -0.03], home: [0, 0.0356, -0.003, 0] } as const;
/** Fingers over the knob, the thumb under it. */
export const BOLT_GRIP: Grip = { wrap: ['index', 'middle', 'ring', 'pinky'], cup: 0.12, pose: {}, thumb: 'round' };

export function createRifle(model: THREE.Object3D) {
  const root = new THREE.Group(); root.name = 'Hunting rifle'; root.visible = false;
  const bolt = piece(model, 'bolt'), trigger = piece(model, 'trigger'), round = piece(model, 'round'); round.visible = false;
  root.add(piece(model, 'action'), piece(model, 'barrel'), piece(model, 'sights'), piece(model, 'stock'), bolt, trigger, round);
  const muzzle = new THREE.Object3D(); muzzle.name = 'Rifle muzzle'; muzzle.position.set(0, 0.044, -0.622); root.add(muzzle);
  const ejection = new THREE.Object3D(); ejection.name = 'Rifle ejection port'; ejection.position.set(0.02, 0.056, -0.03); root.add(ejection);
  mount(root, 'muzzle', [0, 0.044, -0.618]); mount(root, 'butt', [0, -0.0512, 0.398]);
  // What the hands hold on to: the stock, the knob of the bolt, and the round on its way in, which they take from above.
  const knob = new THREE.Object3D(), sockets = { gun: moving(root, root), round: new THREE.Object3D(), bolt: handSocket(knob, 'bolt knob', 'right', [0, 0, 0], [-0.34, 0.66, -0.67], [-1, 0.1, 0.2], THICK) }; root.add(sockets.round, knob);
  { const o = sockets.bolt, out = new THREE.Vector3(0, -0.016, THICK).applyQuaternion(o.quaternion); o.position.copy(out); }
  const back = bolt.position.z, turn = (o: THREE.Object3D, a: readonly number[], b: readonly number[], k: number) => { o.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); o.rotation.x = a[3] + (b[3] - a[3]) * k; };
  return {
    root, muzzle, ejection, sockets,
    /** `rack`: 0 to 1 through working the bolt, or null. `loading`: 0 to 1 through this round, or null. `open`: how far the bolt stands open for loading. Gives back how much your right hand is on the knob. */
    update(rack: number | null, loading: number | null, open: number, pull: number): number {
      const w = rack === null ? { up: 0, back: 0, hand: 0 } : bolted(rack), up = Math.max(w.up, smooth(open * 2.4)), out = Math.max(w.back, smooth((open - 0.35) / 0.55)), k = loading ?? 0, stage = (a: number, b: number) => smooth((k - a) / (b - a));
      bolt.position.z = back + TRAVEL * out; bolt.rotation.z = LIFT * up; trigger.rotation.x = -PULL * pull;
      const x = KNOB[0], y = KNOB[1] - bolt.position.y, c = Math.cos(LIFT * up), s = Math.sin(LIFT * up); knob.position.set(x * c - y * s, bolt.position.y + x * s + y * c, KNOB[2] + TRAVEL * out); knob.rotation.z = LIFT * up * 0.12; // the wrist hardly turns with it
      // the hand goes down for a round, brings it over the open action, and the thumb presses it down
      if (k < 0.24) turn(round, WAY.home, WAY.belt, stage(0, 0.22)); else if (k < 0.64) turn(round, WAY.belt, WAY.over, stage(0.26, 0.62)); else if (k < 0.78) turn(round, WAY.over, WAY.open, stage(0.64, 0.78)); else turn(round, WAY.open, WAY.home, stage(0.79, 0.93));
      round.visible = loading !== null && k > 0.24; sockets.round.position.copy(round.position); sockets.round.position.y = Math.max(round.position.y, k > 0.6 || k < 0.1 ? 0.044 : -1); sockets.round.rotation.set(round.rotation.x, 0, -1.05);
      return Math.max(w.hand, smooth(4 * open * (1 - open)));
    },
  };
}
