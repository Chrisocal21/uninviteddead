/** Puts the El Cajon in the world: how it sits on the ground, its doors, hood and tailgate swinging, and what is in its bed. */
import { Group, type PerspectiveCamera } from 'three/webgpu';
import type { BedView } from './bedView';
import { PANELS, SIZE, type Opened, type Panel, type Pose, type Sits } from './car';
import { createCarModel } from './carModel';
import type { Drive } from './drive';

/** Seconds each takes to open, and how far off the car is still drawn (m). */
const SWING: Record<Panel, number> = { hood: 0.7, left: 0.5, right: 0.5, tailgate: 0.45 }, FAR = 260;
const ease = (k: number) => k * k * (3 - 2 * k);
export type CarView = { object: Group; triangles: number; place(p: Pose, at: Sits): void; /** As it drives: the body on its springs, the wheels and the steering wheel. */ drive(d: Drive): void; /** True while anything is still moving. */ update(dt: number, open: Opened, camera: PerspectiveCamera): boolean };
export function createCarView(bed: BedView): CarView {
  const car = createCarModel(), object = new Group(), now: Record<Panel, number> = { hood: 0, left: 0, right: 0, tailgate: 0 };
  object.name = 'the El Cajon'; object.rotation.order = 'YXZ'; object.add(car.object); car.object.add(bed.object);
  const set: Record<Panel, (k: number) => void> = { hood: car.hood, left: (k) => car.door(1, k), right: (k) => car.door(-1, k), tailgate: car.tailgate };
  const place = (p: Pose, at: Sits) => { object.position.set(p.x, at.y, p.z); object.rotation.set(-Math.atan(at.ahead), p.yaw, Math.atan(at.across)); };
  return {
    object, triangles: car.triangles, place,
    drive(d) {
      place(d.at, d.sits);
      for (const [i, w] of car.wheels.entries()) { w.position.y = SIZE.wheel + d.springs[i]; if (i < 2) w.rotation.y = d.steer; w.children[0].rotation.x = d.rolled / SIZE.wheel; }
      car.steering.rotation.z = -d.steer * 5;
    },
    update(dt, open, { position: c }) {
      object.visible = Math.hypot(c.x - object.position.x, c.z - object.position.z) < FAR;
      let moving = false;
      for (const p of PANELS) {
        const to = Number(open[p]);
        if (now[p] === to) continue;
        now[p] += Math.max(-dt / SWING[p], Math.min(dt / SWING[p], to - now[p])); if (Math.abs(to - now[p]) < 1e-4) now[p] = to;
        set[p](ease(now[p])); moving = true;
      }
      return moving;
    },
  };
}
