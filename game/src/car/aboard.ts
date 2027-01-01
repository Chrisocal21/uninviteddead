/** A truck with two players: who sits where, and how it moves as its driver tells it. Pure rules, no drawing. What belongs to it is in `carRows.ts`. */
import { BEHIND } from '../player/wire';
import { FURTHEST } from '../world/places';
import { SIZE, onCar, type Pose, type Sits } from './car';
import { STOPPED, TRUCK, UNDER, revs, type Drive, type Under } from './drive';
import { newWheel } from './spin';

export type Seat = 'wheel' | 'beside' | 'bed';
/** `pitch` and `lean`: up toward the nose and up toward the left (radians). `slide`: to the left (m/s). `turn`: radians a second. */
export type Going = { x: number; y: number; z: number; yaw: number; pitch: number; lean: number; speed: number; slide: number; turn: number; steer: number; engine: boolean; lit: boolean; stopping: boolean };
/** `car`: which of the trucks. `at`: where they stand in the bed, to the left, up and ahead of its middle (m). */
export type Aboard = { car: number; seat: 'wheel'; go: Going } | { car: number; seat: 'beside' } | { car: number; seat: 'bed'; at: [number, number, number] };

/** No town has more trucks than this. */
export const FLEET = 20;
const cut = (v: number, k: number) => Math.round(v * k) / k, SEATS: readonly Seat[] = ['wheel', 'beside', 'bed'];
const ROW: readonly [key: keyof Going, most: number, fine: number][] = [['x', FURTHEST, 1000], ['y', 3000, 1000], ['z', FURTHEST, 1000], ['yaw', 1e4, 1e4], ['pitch', 1.2, 1e4], ['lean', 1.2, 1e4], ['speed', 60, 100], ['slide', 60, 100], ['turn', 20, 1000], ['steer', 1.5, 100]];
export const aboardRow = (a: Aboard): number[] => [a.car, SEATS.indexOf(a.seat), ...(a.seat === 'wheel' ? [...ROW.map(([k, , f]) => cut(a.go[k] as number, f)), Number(a.go.engine) | (Number(a.go.lit) << 1) | (Number(a.go.stopping) << 2)] : a.seat === 'bed' ? a.at.map((v) => cut(v, 100)) : [])];
/** What came in, or null if it makes no sense. */
export function aboardOf(v: unknown): Aboard | null {
  if (!Array.isArray(v) || v.length < 2 || !v.every((n) => typeof n === 'number' && Number.isFinite(n))) return null; const [car, seat, ...rest] = v as number[], where = SEATS[seat]; if (!Number.isInteger(car) || car < 0 || car >= FLEET || !where) return null;
  if (where === 'beside') return { car, seat: where };
  if (where === 'bed') return rest.length === 3 && rest.every((n) => Math.abs(n) <= 4) ? { car, seat: where, at: [rest[0], rest[1], rest[2]] } : null;
  if (rest.length !== ROW.length + 1 || ROW.some(([, most], i) => Math.abs(rest[i]) > most)) return null; const bits = rest[ROW.length];
  return { car, seat: where, go: { ...(Object.fromEntries(ROW.map(([k], i) => [k, rest[i]])) as Omit<Going, 'engine' | 'lit' | 'stopping'>), engine: !!(bits & 1), lit: !!(bits & 2), stopping: !!(bits & 4) } };
}
type InSeat = { car: number; seat: Seat };
/** Both of you got into the same seat in the same moment: whoever was here first keeps it. What the other one does now, or null: nothing is wrong. */
export function yields(mine: InSeat | null, theirs: InSeat | null, first: boolean): 'beside' | 'out' | null {
  if (first || !mine || !theirs || mine.car !== theirs.car || mine.seat !== theirs.seat || mine.seat === 'bed') return null; return mine.seat === 'wheel' ? 'beside' : 'out';
}

