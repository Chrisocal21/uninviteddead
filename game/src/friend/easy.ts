/**
 * How a companion is when nobody told them how to be: beside you as you walk, a few steps off when you stand, eyes on the street, the
 * woods and what you look at, and on you now and then. At your back once the dead come. Pure rules, no drawing.
 */
import type { Pt } from '../land/valley/types';
import { SHOWS, type Feeling } from './mood';
import { round, type Placed } from './post';

/** Where they walk: how far to your side, how far behind that, and how far behind you when there is no room beside you (m). */
export const BESIDE = { side: 1.9, back: 0.7, file: 2.1 };
/** How near and far from you they stand about, how far you get before they come along whatever they do, and how near is too near (m). */
export const ABOUT = { near: 2.4, far: 6, goes: 8.5, room: 1.5 };
/** How fast they stroll, against a walk. Your walk (m/s), and from where on you are walking. */
const STROLL = 0.38, PACE = 4.4, MOVES = 0.6;
/** Seconds, from and to: until they notice that you walk on, until they first go for a stroll, and between two. */
const LAG = [0.2, 0.6], FIRST = [3, 6], AGAIN = [7, 16];
/** How long they look at one thing (s), the least time between two looks at you, and how far the head goes before the body follows (rad). */
const LOOKS = { out: [1.4, 3.8], yours: [1.2, 2.4], you: [0.9, 1.7], foe: [1.5, 3] }, SHY = 8, NECK = 0.95;

export type Walks = Pt & { yaw: number; speed: number; running: boolean; crouched?: boolean };
/** `pace`: how fast, against a walk. */
export type Goes = Placed & { pace: number };
const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z), turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from)), clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Out from `p` that way: 0 is along plus z. */
const at = (p: Pt, way: number, r: number): Pt => ({ x: p.x + Math.sin(way) * r, z: p.z + Math.cos(way) * r });
const wayTo = (a: Pt, b: Pt) => Math.atan2(b.x - a.x, b.z - a.z);

/** Where their eyes go, one thing after another. */
export class Gaze {
  private left = 0; private since = SHY; private way = 0; private on: 'way' | 'you' | 'foe' = 'way'; private foe: Pt | null = null;
  constructor(private rnd: () => number = Math.random) {}
  private span([a, b]: readonly number[]) { return a + this.rnd() * (b - a); }
  /** How they feel: it is in their eyes first. */ mood: Feeling = 'steady';
  /** They look at you. */ get atYou() { return this.on === 'you'; }
  /** Something else, now. */ again() { this.left = 0; }
  /** What they look at, or null for you. `out`: the way they mostly keep an eye on. `foes`: any of the dead they could see. */
  update(dt: number, me: Pt, you: Walks, out: number, foes: readonly Pt[], walking: boolean): Pt | null {
    const how = SHOWS[this.mood]; this.left -= dt; this.since = this.on === 'you' ? 0 : this.since + dt; if (this.foe && !foes.includes(this.foe)) { this.foe = null; this.left = 0; }
    if (this.left <= 0) {
      const r = this.rnd(), close = far(me, you) < 6.5; this.foe = null; this.on = 'way';
      if (foes.length && r < 0.45) { this.on = 'foe'; this.foe = foes.reduce((a, b) => (far(b, me) < far(a, me) ? b : a)); this.left = this.span(LOOKS.foe); }
      else if (close && this.since > SHY * how.shy && r > 0.72) { this.on = 'you'; this.left = this.span(LOOKS.you); }
      else if (!walking && r < 0.28) { this.way = you.yaw + Math.PI; this.left = this.span(LOOKS.yours); } // what do you see there?
      else { this.way = out + (this.rnd() * 2 - 1) * (how.round && this.rnd() < 0.5 ? Math.PI : walking ? (this.rnd() < 0.6 ? 0.35 : 1.15) : 1.35); this.left = this.span(LOOKS.out); }
      if (this.on !== 'you') this.left *= how.look;
    }
    return this.on === 'you' ? null : this.foe ? { x: this.foe.x, z: this.foe.z } : at(me, this.way, 9);
  }
}
/** The body turns after the eyes, once the head would have to go too far. `yaw`: the way they face now. */
export const bodyTo = (me: Pt & { yaw?: number }, eyes: Pt): Pt | null => (me.yaw === undefined || Math.abs(turn(me.yaw + Math.PI, wayTo(me, eyes))) > NECK ? eyes : null);

export class Easy {
  readonly gaze: Gaze;
  /** Which side of you they walk on, the way you are going, and where you were. */
  private side = 1; private way: number | null = null; private was: Pt | null = null;
  /** How long you have walked and stood, how long until they notice, whether they come along, until the next stroll, and until they look for room again. */
  private moved = 0; private stood = 0; private lag = 0.4; private along = false; private pause = 4; private seek = 0;
  private slot: Pt | null = null; private spot: Pt | null = null; private walking = false; /** A few quick steps, to be level with you again. */ private jogs = false;
  constructor(private rnd: () => number = Math.random) { this.gaze = new Gaze(rnd); }
  private span([a, b]: readonly number[]) { return a + this.rnd() * (b - a); }
  /** How they feel shows in how far they stray and how often. */ set mood(m: Feeling) { this.gaze.mood = m; } get mood() { return this.gaze.mood; }
  get stands() { return !this.along && !this.walking; }
  reset() { this.way = this.was = this.slot = this.spot = null; this.along = this.walking = false; this.moved = this.stood = this.seek = 0; }

