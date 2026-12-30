/** Where a companion keeps to while they come along: right by you, some way off as a lookout, or at your back. Pure rules, no drawing. */
import type { Pt } from '../land/valley/types';

export const STANCES = ['easy', 'close', 'apart', 'back'] as const;
export type Stance = (typeof STANCES)[number];
export const STANCE: Record<Stance, { say: string; about: string; told: string }> = {
  easy: { say: 'Walk with me', about: 'Beside you or a few steps off, with their eyes open', told: 'walks with you and keeps their eyes open' },
  close: { say: 'Stay close', about: 'Right by you, wherever you go', told: 'stays close to you' },
  apart: { say: 'Keep a distance', about: 'Some steps off, on the lookout for both of you', told: 'keeps a distance and looks out for both of you' },
  back: { say: 'Cover my back', about: 'Behind you, watching the way you do not', told: 'has your back' },
};
/** How far off a lookout stands, how far you get before they come after you, and how far behind you the other one is (m). */
export const OFF = { stand: 9, goes: 13, behind: 2.9 };
/** How long a lookout stays at one spot, how long you have to stand before they pick one, and to face another way before they go round you (s). */
const STAYS = 12, STOOD = 1.2, TURNED = 1.3;

type You = Pt & { yaw: number; speed: number; running: boolean };
/** `eyes`: where they look, if not at you. */
export type Placed = { to: Pt | null; run: boolean; face: Pt | null; eyes: Pt | null };
const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z), turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const at = (p: Pt, way: number, r: number): Pt => ({ x: p.x + Math.sin(way) * r, z: p.z + Math.cos(way) * r });

/** The next place to walk to on the way there: round you, never through you. */
export function round(me: Pt, to: Pt, you: Pt, room = 1.15): Pt {
  const x = to.x - me.x, z = to.z - me.z, L = Math.hypot(x, z) || 1, along = ((you.x - me.x) * x + (you.z - me.z) * z) / L, side = ((you.x - me.x) * z - (you.z - me.z) * x) / L;
  if (along < 0.2 || along > L || Math.abs(side) > room) return to;
  const s = side > 0 ? -1 : 1; return { x: you.x + (z / L) * s * 1.8, z: you.z - (x / L) * s * 1.8 };
}

export class Post {
  /** The way they take you to be facing, how long you have faced another, and how long you have stood. */
  private way: number | null = null; private turned = 0; private stood = 0;
  private spot: Pt | null = null; private t = 0; private look = 0; private walking = false; private trailing = false;
  /** They have got to where they want to be, and stand there. */ private there = false;
  get stands() { return this.there && !this.walking; }
  reset() { this.way = this.spot = null; this.walking = this.trailing = this.there = false; this.stood = 0; }
  /** `free`: could they walk straight there and stand there? */
  update(dt: number, stance: 'apart' | 'back', me: Pt, you: You, free: (p: Pt) => boolean): Placed { this.look += dt; return stance === 'back' ? this.behind(dt, me, you, free) : this.apart(dt, me, you, free); }

  private behind(dt: number, me: Pt, you: You, free: (p: Pt) => boolean): Placed {
    this.way ??= you.yaw; const off = turn(this.way, you.yaw);
    if (you.speed > 0.6) { this.way += Math.sign(off) * Math.min(Math.abs(off), dt * 2.2); this.turned = 0; }
    else if (Math.abs(off) > 1) { if ((this.turned += dt) > TURNED) { this.way = you.yaw; this.turned = 0; } } else this.turned = 0;
    if ((this.t -= dt) <= 0) { this.t = 0.2; this.spot = null; for (const r of [OFF.behind, 1.9]) for (const a of [0, 0.5, -0.5, 1, -1]) if (!this.spot) { const p = at(you, this.way + a, r); if (far(p, me) < 0.4 || free(p)) this.spot = p; } } // you look along minus z: behind you is plus z
    const to = this.spot, d = to ? far(me, to) : far(me, you) - OFF.behind;
    this.walking = d > (this.walking ? 0.45 : 1.3); if (this.walking) return { to: to ? round(me, to, you) : { x: you.x, z: you.z }, run: you.running || d > 5, face: null, eyes: null };
    this.there = true; return { to: null, run: false, face: at(me, this.way, 6), eyes: this.sweep(me, this.way) };
  }

  private apart(dt: number, me: Pt, you: You, free: (p: Pt) => boolean): Placed {
    const gap = far(me, you); this.trailing = gap > (this.trailing ? OFF.stand - 0.5 : OFF.goes); this.stood = you.speed < 0.4 ? this.stood + dt : 0;
    if (this.trailing) { this.spot = null; return { to: { x: you.x, z: you.z }, run: you.running || gap > 18, face: null, eyes: null }; }
    const out = Math.atan2(me.x - you.x, me.z - you.z); this.t -= dt;
    if (this.spot && (far(this.spot, you) > OFF.goes || far(this.spot, you) < 3.5)) this.spot = null;
    if (this.stood > STOOD && (!this.spot || this.t <= 0)) { // straight out at first, then on round you
      const from = this.spot ? out + 0.9 : out; let best: Pt | null = null; this.t = STAYS;
      for (const r of [OFF.stand, 7, 5]) for (const a of [0, 0.35, -0.35, 0.7, -0.7, 1.2, -1.2, 1.9, -1.9, 2.6, 3.1]) if (!best) { const p = at(you, from + a, r); if (free(p)) best = p; }
      this.spot = best ?? this.spot;
    }
    const d = this.spot ? far(me, this.spot) : 0; this.walking = d > (this.walking ? 0.5 : 1.2);
    if (this.walking) return { to: round(me, this.spot!, you), run: d > 9, face: null, eyes: null };
    this.there ||= this.spot !== null; return { to: null, run: false, face: at(me, out, 6), eyes: this.sweep(me, out) };
  }
  /** Slowly from one side to the other. */
  private sweep(me: Pt, way: number): Pt { return at(me, way + 1.05 * Math.sin(this.look * 0.7), 8); }
}
