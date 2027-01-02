/** What a companion does: follows, waits, comes back, and fights as much as you tell them to. Pure rules, no drawing. They make nothing out of nothing: a hatchet needs no rounds. */
import { readMix } from '../camp/mix';
import { SIZE, onCar, type Pose } from '../car/car';
import { MELEE, MELEE_IDS, type MeleeId, type Swing } from '../gun/rules';
import { ITEMS, Pack, item, type ItemId, type Stack } from '../loot/loot';
import { lasts } from '../loot/wear';
import { GREASE } from '../camp/numbers';
import type { Pt } from '../land/valley/types';
import { Easy, Gaze, bodyTo } from './easy';
import { TALK_IDS, type Talks } from './heart';
import { memoryOf, type KeptMemory } from './memory';
import { usedOf, type Used } from './moments';
import type { Feeling } from './mood';
import { Post, STANCES, type Stance } from './post';
import type { Task } from './tasks';
import { tripOf, wantOf, type Trip, type Want } from './trips';

export type Order = 'follow' | 'wait';
export const MANNERS = ['passive', 'protective', 'aggressive'] as const;
export type Manner = (typeof MANNERS)[number];
export const MANNER: Record<Manner, { say: string; told: string; /** How near one of the dead has to be to them, and how far from you they go for it (m). */ sees: number; leash: number; /** Only those already after one of you. */ hunting: boolean }> = {
  passive: { say: 'stay out of fights', told: 'will stay out of fights', sees: 0, leash: 0, hunting: true },
  protective: { say: 'fight only what comes for you', told: 'will fight what comes for you', sees: 11, leash: 14, hunting: true },
  aggressive: { say: 'go after any dead nearby', told: 'will go after any dead nearby', sees: 20, leash: 26, hunting: false },
};
/** What is kept in a save. `met`: you have asked them along. */
export type Kept = { x: number; z: number; yaw: number; health: number; order: Order; manner: Manner; met: boolean; /** What they carry, and which of it they fight with. */ pack: Stack[]; weapon: MeleeId; /** Away looking for supplies. */ trip: Trip | null; /** What they last looked for and came back without. */ missed?: Want; /** Where they keep to while they come along. Not there: as they like. */ stance?: Stance; /** How much they talk, if not now and then. */ talks?: Talks; /** Which remarks they made already, and on which day. */ said?: Used; /** What the two of you lived through. */ lived?: KeptMemory };
/** Places in their pack: fewer than yours. */
export const THEIRS = 8;
/** At the side of the road near where you wake up, until you ask. */
/** What each of you has had for years. */
export const KIT: readonly Stack[] = [{ id: 'hunting', n: 1 }, { id: 'bottle', n: 1 }, { id: 'tarp', n: 1 }, { id: 'sleepbag', n: 1 }];
export const FIRST: Kept = { x: 103.2, z: -21.9, yaw: 2.2, health: 100, order: 'wait', manner: 'protective', met: false, pack: [{ id: 'hatchet', n: 1 }, ...KIT], weapon: 'hatchet', trip: null };

/** They start after you when you are this far off, stop this near, run when further than this, and step aside when you are nearer than that (m). */
export const START = 3.4, STOP = 2.3, HURRY = 6.5, ASIDE = 1.05;
/** Past this they are walking to you somewhere out of sight (m), this fast (m/s), and turn up this near. */
export const LOST = 42, TREK = 3.8, TURNS_UP = 24;
/** Seconds between swings, until they get up without help, and from the last harm to when they mend. */
const REST = 0.55, CALM = 8;
/** How far off they still go for one you pointed out (m), and how long they stand still for you when you turn to them (s). */
const SENT = 45, TALK = 5;
/** The dead after you this near, and until this long after (s): they are at your back then, wherever they were. */
const COVERS = 22, WARY = 5;
/** They see to a wound under this much health, once nothing has hurt them for this long (s). */
const HURTS = 55, SAFE = 4;
export const UP = 50;

/** How much room a blow needs beside its line (m): a body, and the arm that comes round. */
const SWATH = 0.62;
/** Would a blow from `me` to `to` go through `you`? */
export const through = (me: Pt, to: Pt, you: Pt): boolean => { const d = far(me, to), x = (to.x - me.x) / (d || 1), z = (to.z - me.z) / (d || 1), on = (you.x - me.x) * x + (you.z - me.z) * z; return on > -0.1 && on < d + 0.1 && Math.abs((you.x - me.x) * z - (you.z - me.z) * x) < SWATH; };
/** A spot round the side of it, `out` from it, on the side where you are not. */
export function round(me: Pt, to: Pt, you: Pt, out: number, free: (p: Pt) => boolean): Pt {
  const from = Math.atan2(me.x - to.x, me.z - to.z), at = (k: number) => ({ x: to.x + Math.sin(from + k) * out, z: to.z + Math.cos(from + k) * out }), sides = [at(0.9), at(-0.9)].sort((a, b) => far(b, you) - far(a, you)); return sides.find(free) ?? sides[0];
}

