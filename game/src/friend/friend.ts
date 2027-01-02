/** The companion in the world: gets their body where the rules in `companion.ts` want it, round walls, out of sight and back, and into the truck. */
import { Vector3, type Object3D } from 'three/webgpu';
import { onCar, type Pose } from '../car/car';
import type { Vec } from '../gun/cast';
import type { ItemId, Stack } from '../loot/loot';
import type { Pt } from '../land/valley/types';
import { toil } from '../player/deeds';
import { DRESSING, KEEPS_STILL } from './care';
import type { Figure } from '../player/figure';
import type { PlayerState } from '../player/state';
import { WALK, Walker, type Ground } from '../player/walker';
import type { Route } from '../zombie/route';
import { SEARCH, SPOILS, TETHER, cutShort, goBy, type Trip } from './trips';
import type { Task } from './tasks';
import { POINT, REST as BYFIRE, Rest, seatBy, worthPointing } from './rest';
import { Companion, DOOR, LOST, TREK, TURNS_UP, toDoor, type Foe, type Kept } from './companion';

/** Where the passenger's hips are in the truck (m), how near the door they get in from, and how far off they are still drawn. */
/** How far from you they go on building (m), how long one piece takes them, and one blow (s). */
const YARD = 45, RAISE = 1.8, BLOW = 0.6, /** How often they look round for a way to help (s). */ LOOKS = 1;
/** What their hands do at a chore, how long that takes if nobody says (s), and how long one blow is. */
export type Does = 'search' | 'take' | 'rummage' | 'chop' | 'hammer' | 'wrench';
const LONG: Record<Does, number> = { search: SEARCH, take: 1.5, rummage: 1.6, chop: 2.4, hammer: RAISE, wrench: 3 }, BEAT: Partial<Record<Does, number>> = { chop: 0.8, hammer: BLOW, wrench: 0.8 };
/** How far they stray from where you told them to stand before they walk back (m). */
const STRAYS = 6;
const SEAT = new Vector3(-0.42, 0.845, -0.03), DOORWAY = 0.6, DRAWN = 170, /** This near, they look at you (m). */ REGARD = 6.5;
/** How long they talk with their hands, and nod at what you tell them (s), and how near the dead have to be for them to stand ready (m). */
const SAYS = 3.9, HEARS = 3.5, WARY = 9;
export type Truck = { car: Pose; object: Object3D; /** It is standing still. */ still: boolean; speed: number };
export type You = Pt & { y: number; yaw: number; speed: number; running: boolean; crouched: number; down: boolean; eye: Vec; /** You follow a trail. */ tracks?: boolean };
/** A shut door they can use. `side` is above 0 while somebody is on the side they came from. */
export type Way = { /** Where to stand before it. */ at: Pt; side(p: Pt): number; swing(open: boolean): boolean };
/** Something to search. `stand`: where from, `reach`: how near that (m). */
export type Chore = { what: unknown; at: Pt; stand: Pt; reach: number; /** Somewhere to go by first. */ by?: Pt; /** What their hands do there, if not searching. */ does?: Does; /** How long it takes (s), if not as long as usual. */ long?: number; /** The tool in their hand for it. */ with?: ItemId; /** Something they do by themselves: what comes of it, and what it is called on their page. */ then?(): void; doing?: string };
export type FriendOptions<F extends Foe> = {
  ground(who: () => Walker): Ground; route: Route; figure(ground: Ground): Figure;
  /** Is there nothing between these two? */ open(a: Vec, b: Vec): boolean;
  hit(f: F, from: Pt & { y: number; yaw: number }): void; swing(): void;
  /** They used this on a wound of their own. */ used(id: ItemId): void;
  /** The door, as they get in or out. */ door(): void; /** Up on their own again. */ up(): void;
  /** The game's clock (hours). */ hours(): number;
  /** The next thing near them to do for this, leaving out these; `wait`: not yet. They have done it. That was the last of it. */
  next(from: Pt, not: Set<unknown>, task: Task): Chore | 'wait' | null; search(c: Chore, task: Task | null): void; searched(task: Task): void;
  /** Their hatchet lands in a tree. */ chop(): void; /** They stand before you with what they bring. */ hands(): void; /** They show you one of the dead that has not noticed anybody. */ points(f: F): void;
  /** The next piece of what you marked out for them to build, whether it still is one, that they put it up, that they cannot get at it, and a blow of their hammer. */
  build(from: Pt & { y: number }): Chore | null; toBuild(what: unknown): boolean; built(what: unknown): void; skip(what: unknown): void; /** Their hammer, or a wrench, comes down. */ knock(metal?: boolean): void;
  /** Something small to help you with, now that they see what you are at. They ask for it now and then, while nothing else is going on. */ helps(from: Pt & { y: number }, not: Set<unknown>): Chore | null;
  /** One they brought down themself, once it lies still: how to get to it, or null if there is nothing to go for. */
  body(what: unknown): Chore | null;
  /** Their trip is over, at this many places: what they bring. They are with you again with it. */
  visit(places: number): Stack[]; back(got: Stack[]): void;
  /** A shut door on the way there that they can walk up to, or null; how to open one; and how to shut one behind them. */
  doorTo(from: Pt, to: Pt): Way | null;
  /** The fires that burn. */ fires(): readonly Pt[]; /** Something the size of this at a spot would be in the way. */ taken(p: Pt): boolean;
  /** A free spot beside the truck, or null. */ beside(): Pt | null;
};

