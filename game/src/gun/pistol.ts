/** The pistol: how its pieces hang together and move. The shapes come from `tools/assets/guns.py`. */
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { piece } from './guns';
import { mount, moving } from './weaponGeometry';

/** How far the slide runs back (m), how far the trigger and the cocked hammer turn (radians). */
const TRAVEL = 0.036, PULL = 0.30, COCKED = 0.86;

export function createPistol(model: THREE.Object3D, glow: THREE.Material) {
  const root = new THREE.Group(); root.name = 'P9 pistol';
  const slide = piece(model, 'slide'), barrel = piece(model, 'barrel'), trigger = piece(model, 'trigger'), hammer = piece(model, 'hammer');
  root.add(slide, barrel, piece(model, 'frame'), piece(model, 'controls'), trigger, hammer);
  // three dots that glow a little, to line up
  const dot = (r: number, x: number, z: number) => new THREE.CircleGeometry(r, 14).translate(x, 0.0629, z);
  const dots = new THREE.Mesh(mergeGeometries([dot(0.00105, -0.0064, 0.0565), dot(0.00105, 0.0064, 0.0565), dot(0.0012, 0, -0.11575)]), glow); dots.name = 'Sight dots'; slide.add(dots);

  // The grip leans, so its holder does too: the magazine and the hands work along the grip's own axis.
  const grip = new THREE.Group(); grip.name = 'Pistol grip'; grip.position.set(0, 0, 0.05); grip.rotation.x = -0.22; root.add(grip);
  const magazine = new THREE.Group(); magazine.name = 'Pistol magazine'; grip.add(magazine); root.updateMatrixWorld(true); magazine.attach(piece(model, 'magazine'));

  const muzzle = new THREE.Object3D(), ejection = new THREE.Object3D(); muzzle.position.set(0, 0.0445, -0.14); ejection.position.set(0.011, 0.0545, -0.012); root.add(muzzle, ejection);
  mount(slide, 'sight', [0, 0.0574, 0.033]); mount(root, 'muzzle', [0, 0.0445, -0.1366]); mount(root, 'barrel', [0, 0.0445, -0.02]); mount(root, 'under', [0, 0.0086, -0.094]); mount(grip, 'grip', [0, -0.036, 0]); mount(magazine, 'magazine', [0, -0.0845, -0.001]);

  // What the hands hold on to (holds.ts): the gun itself, and the parts that move with a hand on them.
  const sockets = { gun: moving(root, root), magazine: moving(root, magazine), /** Where the slide is when it is right back: a hand on it comes away from there. */ slide: moving(root, root) };
  const slideAt = slide.position.z, tilt = barrel.rotation.x;
  return {
    root, slide, grip, magazine, muzzle, ejection, sockets,
    /** `back`: how far the slide is back, `pull`: the trigger, `fallen`: how far the hammer has dropped, each 0 to 1. */
    pose(back: number, pull: number, fallen: number) {
      slide.position.z = slideAt + TRAVEL * back; barrel.rotation.x = tilt + 0.016 * Math.min(1, back * 2);
      trigger.rotation.x = -PULL * pull; hammer.rotation.x = COCKED * (1 - fallen * (1 - back));
    },
  };
}
export const SLIDE_TRAVEL = TRAVEL;
