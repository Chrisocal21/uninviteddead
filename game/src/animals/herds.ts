/**
 * Where the deer, rabbits, boar and the bear are and what they do: graze the clearings morning and evening, lie up in the woods the rest of the
 * time, and run for the trees when they notice you. Boar and bears do not run: see `TEMPER` in kinds.ts. No drawing in here. From Open Most Days, which grew it out of Least Concern.
 */
import type { Vec } from '../gun/cast';
import { mulberry32 } from '../land/util/rng';
import type { Pt } from '../land/valley/types';
import type { Valley } from '../land/valley/valley';
import { NATURE, TEMPER, type Kind, type Temper } from './kinds';
import { SIGHT, TOUCH, inView, sightRange, stepNoise, type You } from './senses';
import type { Beast } from './share';
import { WIDE } from './wide';

export type Spot = { x: number; z: number; r: number };
/** Each herd has somewhere to eat and somewhere to hide. */
export type Herd = { name: string; /** Deer, unless it says. */ kind?: Kind; count: number; feed: Spot; cover: Spot; /** Where they eat early in the morning instead, while nobody is about: a quiet street. */ dawn?: Spot };
export const HERDS: Herd[] = [
  { name: 'East bank', count: 3, feed: { x: 300, z: -190, r: 18 }, cover: { x: 350, z: -205, r: 20 } },
  { name: 'Power line', count: 4, feed: { x: 60, z: -550, r: 24 }, cover: { x: -60, z: -610, r: 24 } },
  { name: 'South field', count: 3, feed: { x: -110, z: 490, r: 22 }, cover: { x: -200, z: 560, r: 24 } },
  { name: 'West meadow', count: 3, feed: { x: -455, z: 350, r: 18 }, cover: { x: -480, z: 408, r: 18 } },
  { name: 'Camp rabbits', kind: 'rabbit', count: 3, feed: { x: 205, z: -48, r: 12 }, cover: { x: 232, z: -98, r: 14 } },
  { name: 'Town rabbits', kind: 'rabbit', count: 3, feed: { x: -200, z: 92, r: 14 }, cover: { x: -200, z: 8, r: 14 } },
  { name: 'East rabbits', kind: 'rabbit', count: 3, feed: { x: 352, z: 156, r: 12 }, cover: { x: 412, z: 108, r: 16 } },
  { name: 'Hill boar', kind: 'boar', count: 2, feed: { x: -50, z: -545, r: 16 }, cover: { x: -130, z: -650, r: 20 } },
  { name: 'River boar', kind: 'boar', count: 2, feed: { x: 480, z: 550, r: 16 }, cover: { x: 545, z: 500, r: 16 } },
  // deep in the woods, far from any house
  { name: 'The bear', kind: 'bear', count: 1, feed: { x: -555, z: -375, r: 22 }, cover: { x: -470, z: -400, r: 20 } },
  // all of the land that came later
  ...WIDE,
];
/** The ones around Rockport: more of them, since few people ever hunted there. */
export const ROCKPORT_HERDS: Herd[] = [
  { name: 'Meadow deer', count: 4, feed: { x: -470, z: 175, r: 24 }, cover: { x: -560, z: 60, r: 22 } },
  { name: 'Field deer', count: 4, feed: { x: 500, z: 200, r: 30 }, cover: { x: 430, z: 330, r: 22 } },
  { name: 'Clearing deer', count: 3, feed: { x: 560, z: 530, r: 24 }, cover: { x: 640, z: 640, r: 22 } },
  { name: 'Far bank deer', count: 3, feed: { x: 60, z: 420, r: 20 }, cover: { x: 130, z: 500, r: 22 } },
  { name: 'Campground rabbits', kind: 'rabbit', count: 3, feed: { x: -100, z: 140, r: 12 }, cover: { x: -60, z: 150, r: 12 } },
  { name: 'Lot rabbits', kind: 'rabbit', count: 3, feed: { x: 5, z: -228, r: 10 }, cover: { x: 50, z: -190, r: 12 } },
  { name: 'Woods boar', kind: 'boar', count: 3, feed: { x: -170, z: 560, r: 18 }, cover: { x: -240, z: 480, r: 20 } },
  { name: 'The river bear', kind: 'bear', count: 1, feed: { x: 560, z: 40, r: 20 }, cover: { x: 620, z: 90, r: 20 } },
];

