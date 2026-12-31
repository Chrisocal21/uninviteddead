/** Chris's El Cajon, with nothing about how it looks: where it stands, what of it is solid, and which part of it you are looking at. From Open Most Days (`game/src/farm/car.ts`). How it drives is in `drive.ts`. */
import type { Pt } from '../land/valley/types';
import type { Climb } from '../world/climbs';

type Point = { x: number; y: number; z: number };
/** Where it stands, by its middle. At yaw 0 its nose points along +z, and its left side is +x. */
export type Pose = { x: number; z: number; yaw: number };
/** Measured off the model, in metres from its middle: the ends, half its width, the axles and how far out the wheels are. */
export const SIZE = { front: 2.76, back: -2.78, half: 0.98, tall: 1.75, frontAxle: 1.8, rearAxle: -1.3, wheelX: 0.82, wheel: 0.38 };
/** The bed: its floor and sides over the ground, where it ends behind the cab, and how far out the tailgate lies when it is down. */
export const BED = { floor: 0.61, rim: 1.09, cab: -0.66, gate: -2.6, down: -3.26, gateTop: 0.42 };
/** Where the one truck of a new game stands: up on the lift in the auto shop on Main Street (`world/lift.ts`), its nose to the street. */
export const ON_LIFT: Pose = { x: 69.394, z: 161.436, yaw: -3.13295 };
/** Where they were before that (until Dec 30, 2026), each pulled over at the side of a road: on the way south out of town, west of the river, and by the farms in the far west. A save without any trucks in it still gets these. */
export const PARKED: Pose[] = [{ x: 75.7, z: 269.6, yaw: -0.36 }, { x: -208.1, z: 48.9, yaw: 0.71 }, { x: -531.1, z: 122.5, yaw: 1.64 }];

/** How high up the roof rack starts and ends, for looking at it (m). */
const RACK = { low: 1.66, high: 2.05 };
export type Panel = 'hood' | 'left' | 'right' | 'tailgate';
export const PANELS: Panel[] = ['hood', 'left', 'right', 'tailgate'];
export type Opened = Record<Panel, boolean>;
export const shut = (): Opened => ({ hood: false, left: false, right: false, tailgate: false });

/** One of the car's own places, in the world. */
export const onCar = (p: Pose, left: number, ahead: number): Pt => ({ x: p.x + left * Math.cos(p.yaw) + ahead * Math.sin(p.yaw), z: p.z - left * Math.sin(p.yaw) + ahead * Math.cos(p.yaw) });

/** How it sits on the ground: up toward the nose, up toward the left, and the height under its middle. */
export type Sits = { ahead: number; across: number; y: number };
export function sits(p: Pose, heightAt: (x: number, z: number) => number): Sits {
  const h = (left: number, ahead: number) => { const q = onCar(p, left, ahead); return heightAt(q.x, q.z); }, w = SIZE.wheelX;
  const fl = h(w, SIZE.frontAxle), fr = h(-w, SIZE.frontAxle), rl = h(w, SIZE.rearAxle), rr = h(-w, SIZE.rearAxle), front = (fl + fr) / 2, rear = (rl + rr) / 2, up = (front - rear) / (SIZE.frontAxle - SIZE.rearAxle);
  return { ahead: up, across: (fl + rl - fr - rr) / (4 * w), y: rear - up * SIZE.rearAxle };
}

/** What you bump into, climb on and shoot at. The bed is really empty: you can stand in it. */
export function carSolids(p: Pose, at: Sits, open: Opened, /** It is up on a lift: only the body counts, so somebody can walk under it. */ up = false): (Climb & { wood: boolean })[] {
  const part = (x0: number, x1: number, z0: number, z1: number, top: number, low = -0.2) => {
    const y = at.y + ((z0 + z1) / 2) * at.ahead + ((x0 + x1) / 2) * at.across;
    return { points: [onCar(p, x0, z0), onCar(p, x1, z0), onCar(p, x1, z1), onCar(p, x0, z1)], y0: y + (up ? Math.max(low, 0.385) : low), y1: y + top, wood: false };
  }, { half: w, front, back } = SIZE;
  return [
    part(-w, w, 0.98, front, 1.14), part(-w * 0.93, w * 0.93, BED.cab, 0.98, 1.72), part(-w, w, back, BED.cab, BED.floor), part(-w, -0.77, back, BED.cab, BED.rim), part(0.77, w, back, BED.cab, BED.rim),
    open.tailgate ? part(-0.72, 0.72, BED.down, back, BED.gateTop, 0.3) : part(-w, w, back, BED.gate, 1.02),
  ];
}

/** A look from somebody's eye, turned into the car's own metres, up from the ground under it. */
export function fromCar(p: Pose, at: Sits, eye: Point, ahead: Point): { eye: Point; ahead: Point } {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), turn = (x: number, z: number) => ({ x: x * c - z * s, z: x * s + z * c }), e = turn(eye.x - p.x, eye.z - p.z), a = turn(ahead.x, ahead.z);
  return { eye: { ...e, y: eye.y - at.y - e.z * at.ahead - e.x * at.across }, ahead: { ...a, y: ahead.y - a.z * at.ahead - a.x * at.across } };
}
/** Does the look from `eye` along `ahead` pass through a box, within reach? The distance to it, or null. */
export function boxAhead(eye: Point, ahead: Point, reach: number, lo: Point, hi: Point): number | null {
  let near = 0, far = reach;
  for (const k of ['x', 'y', 'z'] as const) {
    if (Math.abs(ahead[k]) < 1e-9) { if (eye[k] < lo[k] || eye[k] > hi[k]) return null; continue; }
    const a = (lo[k] - eye[k]) / ahead[k], b = (hi[k] - eye[k]) / ahead[k];
    near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
  }
  return near <= far ? near : null;
}
/** Which part of it you are looking at, in the car's own metres. `side`: the bed's side, or its shut end, which opens nothing. `roof`: only if there is a `rack` on it. */
export function panelAt(eye: Point, ahead: Point, reach: number, open: Opened, rack = false): { what: Panel | 'side' | 'roof'; far: number } | null {
  const w = SIZE.half, of = (what: Panel | 'side' | 'roof', x: number, z0: number, z1: number, y0: number, y1: number) => { const far = boxAhead(eye, ahead, reach, { x: -x, y: y0, z: z0 }, { x, y: y1, z: z1 }); return far === null ? [] : [{ what, far }]; };
  const all = [
    ...of('hood', w, 0.98, SIZE.front, 0.1, open.hood ? 1.9 : 1.2), ...of(eye.x + ahead.x >= 0 ? 'left' : 'right', open.left || open.right ? w + 0.25 : w, BED.cab, 0.98, 0.1, rack ? RACK.low : SIZE.tall), ...(rack ? of('roof', 0.8, -0.45, 0.62, RACK.low, RACK.high) : []),
    ...of('side', w, open.tailgate ? BED.gate : -2.45, BED.cab, 0.1, open.tailgate ? BED.floor : BED.rim), ...(open.tailgate ? of('tailgate', 0.74, BED.down, BED.gate, 0.32, 0.46) : of('tailgate', w, SIZE.back, -2.45, 0.1, BED.rim)),
  ].sort((a, b) => a.far - b.far);
  return all[0] ?? null;
}