/** With no word it rolls on as it was for this long, and stands still after this (s). */
const ON = 0.25, STANDS = 0.8;
/** It loses more than its brakes could take (m/s each second), and at least so much (m/s): it ran into something. */
const BRAKES = 12, KNOCK = 1.5;
/** Its way as its driver told it, played back smoothly a moment later. Between two words it follows its speed and its turning, so a bend is round. */
export class Track {
  private got: { t: number; g: Going }[] = []; private knocks: { t: number; v: number }[] = [];
  push(g: Going, t: number) {
    const last = this.got.at(-1); if (last && t <= last.t) return; const lost = last ? Math.abs(last.g.speed) - Math.abs(g.speed) - BRAKES * (t - last.t) : 0; if (last && lost > KNOCK) this.knocks.push({ t, v: Math.abs(last.g.speed) - Math.abs(g.speed) });
    this.got.push({ t, g }); if (this.got.length > 30) this.got.shift();
  }
  /** How hard it hit something since you last asked (m/s), or 0. */
  knock(now: number): number { const t = now - BEHIND, due = this.knocks.filter((k) => k.t <= t); this.knocks = this.knocks.filter((k) => k.t > t); return Math.max(0, ...due.map((k) => k.v)); }
  at(now: number): Going | null {
    const t = now - BEHIND, i = this.got.findIndex((g) => g.t > t), way = (g: Going) => ({ x: g.speed * Math.sin(g.yaw) + g.slide * Math.cos(g.yaw), z: g.speed * Math.cos(g.yaw) - g.slide * Math.sin(g.yaw) }); if (!this.got.length) return null; if (i === 0) return this.got[0].g;
    if (i < 0) { const { t: t0, g } = this.got.at(-1)!, late = t - t0, k = Math.min(ON, late), v = way(g); return { ...g, x: g.x + v.x * k, z: g.z + v.z * k, yaw: g.yaw + g.turn * k, ...(late > STANDS ? { speed: 0, slide: 0, turn: 0 } : {}) }; }
    const { t: t0, g: a } = this.got[i - 1], { t: t1, g: b } = this.got[i], T = t1 - t0, k = (t - t0) / T, mix = (p: number, q: number) => p + (q - p) * k; if (Math.hypot(b.x - a.x, b.z - a.z) > 3 + 45 * T) return a; // set down somewhere else: no gliding there
    const kk = k * k, kkk = kk * k, h1 = 3 * kk - 2 * kkk, h2 = kkk - 2 * kk + k, h3 = kkk - kk, round = (p: number, q: number, u: number, w: number) => p + (q - p) * h1 + (u * h2 + w * h3) * T, va = way(a), vb = way(b), off = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)), long = T > 0.3;
    return { ...a, x: long ? mix(a.x, b.x) : round(a.x, b.x, va.x, vb.x), z: long ? mix(a.z, b.z) : round(a.z, b.z, va.z, vb.z), y: mix(a.y, b.y), yaw: long ? a.yaw + off * k : round(a.yaw, a.yaw + off, a.turn, b.turn), pitch: mix(a.pitch, b.pitch), lean: mix(a.lean, b.lean), speed: mix(a.speed, b.speed), slide: mix(a.slide, b.slide), turn: mix(a.turn, b.turn), steer: mix(a.steer, b.steer) };
  }
}