/** What the deer need to know about the place. */
export type Place = Pick<Valley, 'heightAt' | 'waterDepthAt' | 'trunksNear' | 'inside' | 'biomeAt'> & { wallPush(x: number, z: number, r: number): Pt | null };

/** What a bear or a boar just did, for whoever makes the noise and knocks you down. */
export type BearDid = { what: 'huff' | 'growl' | 'roar' | 'hit'; at: Animal; /** What it did to you. */ bite: number; /** Whom it hit: you, or whoever plays with you. */ who: 'you' | 'mate' };
/** Whoever plays with you: where they are, and null for `you` while nothing takes notice of them. */
export type Mate = { at: Pt; you: You | null };
type Person = { you: You; who: BearDid['who'] };
export type Animal = {
  kind: Kind; herd: number; x: number; y: number; z: number; yaw: number; speed: number;
  /** Against a grown one. */
  size: number;
  /** Has antlers: one to a herd. */
  buck: boolean;
  state: 'stand' | 'walk' | 'flee' | 'dead' | /** Bears and boar: standing up to you, coming at you, and hitting out. */ 'warn' | 'charge' | 'swat';
  /** Game hours since it was shot, and whether somebody has skinned it. */
  gone: number; taken: boolean;
  /** Head down in the grass. */
  graze: boolean;
  /** 0 standing, 1 lying down, and which one it wants. */
  down: number; bed: boolean;
  /** Seconds left staring at whatever it heard. */
  alert: number;
  /** Whom the swing it is in has hit. */
  got: BearDid['who'] | null;
};
type Mind = Animal & { want: number; timer: number; look: number; steer: number; startle: number; goal: Pt; from: Pt; seen: number; side: number; spot: Spot;
  /** Where it last made headway, and how long ago (s). A deer that gets nowhere tries going round. */
  mark: Pt; stuck: number;
  /** How badly hurt it is. Bears and boar: seconds left reeling from it, seconds it lets you be, until it is next heard, and whether this swing has landed. */
  hurt: number; reel: number; calm: number; huff: number; struck: boolean;
  /** What you did to it counts for this long, whatever the other computer says (s). */ sure: number; /** Where it came to in the night. Its leash counts from there as well, until it is back home. */ came: Pt | null };

export const angry = (s: Animal['state']) => s === 'warn' || s === 'charge' || s === 'swat';
/** Game hours until another one comes in to take the place of one that was shot. */
export const BACK = 8;
/** Deer farther from the camera than this hold still (m): nobody can see them. */
export const AWAKE = 260;
/** What you do to one counts for this long while the other computer has not said the same (s). A swing of the bear's that hit you there lands here as well, if it is no further off than this (m): you see it a moment later than it was. */
const SURE = 1.5, SLIPS = 4;
const BODY = 0.55, WADE = 0.3, STEEP = 0.95, EDGE = 22, SAFE = 75, HERD_HEARS = 50, /** How far you must be from where the new one turns up (m). */ UNSEEN = 60;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v: number, to: number, step: number) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));

/** Morning and evening they come out to eat. */
const DAWN = 7.5;
export const feeding = (hour: number) => (hour >= 4.5 && hour < 9) || (hour >= 15.5 && hour < 22.5);
/** Where they want to be at this hour. */
export const spotAt = (h: Herd, hour: number): Spot => (!feeding(hour) ? h.cover : h.dawn && hour < DAWN ? h.dawn : h.feed);
const isNight = (hour: number) => hour < 5.5 || hour > 20;

export class Herds {
  readonly animals: Animal[];
  private minds: Mind[];
  private rand: () => number;
  /** The other computer thinks for them. */
  private led = false;
  /** What the bears did in the last update. */
  readonly told: BearDid[] = [];