  /** `settled`: something keeps them where they are, such as a fire. */
  update(dt: number, me: Pt & { yaw?: number }, you: Walks, foes: readonly Pt[], free: (p: Pt) => boolean, settled = false): Goes {
    const gap = far(me, you), v = this.was ? { x: you.x - this.was.x, z: you.z - this.was.z } : { x: 0, z: 0 }; this.was = { x: you.x, z: you.z };
    this.way ??= you.yaw + Math.PI; // you look along minus z
    if (you.speed > MOVES) { if (Math.hypot(v.x, v.z) > 1e-4) this.way += clamp(turn(this.way, Math.atan2(v.x, v.z)), -dt * 3.5, dt * 3.5); this.moved += dt; this.stood = 0; } else { if (this.moved > 0) this.lag = this.span(LAG); this.moved = 0; this.stood += dt; }
    if (gap > ABOUT.goes || (this.moved > this.lag && (gap > BESIDE.side + 0.6 || !this.walking))) { if (!this.along) { this.along = true; this.seek = 0; this.side = this.sideOf(me, you); this.gaze.again(); } this.spot = null; }
    return this.along ? this.come(dt, me, you, foes, free, gap) : this.about(dt, me, you, foes, free, gap, settled);
  }
  /** The side of the way you go that they are on. */
  private sideOf(me: Pt, you: Pt) { return (me.x - you.x) * Math.cos(this.way!) - (me.z - you.z) * Math.sin(this.way!) >= 0 ? 1 : -1; }

  private come(dt: number, me: Pt & { yaw?: number }, you: Walks, foes: readonly Pt[], free: (p: Pt) => boolean, gap: number): Goes {
    const way = this.way!, x = Math.sin(way), z = Math.cos(way);
    if ((this.seek -= dt) <= 0) { // room beside you, on their side first, or else in your steps
      this.seek = 0.25; const by = (s: number): Pt => ({ x: you.x + z * s * BESIDE.side - x * BESIDE.back, z: you.z - x * s * BESIDE.side - z * BESIDE.back }), one = by(this.side);
      this.slot = null; if (!you.crouched && far(one, me) < 14) { if (free(one)) this.slot = { x: one.x - you.x, z: one.z - you.z }; else { const two = by(-this.side); if (gap > 1.6 && free(two)) { this.side = -this.side; this.slot = { x: two.x - you.x, z: two.z - you.z }; } } }
    }
    const s = this.slot ?? { x: -x * BESIDE.file, z: -z * BESIDE.file }, to = { x: you.x + s.x, z: you.z + s.z }, off = far(me, to), on = (to.x - me.x) * x + (to.z - me.z) * z, going = you.speed > MOVES;
    if (!going && (off < 0.7 || (gap < 3 && gap > ABOUT.room && this.stood > 0.5))) { this.along = this.walking = false; this.pause = this.span(FIRST); this.gaze.again(); }
    const eyes = this.gaze.update(dt, me, you, way, foes, true), late = on > 0.6 || off > 2.2, pace = !going ? clamp(off / 2, 0.35, 1) : late ? 1 : clamp((you.speed / PACE) * (on < -0.4 ? 0.7 : 1), 0.3, 1);
    this.jogs = going && on > (this.jogs ? 0.3 : you.speed > 3.4 ? 1.5 : 4);
    // while you go they aim a little further on, so they walk with you and do not catch up and stop, catch up and stop
    return { to: round(me, going ? { x: to.x + x * 1.6, z: to.z + z * 1.6 } : to, you), run: this.jogs || (you.running && (late || off > 1)) || gap > 6.5, face: null, eyes, pace };
  }

  private about(dt: number, me: Pt & { yaw?: number }, you: Walks, foes: readonly Pt[], free: (p: Pt) => boolean, gap: number, settled: boolean): Goes {
    const out = gap > 0.01 ? wayTo(you, me) : this.way!; this.pause -= dt;
    if (!settled && !you.crouched && !this.walking && (gap < ABOUT.room || this.pause <= 0)) { // a few steps, to where they have not stood
      const from = wayTo(you, me); this.pause = this.span(AGAIN) * SHOWS[this.mood].pause; const reach = ABOUT.near + (ABOUT.far - ABOUT.near) * SHOWS[this.mood].stray;
      for (let i = 0; i < 10 && !this.walking; i++) { const p = at(you, from + (this.rnd() * 2 - 1) * (gap < ABOUT.room ? 0.8 : 1.9), ABOUT.near + this.rnd() * (reach - ABOUT.near)), d = far(p, me); if (d > 1.1 && d < 6.5 && free(p)) { this.spot = p; this.walking = true; } }
    }
    if (this.walking && this.spot && far(this.spot, me) < 0.45) { this.walking = false; this.gaze.again(); }
    if (this.walking && this.spot) return { to: round(me, this.spot, you), run: false, face: null, eyes: this.gaze.update(dt, me, you, wayTo(me, this.spot), foes, true), pace: STROLL };
    const eyes = this.gaze.update(dt, me, you, out, foes, false); return { to: null, run: false, face: eyes && bodyTo(me, eyes), eyes, pace: 1 };
  }
  /** Stuck on the way there: here will do. */
  enough() { this.walking = false; this.spot = null; }
}