export type Foe = { x: number; z: number; hunts: boolean };
export type Sense<F extends Foe> = {
  me: Pt & { yaw?: number }; you: Pt & { yaw: number; speed: number; running: boolean; crouched: boolean; down: boolean; /** You follow a trail: they stay behind you. */ tracks?: boolean };
  foes: F[]; /** Is there a straight way to it? */ clear(f: F): boolean; /** Somewhere to go and search, or on their way out. `reach`: near enough (m). */ job?: (Pt & { reach: number; at: Pt }) | null; /** Could they walk straight there and stand there? */ free?(p: Pt): boolean; /** Something keeps them where they are while you stand: a fire. */ settled?: boolean;
};
export type Act<F> = { to: Pt | null; run: boolean; /** How fast, against a walk, if not at a walk. */ pace?: number; crouch: boolean; face: Pt | null; /** Where their eyes go while they look out. */ eyes?: Pt | null; /** Their swing lands on it now. */ hit: F | null; /** They used this on a wound. */ used: ItemId | null; /** At the place they were sent to, with their hands free. */ work: boolean };
const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.z - b.z);
/** How far in front of you something is (m). */
const before = (you: Pt & { yaw: number }, p: Pt) => -(p.x - you.x) * Math.sin(you.yaw) - (p.z - you.z) * Math.cos(you.yaw);

export class Companion<F extends Foe = Foe> {
  order: Order; manner: Manner; health: number; met: boolean;
  readonly pack = new Pack(THEIRS); private held: MeleeId;
  /** Seconds since they went down, or null while they are up. */
  down: number | null = null;
  after: F | null = null;
  /** One you told them to go for, whatever else you told them. */ told: F | null = null;
  /** What they do near here. */ task: Task | null = null;
  /** Where they keep to while they come along. */ stance: Stance; private keeps: Stance = 'close'; private looked = 0; private wary = WARY; private readonly post = new Post(); private readonly easy: Easy; private readonly gaze: Gaze;
  trip: Trip | null; missed: Want | undefined; /** How much they talk. */ talks: Talks; said: Used; lived: () => KeptMemory;
  private walking = false; private swung = 0; private swings = 1; private landed = false; private rest = 0; private calm = CALM;
  /** What each blade can do. Theirs may be one you put something on (`gun/parts.ts`). */ can: (id: MeleeId) => Swing = (id) => MELEE[id];
  constructor(k: Kept, rnd: () => number = Math.random) { this.easy = new Easy(rnd); this.gaze = new Gaze(rnd); this.order = k.order; this.manner = k.manner; this.health = k.health; this.met = k.met; this.held = k.weapon; this.trip = k.trip; this.missed = k.missed; this.stance = k.stance ?? 'easy'; this.talks = k.talks ?? 'some'; this.said = k.said ?? {}; this.lived = () => k.lived ?? { list: [], sums: {} }; for (const s of k.pack) this.pack.add(s); }

  /** What they fight with: what you told them, or the best they have if that is gone. */
  get weapon(): MeleeId { const all = this.pack.blades(); return all.includes(this.held) || !all.length ? this.held : all.reduce((a, b) => (MELEE[b].damage > MELEE[a].damage ? b : a)); }
  /** False if they do not have it. */
  wield(id: MeleeId): boolean { if (!this.pack.count(id) || this.swung > 0) return false; this.held = id; return true; }
  /** They always keep one thing to fight with. */
  parts(id: ItemId): boolean { const all = this.pack.blades(); return !all.includes(id as MeleeId) || all.length > 1 || this.pack.count(id) > 1; }

  /** 0 to 1 through a swing, or null. */
  get swing(): number | null { return this.swung > 0 ? 1 - this.swung / this.swings : null; }

  /** How they feel. It shows in how they stand about and look round. */
  set mood(m: Feeling) { this.easy.mood = this.gaze.mood = m; } get mood() { return this.gaze.mood; }
  /** They cannot get to the spot they were strolling to: where they are will do. */
  enough() { this.easy.enough(); }

  /** The way they would behave if you told them to change. */
  next(): Manner { return MANNERS[(MANNERS.indexOf(this.manner) + 1) % MANNERS.length]; }