  constructor(private place: Place, hour: number, seed = 1, private herds: readonly Herd[] = HERDS) {
    this.rand = mulberry32(seed);
    this.minds = herds.flatMap((h, herd) => Array.from({ length: h.count }, (_, i): Mind => ({
      kind: h.kind ?? 'deer', gone: 0, taken: false, herd, x: 0, y: 0, z: 0, yaw: 0, speed: 0, buck: i === 0, size: i === 0 && !h.kind ? 1.06 : i === h.count - 1 ? 0.8 : 0.92 + this.rand() * 0.08, state: 'stand', graze: false, down: 0, bed: false, alert: 0, got: null, sure: 0,
      want: 0, timer: 0, look: this.rand() * 0.3, steer: 0, startle: 0, came: null, goal: h.feed, from: h.feed, mark: { x: 0, z: 0 }, stuck: 0, hurt: 0, reel: 0, calm: 0, huff: this.rand() * 8, struck: false, seen: 0, side: 1, spot: spotAt(h, hour),
    })));
    this.animals = this.minds;
    for (const d of this.minds) this.settle(d);
  }

  /** May a deer stand here? Dry, level enough, and clear of walls and trunks. */
  open(x: number, z: number): boolean {
    const p = this.place;
    return p.inside(x, z, EDGE) && p.waterDepthAt(x, z) <= WADE && !p.wallPush(x, z, BODY) && p.trunksNear(x, z, BODY).length === 0;
  }
  private step(x0: number, z0: number, x1: number, z1: number) {
    const d = Math.hypot(x1 - x0, z1 - z0) || 1;
    return this.open(x1, z1) && Math.abs(this.place.heightAt(x1, z1) - this.place.heightAt(x0, z0)) / Math.max(d, 0.6) <= STEEP;
  }
  private pointIn(s: Spot): Pt {
    for (let i = 0; i < 60; i++) {
      const a = this.rand() * Math.PI * 2, r = Math.sqrt(this.rand()) * s.r * (1 + i / 30), x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r;
      if (this.open(x, z)) return { x, z };
    }
    return { x: s.x, z: s.z };
  }
  /** Put a deer in its spot, already at ease. */
  private settle(d: Mind) {
    const p = this.pointIn(d.spot);
    Object.assign(d, { x: p.x, z: p.z, y: this.place.heightAt(p.x, p.z), yaw: this.rand() * Math.PI * 2, speed: 0, alert: 0, startle: 0, hurt: 0, reel: 0, calm: 0, came: null });
    d.want = d.yaw;
    this.rest(d);
    d.down = d.bed ? 1 : 0;
    d.timer *= this.rand();
  }
  private rest(d: Mind) {
    d.state = 'stand';
    d.bed = NATURE[d.kind].beds && d.spot === this.herds[d.herd].cover && this.rand() < 0.6;
    d.graze = !d.bed && this.rand() < 0.7;
    d.timer = d.bed ? 30 + this.rand() * 60 : 4 + this.rand() * 10;
  }

  /** `eye` is the camera. `you` is null while flying: then nothing scares them. */
  update(dt: number, hour: number, eye: Pt, you: You | null, mate: Mate | null = null) {
    this.told.length = 0; if (this.led) this.alone();
    const night = isNight(hour), eyes = mate ? [eye, mate.at] : [eye], far = (p: Pt) => eyes.every((e) => Math.hypot(p.x - e.x, p.z - e.z) > AWAKE);
    const all: Person[] = [...(you ? [{ you, who: 'you' as const }] : []), ...(mate?.you ? [{ you: mate.you, who: 'mate' as const }] : [])];
    for (const d of this.minds) {
      const h = this.herds[d.herd];
      if (d.state === 'dead') { this.lie(d, dt, h.cover, eyes); continue; }
      const spot = spotAt(h, hour), moved = spot !== d.spot;
      d.spot = spot;
      if (far(d)) {
        // out of sight: skip the walk, unless it would pop up in front of you
        if ((moved || d.state === 'flee' || angry(d.state) || Math.hypot(d.x - spot.x, d.z - spot.z) > spot.r * 3 + 5) && far(spot)) this.settle(d);
        d.speed = 0;
        continue;
      }
      const temper = TEMPER[d.kind];
      if (temper && this.stand(d, temper, dt, all, night, eye)) { this.move(d, dt); continue; }
      if (moved && d.state !== 'flee') d.timer = Math.min(d.timer, this.rand() * 12);
      if (all.length && !temper && (d.look -= dt) <= 0) { d.look = 0.22 + this.rand() * 0.15; for (const p of all) this.sense(d, p.you, night); }
      if (d.startle > 0 && (d.startle -= dt) <= 0) this.bolt(d, d.from);
      this.think(d, dt);
      this.move(d, dt);
    }
  }

