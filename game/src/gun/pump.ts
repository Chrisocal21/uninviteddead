/** The pump shotgun: how its pieces hang together and move. The shapes come from `tools/assets/guns.py`. */
import * as THREE from 'three/webgpu';
import { piece } from './guns';
import { pumped } from './rules';
import { mount, moving } from './weaponGeometry';

const smooth = (t: number) => { t = THREE.MathUtils.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** How far the fore-end and the bolt slide back (m), how far the lifter swings up out of the way, and a trigger moves (radians). */
const TRAVEL = 0.078, LIFT = 0.3, PULL = 0.26;
/** Where the foot of a shell is on its way in (m), and how far its nose points up: at your belt, under the gun, at the opening, and in the tube. */
const WAY = { belt: [-0.13, -0.27, 0.13, -0.5], under: [-0.004, -0.03, 0.016, 0.34], open: [0, 0.0065, -0.006, 0.08], home: [0, 0.0195, -0.09, 0] } as const;

/** `shell`: the model a shell in your hand is cut from. */
export function createPump(model: THREE.Object3D, shell: THREE.Object3D) {
  const root = new THREE.Group(); root.name = 'Pump shotgun'; root.visible = false;
  const forend = piece(model, 'forend'), bolt = piece(model, 'bolt'), lifter = piece(model, 'lifter'), trigger = piece(model, 'trigger'), round = shell.clone(); round.visible = false;
  root.add(piece(model, 'receiver'), piece(model, 'barrel'), piece(model, 'band'), piece(model, 'bead'), piece(model, 'stock'), forend, bolt, lifter, trigger, round);
  const muzzle = new THREE.Object3D(); muzzle.name = 'Pump muzzle'; muzzle.position.set(0, 0.046, -0.549); root.add(muzzle);
  const ejection = new THREE.Object3D(); ejection.name = 'Pump ejection port'; ejection.position.set(0.03, 0.048, -0.04); root.add(ejection);
  mount(root, 'sight', [0, 0.0646, -0.012]); mount(root, 'side', [-0.0186, 0.031, -0.03]); mount(root, 'muzzle', [0, 0.046, -0.548]); mount(root, 'cuff', [0, -0.0165, 0.285]).rotation.x = -0.245; mount(root, 'butt', [0, -0.0512, 0.398]);
  const at = forend.position; mount(forend, 'under', [0, -0.002 - at.y, -0.286 - at.z]);
  // What the hands hold on to (holds.ts): the stock, the wood that slides, and the foot of the shell on its way in.
  const sockets = { gun: moving(root, root), forend: moving(root, forend), shell: new THREE.Object3D() }; root.add(sockets.shell);
  const back = { forend: forend.position.z, bolt: bolt.position.z }, turn = (o: THREE.Object3D, a: readonly number[], b: readonly number[], k: number) => { o.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); o.rotation.x = a[3] + (b[3] - a[3]) * k; };
  return {
    root, muzzle, ejection, sockets,
    /** `rack`: 0 to 1 through working the pump, or null. `loading`: 0 to 1 through this shell, or null. */
    update(rack: number | null, loading: number | null, pull: number) {
      const out = rack === null ? 0 : pumped(rack), k = loading ?? 0, stage = (a: number, b: number) => smooth((k - a) / (b - a));
      forend.position.z = back.forend + TRAVEL * out; bolt.position.z = back.bolt + TRAVEL * out; trigger.rotation.x = -PULL * pull;
      // the hand goes down for a shell, brings it up under the gun, and the thumb pushes it on into the tube
      if (k < 0.3) turn(round, WAY.open, WAY.belt, stage(0, 0.28)); else if (k < 0.7) turn(round, WAY.belt, WAY.under, stage(0.3, 0.66)); else if (k < 0.8) turn(round, WAY.under, WAY.open, stage(0.68, 0.8)); else turn(round, WAY.open, WAY.home, stage(0.79, 0.95));
      round.visible = loading !== null && k > 0.3 && k < 0.96; lifter.rotation.x = LIFT * Math.max(out, loading === null ? 0 : stage(0.7, 0.8) * (1 - stage(0.95, 1)));
      sockets.shell.position.copy(round.position); sockets.shell.position.z = Math.max(round.position.z, WAY.open[2] - 0.014); sockets.shell.position.y = Math.min(round.position.y, WAY.open[1]); sockets.shell.rotation.x = round.rotation.x; // it stops at the opening: only the thumb goes further
    },
  };
}