  /** Bitten. True if that put them down. */
  hurt(n: number): boolean {
    if (this.down !== null) return false;
    this.health = Math.max(0, this.health - n); this.calm = 0;
    if (this.health > 0) return false;
    this.down = 0; this.swung = 0; this.after = this.told = null; this.task = null; this.trip = null; return true;
  }
  /** Back on their feet: better off with your help than without. */
  rise(helped: boolean) { if (this.down === null) return; this.down = null; this.health = helped ? 60 : 30; this.calm = this.rest = 0; }

  think(dt: number, s: Sense<F>): Act<F> {
    const { me, you } = s, gap = far(me, you), act: Act<F> = { to: null, run: false, crouch: you.crouched && this.order === 'follow', face: null, hit: null, used: null, work: false }, blade = this.can(this.weapon);
    if (this.down !== null) { this.down += dt; if (this.down > UP && !s.foes.some((f) => far(f, me) < 9)) this.rise(false); return act; }
    if ((this.calm += dt) > CALM) this.health = Math.min(100, this.health + dt * 1.5);
    if (this.health < HURTS && this.calm > SAFE && !this.after) { const r = this.pack.remedy(100 - this.health); if (r && this.pack.take(r)) { this.health = Math.min(100, this.health + item(r).heals!); act.used = r; } }
    this.rest -= dt;
    const how = MANNER[this.manner], home = this.order === 'follow' ? you : me, wanted = (f: F) => this.met && s.foes.includes(f) && (f === this.told ? far(f, me) < SENT : (f.hunts || !how.hunting) && far(f, home) < how.leash);
    if (this.told && !wanted(this.told)) this.told = null; else if (this.told && this.swung <= 0) this.after = this.told;
    if (this.after && !wanted(this.after)) this.after = null;
    if (!this.after && this.swung <= 0) {
      let near = how.sees;
      for (const f of s.foes) { const d = far(f, me); if (d < near && wanted(f) && s.clear(f)) { near = d; this.after = f; } }
    }
    const inWay = !!this.after && this.met && !you.down && through(me, this.after, you);
    if (this.swung > 0 && !this.landed && inWay) { this.swung = 0; this.rest = REST / 2; } // you stepped into it: they hold back
    if (this.swung > 0) {
      this.swung = Math.max(0, this.swung - dt);
      if (!this.landed && blade.seconds - this.swung >= blade.lands) { this.landed = true; if (this.after && far(this.after, me) < blade.reach) act.hit = this.after; }
      if (!this.swung) this.rest = REST;
      act.face = this.after; return act;
    }
    if (this.after) {
      const d = far(this.after, me); act.face = this.after; act.crouch = false;
      if (inWay) { act.to = round(me, this.after, you, blade.reach - 0.5, s.free ?? (() => true)); act.run = true; } else if (d >= blade.reach - 0.35) { act.to = this.after; act.run = d > 4; } else if (this.rest <= 0) { this.swung = this.swings = blade.seconds; this.landed = false; }
      return act;
    }
    if (s.job) { act.crouch = false; if (far(s.job, me) > s.job.reach) { act.to = s.job; act.run = far(s.job, me) > 6; } else { act.face = s.job.at; act.work = true; } return act; }
    if (gap < ASIDE || (this.met && gap < 1.9 && you.speed > 0.5 && before(you, me) > 0.6 * gap)) { // out of your way, to whichever side is nearer
      const n = Math.sin(you.yaw), c = Math.cos(you.yaw), side = (me.x - you.x) * c - (me.z - you.z) * n >= 0 ? 1 : -1;
      act.to = { x: me.x + (side * c + n * 0.3) * 1.2, z: me.z + (-side * n + c * 0.3) * 1.2 }; act.run = you.running; return act;
    }
    // you came to talk: they turn to you, for as long as anybody would
    const danger = s.foes.some((f) => f.hunts && far(f, you) < COVERS), stands = this.order === 'wait' || (this.stance === 'close' ? !this.walking : this.stance === 'easy' ? this.easy.stands : this.post.stands), free = s.free ?? (() => true), seen = s.foes.filter((f) => far(f, me) < 40 && s.clear(f));
    this.looked = this.met && gap < 3.6 && stands && you.speed < 0.6 && before(you, me) > 0.85 * gap && !danger ? this.looked + dt : 0; this.wary = danger ? 0 : this.wary + dt;
    const talks = this.looked > 0 && this.looked < TALK;
    if (this.order === 'wait' || you.down) { this.walking = false; this.post.reset(); this.easy.reset(); if (you.down || !this.met) { if (gap < 5) act.face = you; } else if (talks) act.face = you; else { act.eyes = this.gaze.update(dt, me, you, me.yaw === undefined ? 0 : me.yaw + Math.PI, seen, false); act.face = act.eyes && bodyTo(me, act.eyes); } return act; }
    if (this.stance !== 'close' && this.met && !you.tracks) {
      const how = this.stance === 'easy' && this.wary < WARY ? 'back' : this.stance; // on their own they have your back when it counts
      if (this.keeps !== how) { this.keeps = how; this.post.reset(); this.easy.reset(); }
      if (talks) { act.face = you; return act; }
      return Object.assign(act, how === 'easy' ? this.easy.update(dt, me, you, seen, free, s.settled) : this.post.update(dt, how, me, you, free));
    }
    this.walking = gap > (this.walking ? STOP : START);
    if (this.walking) { act.to = { x: you.x, z: you.z }; act.run = gap > HURRY || you.running; } else if (talks || !this.met) act.face = gap < 2.6 && you.speed < 0.2 ? you : null; else { act.eyes = this.gaze.update(dt, me, you, Math.atan2(me.x - you.x, me.z - you.z), seen, false); act.face = you.speed < 0.2 ? act.eyes && bodyTo(me, act.eyes) : null; }
    return act;
  }
}