  /** The other computer thinks for them: they are where it says (`share.ts`). What you just did to one counts at once, until it can have heard of it. `eye`, `you`: as above. */
  follow(dt: number, seen: ReadonlyMap<number, Beast>, eye: Pt, you: You | null) {
    this.told.length = 0; this.led = true;
    for (const [i, b] of seen) {
      const d = this.minds[i], was = d?.state, temper = d && TEMPER[d.kind]; if (!d) continue; if (d.sure > 0) { d.sure -= dt; if (d.state === 'dead' && (b.state !== 'dead' || (d.taken && !b.taken))) continue; }
      Object.assign(d, { x: b.x, z: b.z, y: this.place.heightAt(b.x, b.z), yaw: b.yaw, speed: b.speed, state: b.state, graze: b.graze, bed: b.bed, alert: Number(b.alert), taken: b.taken });
      d.down = toward(d.down, d.bed ? 1 : 0, dt * (d.state === 'flee' || d.state === 'charge' ? 2.6 : 0.7)); if (was === 'dead' && d.state !== 'dead') { d.hurt = 0; d.down = d.bed ? 1 : 0; }
      const hit = b.got && d.got !== 'you'; d.got = b.got ? 'you' : null; if (!temper) continue;
      if (!angry(d.state) && d.state !== 'dead') { d.hurt = Math.max(0, d.hurt - dt * temper.heals); if ((d.huff -= dt) <= 0) { d.huff = 5 + this.rand() * 6; if (Math.hypot(d.x - eye.x, d.z - eye.z) < temper.heard) this.tell('huff', d); } }
      if (was !== d.state) { if (d.state === 'warn') this.tell('growl', d); else if (d.state === 'charge') this.tell('roar', d); else if (was === 'charge' && d.state !== 'dead' && !angry(d.state)) this.tell('huff', d); }
      if (hit && you && Math.hypot(you.x - d.x, you.z - d.z) < temper.lands + SLIPS) this.tell('hit', d);
    }
  }
  /** Nobody thinks for them any more but this computer: they go on from where they are. */
  private alone() {
    this.led = false;
    for (const d of this.minds) { d.sure = 0; if (d.state === 'dead') continue; const ran = d.state === 'flee', mad = angry(d.state); Object.assign(d, { want: d.yaw, mark: { x: d.x, z: d.z }, stuck: 0, steer: 0, startle: 0, alert: 0, from: { x: d.x - Math.sin(d.yaw) * 20, z: d.z - Math.cos(d.yaw) * 20 } }); if (ran) { d.seen = 1; d.timer = 6; } else if (mad) this.letBe(d, TEMPER[d.kind]?.sulks ?? 0); else this.rest(d); }
  }
  /** Somebody takes it apart, or takes it along. */
  take(a: Animal) { a.taken = true; if (this.led) (a as Mind).sure = SURE; }