export function createFriend<F extends Foe>(kept: Kept, o: FriendOptions<F>) {
  const mind = new Companion<F>(kept), ground = o.ground(() => walker), walker: Walker = new Walker(ground), first = o.figure(ground);
  let figure = first;
  /** In the truck, or walking somewhere you cannot see. */
  let gone = false, aboard = false, trek = false, stuck = 0, wasUp = true, strafed = 0, swinging = false, behind: Way | null = null;
  /** How long a wall has stood between you with no open way round it (s), and how long they have been on their way in, if every door is boarded up. */
  let parted = 0, shutOut: number | null = null;
  let chore: (Chore & { t: number; on: number; /** Something they killed: nobody told them to. */ own?: boolean; /** Something to build. */ build?: boolean; /** Only this one, then no more. */ only?: boolean }) | null = null, got: Stack[] | null = null, away = mind.trip !== null, leaving = 0, heading: Pt | null = null;
  /** They have something for you. Where you told them to stand, whether they are on the way there, and for how long. Where they look while they look out. */
  let brings = false, stay: { at: Pt; by?: Pt; goes: boolean; t: number } | null = null, eyes: Pt | null = null;
  /** Seconds left of talking, of being talked to, of having just been hurt, and of the dead being close. */
  /** What they come to tell you: that this is done. And for how long they have been on their way with it (s). */
  let tells: { say(): void; t: number } | null = null;
  /** They see to a wound of yours: how long already (s), and what comes of it. */
  let tending: { t: number; then(): void } | null = null;
  const show = { says: 0, hears: 0, hurt: 0, foes: 0 }, told = () => [mind.order, mind.manner, mind.weapon, mind.task, mind.stance, mind.told !== null, mind.trip !== null].join(); let was = { health: kept.health, told: '', met: kept.met };
  const noticed = (dt: number, foes: F[]) => {
    for (const k of Object.keys(show) as (keyof typeof show)[]) show[k] = Math.max(0, show[k] - dt);
    if (mind.health < was.health - 0.5) show.hurt = 0.25;
    if (foes.some((f) => f.hunts && gap(f) < WARY)) show.foes = 1.2;
    const now = told(); if (mind.met && !was.met) show.says = SAYS; else if (was.told && now !== was.told && show.says <= 0) show.hears = HEARS;
    was = { health: mind.health, told: now, met: mind.met };
  };
  const done = new Set<unknown>(), spoils: unknown[] = []; /** Until they look again for a way to help (s). */ let looks = 2;
  /** Getting up off the ground (s), sitting by the fire, and pointing at one of the dead: how long still, and how long until the next. */
  let rising: number | null = null; const rest = new Rest(), told_ = new WeakSet<F>(), sign: { at: F | null; for: number; wait: number } = { at: null, for: 0, wait: 8 };
  walker.place(kept.x, kept.z, kept.yaw);
  const eye = () => ({ x: walker.x, y: walker.eyeY, z: walker.z }), gap = (p: Pt) => Math.hypot(p.x - walker.x, p.z - walker.z);
  /** Walk toward a spot this frame, or stand and turn to `face`. */
  /** `pace`: how fast, against a walk. `calm`: nothing presses, so they turn like it. */
  const go = (dt: number, to: Pt | null, face: Pt | null, run: boolean, crouch: boolean, pace = 1, calm = false) => {
    const at = to ?? face; let forward = 0;
    if (at) {
      const want = Math.atan2(walker.x - at.x, walker.z - at.z), off = Math.atan2(Math.sin(want - walker.yaw), Math.cos(want - walker.yaw));
      walker.yaw += Math.sign(off) * Math.min(Math.abs(off), dt * (calm ? (to ? 4.5 : 2.4) : to ? 9 : 5));
      if (to) forward = Math.max(0, Math.cos(off)) * pace;
    }
    // against something: step round it
    stuck = forward > 0.3 && walker.speed < WALK * 0.2 ? stuck + dt : Math.max(0, stuck - dt * 2);
    if (stuck > 0.4 && strafed <= 0) strafed = 0.5;
    strafed -= dt;
    walker.update(dt, { forward, strafe: strafed > 0 ? (Math.floor(stuck / 1.5) % 2 ? -0.9 : 0.9) : 0, run, crouch, jump: false });
  };
  /** Somewhere near you with a way to you, that you cannot see. Boarded up in a house with you if that is where you are: they slipped in before the last board. */
  const turnUp = (you: You) => {
    const a = Math.random() * Math.PI * 2, r = shutOut !== null ? 1.6 + Math.random() * 7 : 12 + Math.random() * (TURNS_UP - 12), p = { x: you.x + Math.cos(a) * r, z: you.z + Math.sin(a) * r };
    if (!o.route.step(p) && !o.route.clear(p, you) && !o.doorTo(p, you)) return;
    const y = ground.heightAt(p.x, p.z), ahead = -(p.x - you.x) * Math.sin(you.yaw) - (p.z - you.z) * Math.cos(you.yaw) > 0.3 * r;
    if (ground.waterDepthAt(p.x, p.z) > 0.5 || (ahead && o.open(you.eye, { x: p.x, y: y + 1.5, z: p.z }))) return;
    trek = false; shutOut = null; stuck = parted = 0; walker.place(p.x, p.z, Math.atan2(p.x - you.x, p.z - you.z)); if (got) { show.says = SAYS; o.back(got); got = null; }
  };
  /** On their way out: the open way that leads furthest from you, and out of your sight if there is one. */
  const outward = (you: You): Pt | null => {
    let best: Pt | null = null, most = -Infinity;
    for (let i = 0; i < 16; i++) for (const r of [9, 4]) { const a = (i / 16) * Math.PI * 2, p = { x: walker.x + Math.cos(a) * r, z: walker.z + Math.sin(a) * r }, d = Math.hypot(p.x - you.x, p.z - you.z) + (Math.max(Math.abs(p.x), Math.abs(p.z)) > 785 ? -99 : 0) + (o.open(you.eye, { x: p.x, y: walker.eyeY, z: p.z }) ? 0 : 12); if (d > most && ground.waterDepthAt(p.x, p.z) < 0.4 && o.route.clear(walker, p)) { most = d; best = p; } }
    return best;
  };
  /** What their hands do right now, and the move that goes with it. */
  const does = (c: NonNullable<typeof chore>): Does => c.does ?? (c.build ? 'hammer' : 'search'), hands = (): Does | null => (chore && chore.on > 0 && mind.swing === null ? does(chore) : null);
  const gesture = () => { const h = hands(); if (!h || !chore) return null; if (h === 'wrench') return { how: h, k: toil(chore.on / BEAT.wrench!), ...(chore.with ? { item: chore.with } : {}) }; const how = h === 'take' || h === 'rummage' ? h : h === 'search' && Math.hypot(chore.at.x - chore.stand.x, chore.at.z - chore.stand.z) <= 0.1 ? 'rummage' as const : null; return how && { how, k: Math.min(1, chore.on / (chore.long ?? LONG[h])) }; };
  const state = (): PlayerState => ({
    x: walker.x, y: walker.y, z: walker.z, yaw: walker.yaw, pitch: 0, speed: walker.speed, grounded: walker.grounded, running: walker.running, crouched: walker.crouched, prone: walker.prone, lean: 0, climbing: null,
    gun: hands() === 'chop' ? (!mind.pack.count('hatchet') && mind.pack.count('fireaxe') ? 'fireaxe' : 'hatchet') : mind.weapon, ammo: 0, aiming: false, reload: null, bash: mind.swing ?? (hands() !== 'wrench' && BEAT[hands() ?? 'search'] ? (chore!.on % BEAT[hands()!]!) / BEAT[hands()!]! : null), shots: 0, down: mind.down !== null, use: hands() === 'search' ? { what: 'search', k: Math.min(1, chore!.on / SEARCH), standing: Math.hypot(chore!.at.x - chore!.stand.x, chore!.at.z - chore!.stand.z) > 0.1 } : tending ? { what: 'search', k: Math.min(1, tending.t / DRESSING), standing: true } : null,
    ...(gesture() ? { deed: gesture()! } : {}), ...(hands() === 'chop' ? { wood: true } : {}),
    ...(rising !== null ? { whole: { move: 'get_up' as const, at: rising } } : rest.shows ? { whole: rest.shows } : {}), ...(sign.for > 0 ? { points: true } : {}),
    ...(mind.swing === null && chore && does(chore) === 'hammer' ? { builds: true } : {}), ...(show.hurt > 0 ? { hurt: true } : {}), ...(show.foes > 0 ? { foes: true } : {}), ...(show.says > 0 ? { talk: 'says' as const } : show.hears > 0 ? { talk: 'hears' as const } : {}),
  });
  const out = (at: Pt | null, yaw: number) => { aboard = false; const p = at ?? o.beside(); if (p) walker.place(p.x, p.z, yaw); };

  return {
    mind, walker, get object() { return figure.object; }, /** Another body for them. */ wear(body: Figure) { body.object.visible = false; figure = body; },
    get aboard() { return aboard; }, get trek() { return trek || away || gone; }, /** Out on a trip, and out of sight. */ get away() { return away || gone; }, /** Somebody plays them: there is no companion in this game. */ leave() { gone = true; mind.met = false; figure.object.visible = false; },
    /** Off to look for supplies. */
    send(trip: Trip) { mind.trip = trip; mind.order = 'follow'; mind.task = null; chore = null; brings = false; leaving = 0; heading = null; },
    /** Turn round now. */
    recall() { if (!mind.trip) return; if (away) mind.trip = cutShort(mind.trip, o.hours()); else mind.trip = null; },
    /** Something to do near here, until there is no more of it. `first`: start with this, or do only this. */
    begin(task: Task, first?: Chore, only = false) { mind.task = task; done.clear(); chore = first ? { ...first, t: 0, on: 0, ...(only ? { only } : {}) } : null; },
    /** Leave what they are at. */
    stop() { mind.task = null; chore = null; },
    /** Stand there, and come back to it. */
    hold(at: Pt) { mind.order = 'wait'; mind.task = null; chore = null; stay = { at: { x: at.x, z: at.z }, goes: gap(at) > 0.8, t: 0 }; if (stay.goes && !o.route.clear(walker, at)) stay.by = goBy(walker, at, (a, b) => o.route.clear(a, b)) ?? undefined; },
    /** Walk up to you: they have something to say. */
    comeUp() { if (!tells && !brings && !mind.task && mind.order === 'follow') tells = { say: () => {}, t: 0 }; },
    /** They say something, for so long (s): they look at you, and their hands talk with them. */
    speaks(seconds: number) { show.says = Math.max(show.says, seconds); },
    /** Sitting or standing by a fire that burns. */ get warm() { return rest.on || o.fires().some((f) => gap(f) < BYFIRE.near); },
    /** Walk up to you with something. */
    bring() { brings = true; }, get brings() { return brings; },
    /** They stand before you and see to your wound. It comes to nothing if you walk off, or if the dead get near. */
    tend(then: () => void) { tending = { t: 0, then }; }, get tending() { return tending !== null; },
    /** They brought this one down: they go through it when it is quiet. */
    killed(what: unknown) { if (!spoils.includes(what)) spoils.push(what); if (spoils.length > 8) spoils.shift(); },
    /** Going through one of those. */
    get robbing() { return !!chore?.own && !chore.build && !chore.then; }, /** What they help you with by themselves. */ get helping() { return chore?.then ? chore.doing ?? 'Helping you' : undefined; }, /** Building what you marked out. */ get building() { return !!chore?.build; },
    /** Where their head is, for looking at them and for the dead. */
    eye,
    /** In the truck with you from the start. */
    board() { aboard = true; trek = false; },
    out(car: Pose) { if (!aboard) return; const p = onCar(car, DOOR.left, DOOR.ahead); out(ground.wallPush?.(p.x, p.z, 0.3, walker.y) || Math.abs(ground.heightAt(p.x, p.z, walker.y + 0.7) - walker.y) > 1.3 ? null : p, car.yaw + Math.PI / 2); o.door(); },
    /** How far off their steps are heard is up to who listens; this is how they move. */
    update(dt: number, you: You, foes: F[], truck: Truck | null) {
      if (gone) { figure.object.visible = false; return; }
      noticed(dt, foes);
      { const f = mind.after ?? (sign.for > 0 ? sign.at : null); figure.regard = f ? { x: f.x, y: ground.heightAt(f.x, f.z) + 1.5, z: f.z } : eyes ? { x: eyes.x, y: walker.eyeY - 0.1, z: eyes.z } : gap(you) < REGARD ? you.eye : null; }
      if (aboard || away || trek || mind.down !== null) { rest.stop(); rising = null; sign.for = 0; }
      if (aboard && truck) { // sitting there
        const p = onCar(truck.car, SEAT.x, SEAT.z); Object.assign(walker, { x: p.x, z: p.z, y: truck.object.position.y, yaw: truck.car.yaw + Math.PI, speed: 0 });
        figure.object.visible = true; figure.sit(truck.object, SEAT, dt); return;
      }
      if (away) {
        figure.object.visible = false; if (mind.trip && o.hours() < mind.trip.back) return;
        got = o.visit(mind.trip?.places ?? 0); mind.trip = null; away = false; trek = true;
      }
      if (trek) {
        figure.object.visible = false;
        if (mind.order === 'wait') { trek = false; return; }
        if (shutOut !== null && ((shutOut += dt) > 6 || gap(you) > 12)) { shutOut = null; if (gap(you) <= 12) { trek = false; parted = -20; return; } } // there is no room for them: back to where they stood
        const d = gap(you) || 1;
        if (d > TURNS_UP) { const k = Math.min(d, TREK * dt) / d; walker.x += (you.x - walker.x) * k; walker.z += (you.z - walker.z) * k; } else if (!truck || truck.speed < 4) turnUp(you);
        return;
      }
      if (mind.task && (truck || (gap(you) > TETHER && mind.task !== 'tend'))) mind.task = null;
      if (mind.order !== 'wait') stay = null; else stay ??= { at: { x: walker.x, z: walker.z }, goes: false, t: 0 };
      if (truck || mind.trip || mind.down !== null) brings = false;
      const busy = !!truck || !!mind.trip || gap(you) > SPOILS || mind.down !== null; if (busy && !mind.task) spoils.length = 0;
      const yard = mind.met && !truck && !mind.trip && gap(you) < YARD && mind.down === null; if (chore?.build && !(yard && o.toBuild(chore.what))) chore = null;
      if (chore?.then && !yard) chore = null;
      if (!mind.task && (!chore?.own || (busy && !chore.build && !chore.then))) chore = null;
      if (!chore && !busy && spoils.length && !mind.after && !foes.some((f) => f.hunts && gap(f) < 9)) { const c = o.body(spoils.shift()); if (c) chore = { ...c, t: 0, on: 0, own: true }; }
      if (!chore && yard && !mind.after && !foes.some((f) => f.hunts && gap(f) < 9)) { const c = o.build(walker); if (c) chore = { ...c, t: 0, on: 0, own: true, build: true }; }
      if (!chore && yard && !mind.task && !mind.after && !brings && !tells && !tending && !you.down && !foes.some((f) => f.hunts && gap(f) < 25) && (looks -= dt) <= 0) { const c = o.helps(walker, done); if (c) chore = { ...c, t: 0, on: 0, own: true }; else looks = LOOKS; }
      if (mind.task && !chore) { const c = o.next(walker, done, mind.task); if (c && c !== 'wait') chore = { ...c, t: 0, on: 0 }; else if (!c) { const t = mind.task; mind.task = null; was.told = told(); if (mind.order === 'follow' && gap(you) > 3.2) tells = { say: () => o.searched(t), t: 0 }; else { show.says = SAYS; o.searched(t); } } }
      // to you with what they have, and back to where you told them to stand
      if (tells && ((tells.t += dt) > 12 || mind.task || truck)) { const { say } = tells; tells = null; if (!mind.task) say(); }
      const comes = (brings || tells !== null) && !chore && !mind.task && !mind.after && !foes.some((f) => f.hunts && gap(f) < 7);
      if (stay && !chore && !comes && !mind.after && !rest.on && !stay.goes && gap(stay.at) > STRAYS) { stay.goes = true; stay.t = 0; stay.by = o.route.clear(walker, stay.at) ? undefined : goBy(walker, stay.at, (a, b) => o.route.clear(a, b)) ?? undefined; }
      if (stay?.goes && !chore && !mind.after && (stay.t += dt) > 25) { stay.at = { x: walker.x, z: walker.z }; stay.goes = false; } // no way there
      if (mind.trip) { if ((leaving % 1.5) + dt >= 1.5 || !heading) heading = outward(you) ?? heading; leaving += dt; }
      const job = mind.trip ? heading && { ...heading, reach: 0.5, at: heading } : chore && chore.by ? { ...chore.by, reach: 0.45, at: chore.at } : chore ? { ...chore.stand, reach: chore.reach, at: chore.at } : comes ? { x: you.x, z: you.z, reach: 1.7, at: you } : stay?.goes ? { ...(stay.by ?? stay.at), reach: 0.5, at: stay.by ?? stay.at } : null;
      const d = gap(you), act = mind.think(dt, { me: walker, you: { x: you.x, z: you.z, yaw: you.yaw, speed: you.speed, running: you.running, crouched: you.crouched > 0.5, down: you.down, tracks: you.tracks }, foes, clear: (f) => o.route.clear(walker, f), job, free: (p) => ground.waterDepthAt(p.x, p.z) < 0.4 && !o.taken(p) && o.route.clear(walker, p), settled: o.fires().some((f) => gap(f) < BYFIRE.near) });
      if (show.says + show.hears > 0 && !act.to && !act.work && !mind.after && !you.down && d < REGARD) { act.eyes = null; act.face = you; } // while you two talk they look at you
      if (act.pace !== undefined && act.pace < 0.5 && stuck > 0.9) mind.enough();
      eyes = act.eyes ?? null;
      if (tending) {
        if (truck || mind.trip || mind.down !== null || mind.after || you.down || d > KEEPS_STILL || foes.some((f) => f.hunts && gap(f) < 5)) tending = null;
        else { act.to = null; act.face = you; act.eyes = null; if ((tending.t += dt) >= DRESSING) { const { then } = tending; tending = null; then(); } }
      }
      if (act.work && !chore) { if (comes) { show.says = SAYS; if (tells) { const { say } = tells; tells = null; say(); } if (brings) { brings = false; o.hands(); } } else if (stay?.by) stay.by = undefined; else if (stay) stay.goes = false; }
      if (mind.down === null && !wasUp) { show.says = SAYS; o.up(); if (figure.object.visible) { rising = 0; walker.yaw = figure.lies; } }
      wasUp = mind.down === null;
      if (chore?.build) {
        const c = chore, was = c.on; if (act.work && c.by) c.by = undefined; else if (act.work) { c.on += dt; if (Math.floor(c.on / BLOW) > Math.floor(was / BLOW)) o.knock(); if (c.on >= RAISE) { chore = null; o.built(c.what); } } else if (!mind.after && (c.t += dt) > 7) { if (gap(c.at) < 9) { c.stand = { x: walker.x, z: walker.z }; c.by = undefined; c.t = 0; } else { chore = null; o.skip(c.what); } } // near enough to reach it from there
      } else if (chore) {
        const c = chore, beat = BEAT[does(c)], was = c.on;
        if (act.work && c.by) c.by = undefined; else if (act.work) { c.on += dt; if (beat && Math.floor(c.on / beat) > Math.floor(was / beat)) { if (does(c) === 'chop') o.chop(); else o.knock(does(c) === 'wrench'); } if (c.on >= (c.long ?? LONG[does(c)])) { done.add(c.what); chore = null; const { task } = mind; if (c.only) mind.task = null; if (c.then) c.then(); else o.search(c, task); } } else { chore.on = 0; if (!mind.after && (chore.t += dt) > 12) { done.add(chore.what); chore = null; } } // no way to it after all
      }
      if (rising !== null) { // on their feet again, but not at once
        walker.speed = 0; rising += dt * (foes.some((f) => f.hunts && gap(f) < 6) ? 3.4 : 2); if (rising > 5.6) rising = null;
        if (figure.object.visible = d < DRAWN) figure.update(state(), dt); return;
      }
      if (wasUp) {
        // nothing to do: sit down by the fire, or show you what is out there
        const danger = foes.some((f) => f.hunts && gap(f) < 25), idle = !act.to && !act.hit && !job && !mind.after && !truck && !mind.trip && mind.swing === null && !you.down && you.speed < 0.3 && d < 9, fire = idle && !danger && (mind.order === 'wait' || mind.stance === 'close' || mind.stance === 'easy') ? o.fires().find((f) => gap(f) < BYFIRE.near) : undefined, seat = fire && seatBy(fire, walker), off = seat ? gap(seat) : 0;
        const turned = fire ? Math.cos(walker.yaw - Math.atan2(walker.x - fire.x, walker.z - fire.z)) > 0.97 : false, near = !!seat && off < 0.3;
        rest.update(dt, !!fire, near && turned && walker.speed < 0.2 && !o.taken(walker), danger || mind.after !== null || d > 9);
        if (rest.on) { walker.speed = 0; sign.for = 0; if (figure.object.visible = d < DRAWN) figure.update(state(), dt); return; }
        if (seat && rest.ready) { if (!near && !o.taken(seat) && o.route.clear(walker, seat)) act.to = seat; act.face = fire!; }
        sign.wait -= dt; sign.for = idle && !danger && sign.at ? Math.max(0, sign.for - dt) : 0;
        if (sign.for > 0) act.face = sign.at; else if (idle && !rest.ready && sign.wait <= 0) { sign.wait = 1; const f = mind.met ? worthPointing(walker, foes, told_, (f) => o.open(eye(), { x: f.x, y: ground.heightAt(f.x, f.z) + 1.4, z: f.z })) : null; if (f) { told_.add(f); o.points(f); sign.at = f; sign.for = POINT.long; sign.wait = POINT.again; } }
        let to = act.to, riding = false;
        if (truck && !mind.trip && mind.order === 'follow' && !mind.after && mind.swing === null) { // you are at the wheel
          const door = onCar(truck.car, DOOR.left, DOOR.ahead); riding = true;
          if (truck.still && gap(door) < DOORWAY) { aboard = true; stuck = 0; o.door(); return; }
          to = d < 11 ? toDoor(truck.car, walker) : you;
        }
        // the wall of a house between you is not beside you: in by a door, or before the last board went up
        parted = !job && !mind.after && !truck && !mind.trip && mind.order === 'follow' && !you.down && d < 9 && Math.abs(you.eye.y - walker.eyeY) < 1.3 && !o.route.clear(walker, you) && !o.route.step(walker) ? parted + dt : Math.min(0, parted + dt);
        if (parted > 1) { to = you; const inView = -(walker.x - you.x) * Math.sin(you.yaw) - (walker.z - you.z) * Math.cos(you.yaw) > 0.3 * d; if (parted > 2.5 && !o.doorTo(walker, you) && !(inView && o.open(you.eye, eye()))) { trek = true; shutOut = 0; figure.object.visible = false; return; } }
        if (to && (!job || comes) && !(riding && d < 11) && !o.route.clear(walker, to) && !mind.after) {
          const step = o.route.step(walker), way = step ? null : o.doorTo(walker, to);
          if (way && gap(way.at) < 0.45 && way.swing(true)) behind = way;
          to = step ?? way?.at ?? to;
        }
        // and they shut it again, once you are both through
        if (behind) { const through = behind.side(walker) < -0.5; if (through && behind.side(you) < -0.5 && behind.swing(false)) behind = null; else if (gap(behind.at) > 5) behind = null; }
        go(dt, to, act.face, act.run || (riding && d > 4), act.crouch && !riding, to === act.to ? act.pace : 1, !mind.after && !danger && !riding && !job && act.pace !== undefined);
        if (act.hit) o.hit(act.hit, walker);
        if (act.used) o.used(act.used);
        if (mind.swing !== null && !swinging) o.swing();
        swinging = mind.swing !== null;
        // too far behind, or no way through: they come round by a way you do not see
        if (mind.trip && wasUp && !mind.after) {
          const ahead = -(walker.x - you.x) * Math.sin(you.yaw) - (walker.z - you.z) * Math.cos(you.yaw) > 0.3 * d;
          if ((d > 12 && (!ahead || !o.open(you.eye, eye()))) || d > 60 || leaving > 25) { away = true; stuck = 0; figure.object.visible = false; }
          else if (figure.object.visible = d < DRAWN) figure.update(state(), dt);
          return;
        }
        if (!job && mind.order === 'follow' && !you.down && (d > LOST || stuck > 5) && !(d < 60 && o.open(you.eye, eye()))) { trek = true; stuck = 0; figure.object.visible = false; return; }
      } else walker.speed = 0;
      figure.object.visible = d < DRAWN;
      if (figure.object.visible) figure.update(state(), dt);
    },
    keep(): Kept { return { x: walker.x, z: walker.z, yaw: walker.yaw, health: Math.max(1, mind.health), order: mind.order, manner: mind.manner, met: mind.met, pack: mind.pack.stacks.map((s) => ({ ...s })), weapon: mind.weapon, trip: mind.trip, ...(mind.missed ? { missed: mind.missed } : {}), ...(mind.stance !== 'easy' ? { stance: mind.stance } : {}), ...(mind.talks !== 'some' ? { talks: mind.talks } : {}), ...(Object.keys(mind.said).length ? { said: mind.said } : {}), ...(Object.keys(mind.lived().sums).length ? { lived: mind.lived() } : {}) }; },
  };
}
export type Friend<F extends Foe> = ReturnType<typeof createFriend<F>>;