/** Where the passenger gets in and out, on the right side. */
export const DOOR = { left: -(SIZE.half + 0.55), ahead: 0.1 };
/** The next place to walk to on the way to that door: round the truck, never through it. */
export function toDoor(car: Pose, me: Pt): Pt {
  const dx = me.x - car.x, dz = me.z - car.z, s = Math.sin(car.yaw), c = Math.cos(car.yaw), left = dx * c - dz * s, on = dx * s + dz * c, out = SIZE.half + 0.75;
  if (left < -(SIZE.half + 0.25)) return onCar(car, DOOR.left, DOOR.ahead);
  const front = on > -0.4, end = front ? SIZE.front + 0.8 : SIZE.back - 0.8, past = front ? on > end - 0.35 : on < end + 0.35;
  return past ? onCar(car, -out, end) : onCar(car, Math.max(left, out), end);
}

/** One from a save. Whatever is missing or makes no sense is as a new game has it. */
export function keptOf(v: unknown, first: Kept, within: number): Kept {
  const s = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, n = (k: string) => (typeof s[k] === 'number' && Number.isFinite(s[k]) ? (s[k] as number) : null), x = n('x'), z = n('z');
  if (x === null || z === null || Math.max(Math.abs(x), Math.abs(z)) >= within) return { ...first };
  const pack = new Pack(THEIRS); if (Array.isArray(s.pack)) for (const k of s.pack.slice(0, 50)) if (k && typeof k === 'object' && Object.hasOwn(ITEMS, k.id) && Number.isFinite(k.n) && k.n >= 1) { const worn = k.kept?.worn, slick = lasts(k.id) !== null && typeof k.kept?.grease === 'number' && k.kept.grease >= 1 ? Math.min(GREASE.blows, Math.floor(k.kept.grease)) : 0; pack.add({ id: k.id, n: Math.min(999, Math.floor(k.n)), ...((typeof worn === 'number' && worn >= 1 && worn < (lasts(k.id) ?? 0)) || slick ? { kept: { ...(typeof worn === 'number' && worn >= 1 ? { worn: Math.min((lasts(k.id) ?? 1) - 1, Math.floor(worn)) } : {}), ...(slick ? { grease: slick } : {}) } } : {}), ...readMix(k.mix) }); }
  if (!pack.blades().length) { if (pack.full) pack.stacks.pop(); pack.add(first.pack[0]); } // saves from before they had a pack
  return { x, z, yaw: n('yaw') ?? 0, health: Math.min(100, Math.max(1, n('health') ?? 100)), order: s.order === 'follow' ? 'follow' : 'wait', manner: MANNERS.find((m) => m === s.manner) ?? 'protective', met: s.met === true, pack: pack.stacks, weapon: MELEE_IDS.find((m) => m === s.weapon && pack.count(m)) ?? pack.blades()[0], trip: tripOf(s.trip), ...(wantOf(s.missed) ? { missed: wantOf(s.missed) } : {}), ...(s.stance !== 'easy' && STANCES.includes(s.stance as Stance) ? { stance: s.stance as Stance } : {}), ...(s.talks !== 'some' && TALK_IDS.includes(s.talks as Talks) ? { talks: s.talks as Talks } : {}), ...(Object.keys(usedOf(s.said)).length ? { said: usedOf(s.said) } : {}), ...(Object.keys(memoryOf(s.lived).sums).length ? { lived: memoryOf(s.lived) } : {}) };
}