  /** Down it goes, and lies there until somebody butchers it. */
  kill(a: Animal) { Object.assign(a as Mind, { state: 'dead', gone: 0, taken: false, speed: 0, bed: false, graze: false, alert: 0, startle: 0 }); }
  /** A round or a blade goes in. True if that was the end of it. What does not run comes for you. */
  strike(a: Animal, damage: number, from: Pt): boolean {
    const d = a as Mind, temper = TEMPER[d.kind];
    if (d.state === 'dead') return false;
    if (this.led) { if ((d.hurt += damage) < NATURE[d.kind].health) return false; this.kill(a); d.sure = SURE; return true; } // the rest is for the other computer to say
    if ((d.hurt += damage) >= NATURE[d.kind].health) { this.kill(a); this.scare(a, 40); return true; }
    if (temper) { d.reel = temper.reels; if (d.state !== 'swat') this.charge(d); } else this.notice(d, from);
    return false;
  }
  /** A shot, a shout: everything near runs from it. Those that do not run only turn to look when it is close. */
  scare(at: Pt, r: number) {
    if (this.led) return;
    for (const d of this.minds) {
      const far = Math.hypot(d.x - at.x, d.z - at.z);
      if (d.state === 'dead' || far >= r) continue;
      if (TEMPER[d.kind]) { if (far < 12 && !angry(d.state)) this.warn(d); continue; }
      d.from = { x: at.x, z: at.z }; if (d.state === 'flee') d.seen = 2; else if (d.startle <= 0) d.startle = 0.05 + this.rand() * 0.4;
    }
  }
  /** How far this is from where it eats and sleeps, whichever is nearer (m). */
  fromHome(a: Animal, p: Pt): number { const { feed, cover } = this.herds[a.herd]; return Math.min(Math.hypot(p.x - feed.x, p.z - feed.z), Math.hypot(p.x - cover.x, p.z - cover.z)); }
  /** One that does not run from you turns up here in the night, about as far off as it goes for you from: stay, and it may; back away, and it does not. `clear`: where it may stand, besides what is ground for any of them. `lets`: for this long it only noses about out there and lets you be (s), for one that comes to a house. False if there is no room for it. */
  visit(a: Animal, at: Pt, clear: (x: number, z: number) => boolean = () => true, lets = 0): boolean {
    const d = a as Mind, temper = TEMPER[d.kind]; if (this.led || !temper || d.state === 'dead') return false;
    for (let i = 0; i < 80; i++) {
      const w = this.rand() * Math.PI * 2, r = temper.near * 0.85 + this.rand() * 8 + i * 0.05, x = at.x + Math.sin(w) * r, z = at.z + Math.cos(w) * r; if (!this.open(x, z) || !clear(x, z)) continue;
      const yaw = Math.atan2(at.x - x, at.z - z); Object.assign(d, { x, z, y: this.place.heightAt(x, z), yaw, want: yaw, speed: 0, state: 'walk', graze: false, bed: false, down: 0, alert: 0, startle: 0, hurt: 0, reel: 0, calm: lets, timer: 12, goal: lets ? this.pointIn({ x, z, r: 8 }) : { x: at.x, z: at.z }, mark: { x, z }, stuck: 0, came: { x: at.x, z: at.z } }); return true;
    }
    return false;
  }
  /** Is this point inside it? */
  private within(d: Animal, x: number, y: number, z: number): boolean {
    const n = NATURE[d.kind], tall = d.kind === 'bear' && d.state === 'warn', dx = x - d.x, dz = z - d.z, s = Math.sin(d.yaw), c = Math.cos(d.yaw), along = Math.max(0, Math.abs(dx * s + dz * c) - (tall ? 0.1 : n.half * d.size)), across = dx * c - dz * s, high = y - d.y;
    return Math.hypot(along, across, tall ? high - Math.min(1.8, Math.max(0.5, high)) : high - n.high * d.size * (1 - 0.5 * d.down)) < n.thick;
  }
  /** The first living one a bullet meets before `range`. `v` is one metre long. */
  hit(o: Vec, v: Vec, range: number): { distance: number; animal: Animal } | null {
    let best: { distance: number; animal: Animal } | null = null;
    for (const d of this.minds) {
      if (d.state === 'dead') continue;
      const mid = (d.x - o.x) * v.x + (d.y + NATURE[d.kind].high - o.y) * v.y + (d.z - o.z) * v.z, end = Math.min(best?.distance ?? range, mid + 2);
      if (mid < -2 || Math.hypot(o.x + v.x * mid - d.x, o.z + v.z * mid - d.z) > 2) continue;
      for (let t = Math.max(0, mid - 2); t < end; t += 0.06) if (this.within(d, o.x + v.x * t, o.y + v.y * t, o.z + v.z * t)) { best = { distance: t, animal: d }; break; }
    }
    return best;
  }
  /** The nearest dead one here that nobody has butchered. */
  fallen(at: Pt, reach: number): Animal | null { let best: Animal | null = null, near = reach; for (const d of this.minds) if (d.state === 'dead' && !d.taken) { const far = Math.hypot(d.x - at.x, d.z - at.z); if (far < near) { near = far; best = d; } } return best; }
  /** Time passes for a dead one. Later another comes out of the woods in its place, where you will not see it appear. */
  private lie(d: Mind, dt: number, cover: Spot, eyes: readonly Pt[]) {
    d.gone += dt / 60;
    if (d.gone < (NATURE[d.kind].back ?? BACK) * (d.taken ? 1 : 2) || eyes.some((e) => Math.hypot(cover.x - e.x, cover.z - e.z) < UNSEEN)) return;
    d.spot = cover; d.taken = false;
    this.settle(d);
  }

