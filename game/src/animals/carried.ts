/** How a dead deer or boar hangs over somebody's right shoulder, and how it lies on the rack on the hood. Each is dead weight (`limp.ts`) that came to rest once; whoever carries it only takes that pose along. Pure rules, no drawing. */
import { Heap, JOINTS, N, SHAPES, type Carcass, type Solid } from './limp';

export type Slung = { kind: Carcass; size: number; horns: boolean };
type P = readonly [number, number, number];
/** A round bar from `a` to `b`, `deep` times as thick from front to back as it is high. */
const bar = (a: P, b: P, thick: number, deep = 1): Solid => {
  const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) / deep], uu = u[0] * u[0] + u[1] * u[1] + u[2] * u[2];
  return (p, i, r) => {
    const d = (deep * thick + r) / (thick + r), x = p[i] - a[0], y = p[i + 1] - a[1], z = (p[i + 2] - a[2]) / d, k = Math.min(1, Math.max(0, (x * u[0] + y * u[1] + z * u[2]) / uu)), vx = x - u[0] * k, vy = y - u[1] * k, vz = z - u[2] * k, l = Math.hypot(vx, vy, vz), out = thick + r - l;
    if (out <= 0) return false; const g = out / (l || 1e-6); p[i] += vx * g; p[i + 1] += vy * g; p[i + 2] += vz * g * d; return true;
  };
};
/** The body it hangs on, from the middle between the shoulder joints: left, up, ahead (m). The shoulders with what lies over them, the chest down to the belt, the neck and the head. */
export const BODY: readonly { a: P; b: P; thick: number; deep: number }[] = [
  { a: [0.13, 0.01, 0], b: [-0.2, 0, 0], thick: 0.075, deep: 1 },
  { a: [0.07, -0.12, 0], b: [0.07, -0.55, 0], thick: 0.13, deep: 0.95 }, { a: [-0.07, -0.12, 0], b: [-0.07, -0.55, 0], thick: 0.13, deep: 0.95 },
  { a: [0, 0.02, 0.01], b: [0, 0.14, 0.02], thick: 0.06, deep: 1 }, { a: [0, 0.17, 0.03], b: [0, 0.25, 0.03], thick: 0.085, deep: 1.1 },
];
const body = BODY.map((c) => bar(c.a, c.b, c.thick, c.deep));
/** Where the fist is that holds the hind legs, in front of the chest. A boar has short ones. */
export const FIST: Record<Carcass, P> = { deer: [-0.16, -0.24, 0.27], boar: [-0.17, -0.17, 0.25] };
/** Its middle lies on the shoulder, belly to the neck, as much of it in front as behind: how far out and how far ahead these are, in its own thickness. */
const ON = new Map<number, readonly [out: number, ahead: number]>((['top', 'low'] as const).flatMap((s) => { const out = s === 'top' ? 2.3 : 1.5; return [[JOINTS.indexOf(`${s}1`), [out, -0.8]], [JOINTS.indexOf(`${s}2`), [out, 0.8]]] as const; }));
/** The body with an animal on it: what it lies on, where it is kept from sliding off, and the hocks in the fist, side by side, with the hooves hanging down out of it. */
const shoulders = ({ kind, size }: Slung): Solid => {
  const { hocL, hofL } = SHAPES[kind].at, long = Math.hypot(hocL[0] - hofL[0], hocL[1] - hofL[1], hocL[2] - hofL[2]) * size, [x, y, z] = FIST[kind];
  const held = new Map<number, readonly [P, pull: number]>(([['L', 0.025], ['R', -0.025]] as const).flatMap(([s, off]) => [[JOINTS.indexOf(`hoc${s}`), [[x + off, y, z], 0.5]], [JOINTS.indexOf(`hof${s}`), [[x + off * 2.5, y - long, z + 0.04], 0.12]]] as const));
  return (p, i, r) => {
    let hit = false; for (const c of body) if (c(p, i, r)) hit = true;
    const j = (i / 3) % N, on = ON.get(j), h = held.get(j);
    if (on) { p[i] -= (on[0] * r + p[i]) * 0.3; p[i + 2] += (on[1] * r - p[i + 2]) * 0.3; }
    if (h) { const [to, pull] = h; for (let k = 0; k < 3; k++) p[i + k] += (to[k] - p[i + k]) * pull; hit = true; }
    return hit;
  };
};
/** The rack on the hood and the hood round it, in the car's own metres. Behind it is the windshield. */
export const RACK = { x: 0.64, z0: 1.28, z1: 2.22, top: 1.222 }, LID = { x: 0.8, z1: 2.58, top: 1.135 }, /** The windshield begins at 1.05. This leaves room for a tail. */ GLASS = 1.2;
export const hood: Solid = (p, i, r) => {
  let hit = false; if (p[i + 2] < GLASS + r) { p[i + 2] = GLASS + r; hit = true; }
  for (const [x, z0, z1, top] of [[RACK.x, RACK.z0, RACK.z1, RACK.top], [LID.x, 0.9, LID.z1, LID.top]]) {
    const dx = Math.max(0, Math.abs(p[i]) - x + 0.03), dz = Math.max(0, z0 + 0.03 - p[i + 2], p[i + 2] - z1 + 0.03), off = Math.hypot(dx, dz), far = r + 0.03; if (off >= far) continue;
    const y = top - 0.03 + Math.sqrt(far * far - off * off); if (p[i + 1] < y) { p[i + 1] = y; hit = true; }
  }
  return hit;
};
const kept = new Map<string, Heap>(), once = (where: string, g: Slung, make: () => Heap) => { const k = `${where} ${g.kind} ${g.size.toFixed(3)} ${g.horns}`; let h = kept.get(k); if (!h) { if (kept.size > 12) kept.clear(); kept.set(k, (h = make())); } return h; };
/** Over the right shoulder: its rump and hind legs in front, its front half and its head down the back. In the terms of `BODY`. */
export const slung = (g: Slung): Heap => once('over', g, () => { const h = new Heap(shoulders(g)); h.add({ ...g, x: -0.31, y: 0.36, z: 0, yaw: Math.PI, roll: -0.95, gives: 0.85 }, 0.4); return h.settle(); });
/** On the rack on the hood: on its side along the passenger's side, so the driver sees past it. Its legs hang over the fender and its head lies at the front. */
export const racked = (g: Slung): Heap => once('hood', g, () => { const h = new Heap(hood); h.add({ ...g, x: -0.4, y: RACK.top + 0.32, z: 1.83, yaw: -0.05, roll: (-Math.PI / 2) * 0.86 }, 0.6); return h.settle(); });
/** Where the hocks came together: that is what the fist goes round. */
export const heldAt = (h: Heap): [number, number, number] => { const a = h.at(0, 'hocL'), b = h.at(0, 'hocR'); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; };
