/** The slow pictures behind the menus. Pure rules: where the camera is, and whether it has room. Drawn in `main.ts`. */
type P3 = { x: number; y: number; z: number };
/** The camera slides from `a` to `b` while what it looks at slides from `c` to `d`. */
export type Shot = { a: P3; b: P3; c: P3; d: P3; seconds: number };
/** A spot on the ground, and how high over it. */
type Spot = [x: number, z: number, h: number];
export type Plan = { a: Spot; b: Spot; c: Spot; d: Spot; seconds: number };

/** Behind the home menu, one after another: high over the river, the ridges and the forest. No close looks at places still being built. */
export const HOME: Plan[] = [
  { a: [604, -506, 68], b: [590, -492, 76], c: [-200, 90, 0], d: [-200, 130, 4], seconds: 26 },
  { a: [566, 680, 38], b: [548, 658, 45], c: [-100, 300, 0], d: [-100, 280, 2], seconds: 26 },
  { a: [-198, -594, 54], b: [-180, -584, 62], c: [300, -120, 0], d: [310, -80, 2], seconds: 26 },
];
/** The same for Rockport: over the river and the bridge, along the river from the west, and down on the town. */
export const ROCKPORT: Plan[] = [
  { a: [430, -120, 46], b: [418, -104, 54], c: [-60, 170, 0], d: [-40, 140, 2], seconds: 26 },
  { a: [-560, 380, 46], b: [-540, 372, 54], c: [200, 60, 0], d: [200, 20, 2], seconds: 26 },
];
/** How high over the land the pause camera is: clear of the tallest trees (m). */
const HIGH = 66;
/** How long a cut stays under black, going out and coming in (s). */
export const FADE = 1.6;
export const stand = (p: Plan, groundAt: (x: number, z: number) => number): Shot => { const at = ([x, z, h]: Spot): P3 => ({ x, y: groundAt(x, z) + h, z }); return { a: at(p.a), b: at(p.b), c: at(p.c), d: at(p.d), seconds: p.seconds }; };

const mix = (a: P3, b: P3, k: number): P3 => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
/** Which shot it is after `t` seconds, how far in, and how black the screen is (0 to 1). With one shot it goes there and back for ever, and never cuts. */
export function reel(shots: Shot[], t: number, still = false): { eye: P3; look: P3; dark: number; shot: number } {
  let i = 0, at = t, dark = 0, k: number;
  if (shots.length === 1) k = 0.5 - 0.5 * Math.cos((Math.PI * t) / shots[0].seconds);
  else {
    at %= shots.reduce((n, s) => n + s.seconds, 0);
    while (at >= shots[i].seconds) at -= shots[i++].seconds;
    k = at / shots[i].seconds;
    dark = Math.max(0, 1 - Math.min(at, shots[i].seconds - at) / FADE);
    if (t < shots[0].seconds / 2) dark = 0; // the first one is there already
  }
  if (still) k = 0.5;
  const s = shots[i];
  return { eye: mix(s.a, s.b, k), look: mix(s.c, s.d, k), dark, shot: i };
}
/** The way to turn a camera at `eye` to face `look`: yaw then pitch, as the player has them. */
export const aim = (eye: P3, look: P3) => { const x = look.x - eye.x, y = look.y - eye.y, z = look.z - eye.z; return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) }; };

/** Over where you are, while the game is paused: high above the trees, drifting, looking out over the wildest side. `built`: where the houses are. `edge`: how far from the middle the camera may go. */
export function above(you: { x: number; z: number; yaw: number }, groundAt: (x: number, z: number) => number, built: { x: number; z: number }[], edge: number): Shot {
  const inside = (v: number) => Math.max(-edge, Math.min(edge, v)), x = inside(you.x), z = inside(you.z), toward = (yaw: number) => ({ fx: -Math.sin(yaw), fz: -Math.cos(yaw) });
  const cost = (turn: number) => {
    const { fx, fz } = toward(you.yaw + turn); let n = Math.abs(turn) * 0.3;
    for (const h of built) { const dx = h.x - x, dz = h.z - z, far = Math.hypot(dx, dz) || 1; if (far < 500 && (dx * fx + dz * fz) / far > 0.72) n += 1 - far / 500; }
    if (Math.max(Math.abs(x + fx * 400), Math.abs(z + fz * 400)) > edge * 1.2) n += 25; // the end of the land would show
    return n;
  };
  const turns = Array.from({ length: 12 }, (_, i) => ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 6), { fx, fz } = toward(you.yaw + turns.reduce((a, b) => (cost(b) < cost(a) ? b : a)));
  const y = Math.max(...[0, 60, 120, 200].map((d) => groundAt(inside(x + fx * d), inside(z + fz * d)))) + HIGH, at = (ahead: number, aside: number, up: number): P3 => ({ x: x + fx * ahead - fz * aside, y: y + up, z: z + fz * ahead + fx * aside });
  return { a: at(-10, -9, 0), b: at(8, 9, 5), c: at(400, -20, -75), d: at(400, 30, -70), seconds: 48 };
}