  private sense(d: Mind, you: You, night: boolean) {
    const dx = you.x - d.x, dz = you.z - d.z, dist = Math.hypot(dx, dz);
    const { wary } = NATURE[d.kind];
    if (dist > SIGHT * 2) return;
    const range = sightRange(you, night, d.graze && d.speed < 0.1, this.place.biomeAt(d.x, d.z).forest) * (d.alert > 0 ? 1.25 : 1) * (d.bed ? 0.8 : 1) * wary;
    const noise = stepNoise(you) * wary, sees = dist < TOUCH || (dist < range && (d.state === 'flee' || inView(d.yaw, dx, dz)));
    if (sees || dist < noise * 0.4) this.notice(d, you);
    else if (dist < noise && d.state !== 'flee') { // heard something: head up, stare that way
      d.from = { x: you.x, z: you.z };
      if (d.alert <= 0) d.alert = 4 + this.rand() * 2;
    }
  }
  private notice(d: Mind, at: Pt) {
    const from = { x: at.x, z: at.z };
    if (d.state === 'flee') { d.from = from; d.seen = 2; return; }
    this.bolt(d, from);
    // one white tail goes up and the rest follow
    for (const o of this.minds) if (o.herd === d.herd && o !== d && o.state !== 'flee' && o.state !== 'dead' && o.startle <= 0 && Math.hypot(o.x - d.x, o.z - d.z) < HERD_HEARS) { o.from = from; o.startle = 0.15 + this.rand() * 0.6; }
  }
  private bolt(d: Mind, from: Pt) {
    Object.assign(d, { state: 'flee', from, seen: 3, timer: 25, steer: 0, startle: 0, alert: 0, graze: false, bed: false });
  }

