/** Puts the El Cajon in the world: how it sits on the ground, its doors, hood and tailgate swinging, and what is in its bed. */
import { Group, Mesh, type Object3D, type PerspectiveCamera } from 'three/webgpu';
import type { BedView } from './bedView';
import { PANELS, SIZE, type Opened, type Panel, type Pose, type Sits } from './car';
import { createCarModel } from './carModel';
import { Dials, pointsAt } from './dials';
import type { Driven } from './aboard';
import { SLOTS, type Fitted, type Rig } from './parts';
import { partMesh } from './partsView';
import { RATIO } from './wheel';

/** Seconds each takes to open, and how far off the car is still drawn (m). */
const SWING: Record<Panel, number> = { hood: 0.7, left: 0.5, right: 0.5, tailgate: 0.45 }, FAR = 260, /** Nobody sees its shadow from further than this. */ SHADED = 85, /** The needles on the dash are drawn from this close. */ CLOSE = 5;
/** How far round the steering wheel is, for how far the front wheels are turned. */
const roundOf = (steer: number) => steer * RATIO;
const ease = (k: number) => k * k * (3 - 2 * k);
export type CarView = { object: Group; /** The middle of the steering wheel, for the driver's hands. */ steering: Object3D; triangles: number; place(p: Pose, at: Sits): void; /** The parts on it and what they carry. `as`: other parts, while you try them on. */ rig(r: Rig, as?: Fitted): void; /** As it drives: the body on its springs, the wheels, the steering wheel and the dials. `on`: the engine runs. */ drive(d: Driven, on: boolean): void; glow(head: number, tail: number): void; /** True while anything is still moving. */ update(dt: number, open: Opened, camera: PerspectiveCamera): boolean };
/** Where things lie on the roof rack, and the animal on the hood (m). */
const ROOF = { y: 1.83, across: 0.4, along: 0.44, z: 0.1 }, HOOD = { /** Along the passenger's side, so the driver can see past it. */ x: -0.3, y: 1.225, z: 1.8, /** So it rests on its side and not on its antlers. */ sink: { deer: 0.1, boar: 0.04, rabbit: 0, bear: 0 } };
export function createCarView(bed: BedView, make: { bundle(i: number): Object3D; carcass(g: NonNullable<Rig['hood']>): Object3D }): CarView {
  const car = createCarModel(), object = new Group(), now: Record<Panel, number> = { hood: 0, left: 0, right: 0, tailgate: 0 };
  object.name = 'the El Cajon'; object.rotation.order = 'YXZ'; object.add(car.object); car.object.add(bed.object);
  const fixed = new Group(), onLid = new Group(); let rigged = '', shaded = true, since = 0; const dials = new Dials();
  onLid.position.copy(car.lid.position).negate(); car.lid.add(onLid); car.object.add(fixed); // what is on the hood goes up with it
  const set: Record<Panel, (k: number) => void> = { hood: car.hood, left: (k) => car.door(1, k), right: (k) => car.door(-1, k), tailgate: car.tailgate };
  const place = (p: Pose, at: Sits) => { object.position.set(p.x, at.y, p.z); object.rotation.set(-Math.atan(at.ahead), p.yaw, Math.atan(at.across)); };
  return {
    object, steering: car.steering, triangles: car.triangles, place, glow: car.glow,
    rig(r, as = r.parts) {
      const now = JSON.stringify([as, r.roof.length, r.hood]); if (now === rigged) return;
      rigged = now; fixed.clear(); onLid.clear();
      for (const s of SLOTS) if (as[s]) (s === 'hood' ? onLid : fixed).add(partMesh(as[s], car.metal));
      if (as.roof) r.roof.forEach((_, i) => { const o = make.bundle(i); o.position.set(((i % 3) - 1) * ROOF.across, ROOF.y, ROOF.z + (i < 3 ? 0.5 : -0.5) * ROOF.along); fixed.add(o); });
      if (as.hood && r.hood) { const o = make.carcass(r.hood); o.position.set(HOOD.x, HOOD.y - HOOD.sink[r.hood.kind], HOOD.z); onLid.add(o); }
    },
    drive(d, on) {
      place(d.at, d.sits);
      for (const [i, w] of car.wheels.entries()) { w.position.y = SIZE.wheel + d.springs[i]; if (i < 2) w.rotation.y = d.steer; w.children[0].rotation.x = d.rolled[i] / SIZE.wheel; }
      car.steering.rotation.z = -roundOf(d.steer); dials.tell(d.speed, d.rpm, on);
    },
    update(dt, open, { position: c }) {
      const far = Math.hypot(c.x - object.position.x, c.z - object.position.z); object.visible = far < FAR; dials.update(dt).forEach((k, i) => { car.needles[i].visible = far < CLOSE; car.needles[i].rotation.z = pointsAt(k); });
      if ((since += dt) > 0.4 || far < SHADED !== shaded) { since = 0; shaded = far < SHADED; object.traverse((o) => { if (!(o instanceof Mesh)) return; o.userData.casts ??= o.castShadow; o.castShadow = shaded && o.userData.casts; }); } // now and then: things are put in and taken off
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
