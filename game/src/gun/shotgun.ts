/** The shotgun, a short double with two hammers: how its pieces hang together and move. The shapes come from `tools/assets/guns.py`. */
import * as THREE from 'three/webgpu';
import { piece } from './guns';
import { mount, moving } from './weaponGeometry';

const smooth = (t: number) => { t = THREE.MathUtils.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** How far it breaks open, how far a cocked hammer leans back, the lever turns aside and a trigger moves (radians). */
const OPEN = 0.70, COCKED = 0.74, LEVER = 0.46, PULL = 0.26;
/** When, in a reload, the empties fly out. */
export const EMPTIES = 0.2;

export function createShotgun(model: THREE.Object3D) {
  const root = new THREE.Group(); root.name = 'Double barrel shotgun'; root.visible = false;
  const barrels = piece(model, 'barrels'), lever = piece(model, 'lever'), triggers = [piece(model, 'trigger1'), piece(model, 'trigger2')], hammers = [piece(model, 'hammer1'), piece(model, 'hammer2')], shell = piece(model, 'shell');
  root.add(piece(model, 'action'), piece(model, 'stock'), lever, ...triggers, ...hammers, barrels);
  // The barrels hang from the hinge: everything on them is placed from there. The right one is fired first.
  const HINGE = barrels.position.clone(), on = (x: number, y: number, z: number): [number, number, number] => [x - HINGE.x, y - HINGE.y, z - HINGE.z];
  const shells = [0.014, -0.014].map((x) => { const s = shell.clone(); s.position.set(...on(x, 0.046, 0)); barrels.add(s); return s; }), seat = shells[0].position.clone();
  const muzzle = new THREE.Object3D(); muzzle.name = 'Shotgun muzzle'; muzzle.position.set(...on(0.0113, 0.046, -0.512)); barrels.add(muzzle);
  mount(root, 'sight', [0, 0.063, 0.008]); mount(root, 'stock', [0, 0.028, 0.061]); mount(root, 'butt', [0, -0.058, 0.4105]);
  mount(barrels, 'barrel', on(0, 0.046, 0)); mount(barrels, 'muzzle', on(0, 0.046, -0.508)); mount(barrels, 'under', on(0, 0.0165, -0.16));
  // What the hands hold on to (holds.ts): the stock, and the barrels, so the left hand rides the hinge.
  const sockets = { gun: moving(root, root), barrels: moving(root, barrels), /** The foot of each shell while a hand brings it. */ shells: shells.map(() => { const o = new THREE.Object3D(); barrels.add(o); return o; }) };
  return {
    root, muzzle, sockets, shells, barrels,
    /** `fallen`: how far the hammer of the barrel fired last has dropped, 0 to 1. */
    update(ammo: number, progress: number, reloading: boolean, pull: number, fallen: number) {
      const stage = (a: number, b: number) => smooth((progress - a) / (b - a)), opening = reloading ? stage(0.04, 0.21) * (1 - stage(0.82, 0.94)) : 0, cocking = reloading ? stage(0.06, 0.2) : 0;
      barrels.rotation.x = -OPEN * opening; lever.rotation.y = LEVER * (reloading ? Math.max(stage(0, 0.06) * (1 - stage(0.1, 0.22)), opening * 0.35) : 0);
      const second = ammo === 0; triggers[0].rotation.x = second ? 0 : -PULL * pull; triggers[1].rotation.x = second ? -PULL * pull : 0;
      hammers.forEach((h, i) => { const spent = i < 2 - ammo, last = i === 1 - ammo; h.rotation.x = COCKED * (spent ? Math.max(cocking, last ? 1 - fallen : 0) : 1); });
      // the empties slide out and fly; the fresh ones come up from below behind the breech, and go in one after the other
      shells.forEach((s, i) => {
        const missing = reloading && i < 2 - ammo, out = missing && progress < 0.27, up = i ? stage(0.5, 0.57) : stage(0.29, 0.41), into = i ? stage(0.57, 0.66) : stage(0.42, 0.5);
        s.visible = !missing || progress < EMPTIES || progress >= (i ? 0.52 : 0.29);
        s.position.set(seat.x * (i ? -1 : 1), seat.y, seat.z); s.rotation.x = 0;
        if (out) s.position.z += 0.03 * stage(0.14, EMPTIES); else if (missing) { s.position.x -= 0.1 * (1 - up) * (i ? 0.3 : 1); s.position.y -= 0.13 * (1 - up) * (i ? 0.25 : 1); s.position.z += 0.078 * (1 - into) + 0.07 * (1 - up) * (i ? 0.3 : 1); s.rotation.x = 0.35 * (1 - up); }
        sockets.shells[i].position.set(s.position.x, s.position.y, Math.max(s.position.z, seat.z + 0.012)); sockets.shells[i].rotation.x = s.rotation.x; // the fingers slide off it for the last bit
      });
      muzzle.position.x = (second ? -1 : 1) * 0.0113; // the shot just fired came out of this one
    },
  };
}