  // ---------- bears and boar ----------
  private tell(what: BearDid['what'], at: Mind, who: BearDid['who'] = 'you') { this.told.push({ what, at, bite: TEMPER[at.kind]!.bite, who }); }
  private warn(d: Mind) { Object.assign(d, { state: 'warn', timer: 0, seen: 0, graze: false, alert: 0 }); this.tell('growl', d); }
  private charge(d: Mind) { if (d.state === 'charge') return; Object.assign(d, { state: 'charge', timer: TEMPER[d.kind]!.gives, graze: false, alert: 0 }); this.tell('roar', d); }
  /** Had enough of you, for now. */
  private letBe(d: Mind, seconds: number) { this.rest(d); d.calm = seconds; }
  /** One's temper. True while it is angry; when it is not, it wanders and eats like the others. */
  private stand(d: Mind, BEAR: Temper, dt: number, all: readonly Person[], night: boolean, eye: Pt): boolean {
    // whoever is nearer
    const far = (p: Person) => Math.hypot(p.you.x - d.x, p.you.z - d.z), one = all.length > 1 && far(all[1]) < far(all[0]) ? all[1] : all[0], you = one?.you ?? null;
    if (d.state !== 'swat') d.got = null;
    d.calm = Math.max(0, d.calm - dt); d.reel = Math.max(0, d.reel - dt);
    if (d.state === 'swat') { // it finishes the swing whatever you do
      d.timer += dt;
      const near = you && Math.hypot(you.x - d.x, you.z - d.z) < BEAR.lands;
      if (!d.struck && d.timer >= BEAR.swing) { d.struck = true; if (near) { d.got = one.who; this.tell('hit', d, one.who); d.calm = BEAR.done; } }
      if (d.timer < BEAR.swat) return true;
      if (d.calm > 0 || !you) { this.letBe(d, Math.max(d.calm, BEAR.done)); return false; }
      this.charge(d);
      return true;
    }
    if (!you) { if (angry(d.state)) this.letBe(d, BEAR.sulks); return false; }
    const dx = you.x - d.x, dz = you.z - d.z, dist = Math.hypot(dx, dz);
    if (d.state === 'warn') {
      d.want = Math.atan2(dx, dz); d.timer += dt;
      if (dist < BEAR.close || (d.timer > BEAR.waits && dist < BEAR.near)) this.charge(d);
      else if (dist > BEAR.backed) { if ((d.seen += dt) > 2) { this.letBe(d, 3); return false; } } else d.seen = 0;
      return true;
    }
    if (d.state === 'charge') {
      d.want = Math.atan2(dx, dz); d.timer -= dt;
      if (dist < BEAR.reach) Object.assign(d, { state: 'swat', timer: 0, struck: false });
      else if (d.timer <= 0 || Math.min(this.fromHome(d, d), d.came ? Math.hypot(d.x - d.came.x, d.z - d.came.z) : Infinity) > BEAR.leash) { this.letBe(d, BEAR.sulks); this.tell('huff', d); return false; }
      return true;
    }
    d.hurt = Math.max(0, d.hurt - dt * BEAR.heals);
    if ((d.huff -= dt) <= 0) { d.huff = 5 + this.rand() * 6; if (Math.hypot(d.x - eye.x, d.z - eye.z) < BEAR.heard) this.tell('huff', d); }
    if (d.calm > 0 || dist > BEAR.backed * 1.3 || (d.look -= dt) > 0) return false;
    d.look = 0.25;
    const { wary } = NATURE[d.kind], range = sightRange(you, night, d.graze, this.place.biomeAt(d.x, d.z).forest) * wary;
    if (dist < TOUCH || dist < stepNoise(you) || (dist < range && inView(d.yaw, dx, dz))) { this.warn(d); return true; }
    return false;
  }