/** All that is drawn, heard and felt of a truck that moves, whoever drives it. */
export type Driven = Pick<Drive, 'at' | 'speed' | 'slide' | 'turn' | 'steer' | 'rpm' | 'rolled' | 'wheels' | 'unders' | 'springs' | 'slip' | 'y' | 'pitch' | 'lean' | 'under' | 'sits' | 'still'>;
/** Front left, front right, back left, back right. */
const HUBS = [[SIZE.wheelX, SIZE.frontAxle], [-SIZE.wheelX, SIZE.frontAxle], [SIZE.wheelX, SIZE.rearAxle], [-SIZE.wheelX, SIZE.rearAxle]] as const;
/** A truck that somebody else drives, or nobody: it goes where it is told to. */
export class Followed implements Driven {
  speed = 0; slide = 0; turn = 0; steer = 0; rpm = 0; slip = 0; readonly rolled = [0, 0, 0, 0]; readonly wheels = [newWheel(), newWheel(), newWheel(), newWheel()]; readonly unders: Under[] = [UNDER.road, UNDER.road, UNDER.road, UNDER.road]; readonly springs = [0, 0, 0, 0]; under: Under = UNDER.road;
  y: number; pitch: number; lean: number;
  /** `at` is kept up to date. `surface`: what is under a wheel. */
  constructor(readonly at: Pose, s: Sits, private ground: (x: number, z: number, y: number) => number, private surface: (x: number, z: number, y: number) => Under) { this.y = s.y; this.pitch = Math.atan(s.ahead); this.lean = Math.atan(s.across); }
  get sits(): Sits { return { y: this.y, ahead: Math.tan(this.pitch), across: Math.tan(this.lean) }; }
  get still() { return Math.abs(this.speed) < STOPPED && Math.abs(this.slide) < STOPPED; }
  /** Null: nobody drives it, and it stands. */
  follow(g: Going | null, dt: number) {
    if (!g) { this.speed = this.slide = this.turn = this.slip = this.rpm = 0; for (const w of this.wheels) w.u = w.over = 0; return; }
    const { at } = this; at.x = g.x; at.z = g.z; at.yaw = g.yaw; this.y = g.y; this.pitch = g.pitch; this.lean = g.lean; this.speed = g.speed; this.slide = g.slide; this.turn = g.turn; this.steer = g.steer;
    this.slip = Math.min(1, Math.max(0, (Math.abs(Math.atan2(g.slide, Math.max(2, Math.abs(g.speed)))) - 0.12) * 3)) * Math.min(1, Math.abs(g.speed) / 5); this.rpm = g.engine ? Math.max(650, revs(g.speed, Math.abs(g.speed) < 9 ? 1 : Math.abs(g.speed) < 16 ? 2 : 3)) : 0; let loose = 0, grip = 0, drag = 0;
    HUBS.forEach(([l, f], i) => {
      const q = onCar(at, l, f), body = g.y + f * Math.sin(g.pitch) + l * Math.sin(g.lean), u = this.surface(q.x, q.z, g.y); this.springs[i] = Math.min(TRUCK.give, Math.max(-TRUCK.droop, this.ground(q.x, q.z, g.y + 0.7) - body)); this.unders[i] = u; loose += u.loose / 4; grip += u.grip / 4; drag += u.drag / 4;
      const w = this.wheels[i]; w.u = w.over = g.speed; w.down = true; this.rolled[i] += g.speed * dt;
    });
    this.under = { loose, grip, drag };
  }
}

/** Where somebody on foot goes who stands in the way of a truck somebody else drives: ahead of its bumper and out at the nearer side, never under it. `r`: how wide they are. Null: they are clear of it. */
export function aside(car: Pose, p: { x: number; z: number }, r: number, speed: number, dt: number): { x: number; z: number } | null {
  const s = Math.sin(car.yaw), c = Math.cos(car.yaw), dx = p.x - car.x, dz = p.z - car.z, half = SIZE.half + r, nose = SIZE.front + r, tail = SIZE.back - r; let left = dx * c - dz * s, ahead = dx * s + dz * c;
  if (Math.abs(left) >= half - 1e-6 || ahead >= nose - 1e-6 || ahead <= tail + 1e-6) return null;
  const end = Math.max(0.6, Math.abs(speed) * dt * 1.5); if (nose - ahead < end) ahead = nose; else if (ahead - tail < end) ahead = tail;
  left = (left < 0 ? -1 : 1) * Math.min(half, Math.abs(left) + (2.5 + 0.35 * Math.abs(speed)) * dt);
  return { x: car.x + left * c + ahead * s, z: car.z - left * s + ahead * c };
}