  private think(d: Mind, dt: number) {
    d.timer -= dt;
    d.steer -= dt;
    d.seen = Math.max(0, d.seen - dt);
    if (d.state === 'flee') {
      const gone = Math.hypot(d.x - d.from.x, d.z - d.from.z);
      if (d.timer <= 0 || (d.seen <= 0 && gone > SAFE)) { // stops and looks back
        Object.assign(d, { state: 'stand', timer: 6 + this.rand() * 6, alert: 4 + this.rand() * 3, graze: false });
        return;
      }
      if (d.steer <= 0) { d.steer = 0.45; d.want = this.wayOut(d); }
      return;
    }
    if (d.alert > 0) {
      d.alert -= dt;
      d.graze = false;
      d.state = 'stand';
      if (!d.bed) d.want = Math.atan2(d.from.x - d.x, d.from.z - d.z);
      if (d.alert <= 0) d.timer = 1 + this.rand() * 2;
      return;
    }
    if (d.timer <= 0) {
      if (d.state === 'stand') { d.state = 'walk'; d.graze = d.bed = false; d.goal = this.pointIn(d.spot); d.timer = 40; } else this.rest(d);
    }
    if (d.state === 'walk') {
      const dx = d.goal.x - d.x, dz = d.goal.z - d.z, home = Math.hypot(d.x - d.spot.x, d.z - d.spot.z);
      if (Math.hypot(d.x - d.mark.x, d.z - d.mark.z) > 3) { d.mark = { x: d.x, z: d.z }; d.stuck = 0; } else d.stuck += dt;
      if (d.stuck > 6) { d.stuck = 0; d.goal = this.pointIn({ x: d.x, z: d.z, r: 24 }); }
      else if (Math.hypot(dx, dz) < 1.5) this.rest(d);
      else {
        if (home > d.spot.r + 10) d.timer = Math.max(d.timer, 5); // a long way to go: keep at it
        if (d.steer <= 0) { d.steer = 0.3; d.want = Math.atan2(dx, dz); }
      }
    }
  }
  /** Away from the danger, for the trees if there are any, and not into a river. */
  private wayOut(d: Mind): number {
    const away = Math.atan2(d.x - d.from.x, d.z - d.from.z);
    let best = away, top = -Infinity;
    for (let i = -5; i <= 5; i++) {
      const a = away + i * 0.28, at = (m: number) => ({ x: d.x + Math.sin(a) * m, z: d.z + Math.cos(a) * m });
      const n = at(9), m = at(24), l = at(48), shut = (p: Pt) => !this.place.inside(p.x, p.z, EDGE) || this.place.waterDepthAt(p.x, p.z) > WADE;
      const score = Math.cos(i * 0.28) + 0.35 * (this.place.biomeAt(m.x, m.z).forest + this.place.biomeAt(l.x, l.z).forest) - 1.5 * Number(shut(n)) - 0.8 * Number(shut(m)) - 0.3 * Math.abs(wrap(a - d.yaw)) / Math.PI;
      if (score > top) { top = score; best = a; }
    }
    return best;
  }

  private move(d: Mind, dt: number) {
    const flee = d.state === 'flee' || d.state === 'charge';
    d.down = toward(d.down, d.bed ? 1 : 0, dt * (flee ? 2.6 : 0.7));
    const n = NATURE[d.kind], turns = d.state === 'warn' ? 3 : 1.6;
    let target = flee ? n.run : d.state === 'walk' ? n.walk : 0;
    if (d.reel > 0) target *= 0.3;
    if (d.down > 0.25) target = 0;
    if (target > 0) {
      // go round whatever is in the way: try turning a little, then more, first to the side that worked last time
      const look = 1 + d.speed * 0.45, clear = (a: number) => {
        const sx = Math.sin(a), cz = Math.cos(a);
        for (let m = 0.3; m <= look + 1e-6; m += m < 1 ? 0.45 : 1) if (!this.step(d.x, d.z, d.x + sx * m, d.z + cz * m)) return false;
        return true;
      };
      let way: number | null = null;
      for (let k = 0; k <= 8 && way === null; k++) for (const s of k ? [d.side, -d.side] : [1]) if (clear(d.want + s * k * 0.35)) { way = d.want + s * k * 0.35; if (k) d.side = s; break; }
      if (way === null) { target = 0; d.want += Math.PI; if (!flee) d.timer = 0; }
      else {
        const turn = wrap(way - d.yaw), most = (flee ? 6 : 2.2) * dt;
        d.yaw = wrap(d.yaw + Math.max(-most, Math.min(most, turn)));
        if (Math.abs(turn) > 0.9) target *= 0.3;
      }
    } else if (d.down < 0.05) d.yaw = wrap(d.yaw + Math.max(-turns * dt, Math.min(turns * dt, wrap(d.want - d.yaw))));
    d.speed = toward(d.speed, target, dt * (target > d.speed ? (flee ? 14 : 2) : d.state === 'swat' ? 28 : flee ? 14 : 4));
    if (d.speed <= 0) return;
    const x = d.x + Math.sin(d.yaw) * d.speed * dt, z = d.z + Math.cos(d.yaw) * d.speed * dt;
    if (this.step(d.x, d.z, x, z) || !this.open(d.x, d.z)) { d.x = x; d.z = z; d.y = this.place.heightAt(x, z); }
    else d.speed = Math.min(d.speed, 0.4);
  }
}
