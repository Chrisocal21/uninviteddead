/** The stragglers in town: their bodies, where they turn up, and how they move. The models and moves are Chris's, made with Meshy. */
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { letGo } from '../body/fall';
import { Mover, loadMoves } from '../body/mover';
import type { Ragdoll } from '../body/ragdoll';
import { Rig, type Joint } from '../body/rig';
import type { Vec } from '../gun/cast';
import type { Pt } from '../land/valley/types';
import { Pockets, type Life, type Stack } from '../loot/loot';
import { BODY, WALK, Walker, type Ground } from '../player/walker';
import { SHADOW, gait, lurch, posing, roundOf, styleFrom, type Foot, type Style } from './gait';
import { CLOSE, LANDS, OVER, TOPPLES, beating, climbing, depth, free, gapAt, hasGap, nextBlow, place as spotAt, type Blow as Hitting } from './breakin';
import { HEADSHOT, Mind, ball, canSee, struck } from './mind';
import type { Route } from './route';
import { OWNERS, type Sight, type Stand, type State } from './share';
import type { DeadMsg, Hit, Lain } from '../net/msg';
import { MOST } from '../life/needs';
import { along } from '../world/plots';
import { BANG, BEAT, CLIMB, choose, gapes, stand, type Breach } from '../world/ways';
import { remembered } from './under';

/** The bodies, and how tall each is (m), give or take a twentieth. All have the same bones, so every move fits every one: see `tools/zombie/fit.py`. */
export const BODIES = { walker: 1.78, walker2: 1.78, walker3: 1.8, walker4: 1.66 };
/** Who somebody who looks like that could have been: the plaid shirt, the older man in the work shirt, the painted skull, and the woman in blue. It decides what they have on them. */
export const WHO: Record<keyof typeof BODIES, Partial<Record<Life, number>>> = {
  walker: { hunter: 4, hiker: 3, neighbor: 3 }, walker2: { worker: 6, neighbor: 2.5, hunter: 1.5 }, walker3: { partygoer: 1 }, walker4: { nurse: 4, neighbor: 4, hiker: 2 },
};
/** How near and far from you they turn up (m). */
const FROM = 45, TO = 105;
/** Further than this from you, one is taken away and turns up somewhere else (m). The dead lie this long (s), and one that nobody has searched stays until its place is needed, or this long. */
const GONE = 150, LIE = 40, KEEP = 300;
/** The moves. The shamble's legs, back and arms are worked out in `gait.ts`; its clip only keeps the rest from being stiff. The run has the speed it was made for (m/s). */
const PACES = { Idle: 0, Zombie_Walk: 0.78, Zombie_Run: 4.6, Breath: 0, Feed: 0 };
const ONCE = { Attack: 1, Hit: 1.1 }; // how fast they play
type Loop = keyof typeof PACES; type Once = keyof typeof ONCE; type Move = Loop | Once;
const LOOPS = Object.keys(PACES) as Loop[], MOVES = [...LOOPS, ...(Object.keys(ONCE) as Once[])];
/** The names the moves have in `moves.glb`. */
export const CLIPS: readonly string[] = MOVES.filter((n) => n !== 'Feed'); // that one comes from the shared moves
/** How many of them stop to catch their breath when they stand about, as if they still had any: a habit left over. */
const WINDED = 0.45;
/** By day one gives up on a house after this long at it (s). */
const TIRES = 40;
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
const LEGS: Joint[] = ['LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'], ARMS: Joint[] = ['LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'];
/** One that fell here, but is still up where the thinking is done, gets up again after this long (s). What you did to one shows at once for this long (s), whatever is heard about it. */
const DOUBT = 1.5, FELT = 0.5;
/** What a bullet or a blow does to a body: where, which way (one metre long), and how hard (m/s). */
export type Blow = { at: Vec; d: Vec; push: number };

type One = {
  /** Which of all those who ever had this body. It also says how it walks. */ g: number; /** For how long still what you did to it shows (s), and when it fell. */ felt: number; fell: number;
  mind: Mind; walker: Walker; object: THREE.Object3D; mixer: THREE.AnimationMixer; moves: Record<Move, THREE.AnimationAction>; /** How much of each move shows. */ mix: Record<Move, number>; rig: Rig; /** A foot when flat: how high the ankle is (m), and how the foot falls from it to the toes. */ sole: { ankle: number; fall: number }; mesh: THREE.Mesh;
  head: THREE.Vector3; sees: boolean; look: number; here: boolean; reach: number; pace: number; /** Rounds of its feet so far. */ round: number; style: Style; doll: Ragdoll | null; /** What it has on it, once dead and until searched. */ holds: Stack[] | null; /** Who it could have been, and who it was, once dead. */ like: Partial<Record<Life, number>>; life: Life; stuck: number; groan: number; /** Seconds of being pushed back still to go, and by whom. */ shoved: number; by: Pt; /** Whom it is after: your companion, or you. */ mate: boolean;
  /** The door or window it is at, from outside or in, and for how long (s). `beat`: since its last blow, or -1 while it is not hitting. `shun`: one it could not get to. */
  job: { way: Breach; out: boolean; time: number; from: object | null; to: object | null } | null; beat: number; shun: string; /** The way it knows round to that, and for how long still (s). */ road: { to: Pt; ps: Pt[]; age: number } | null;
  /** Climbing through a window: from where to where, and how far on (s). `back`: pushed, and falling out again. */ climb: { way: Breach; a: Pt; b: Pt; y0: number; y1: number; sill: number; t: number; back: boolean } | null;
  /** How it hits just now, how far off that is, how high (m), and how much of it shows, 0 to 1. */ blow: { how: Hitting; far: number; high: number; on: number };
  /** Going round something it walked into: which way, and for how long still (s). */ veer: number; veers: number;
  /** Seconds since its body was last put in place, and whether it could be seen then. */ lag: number; shown: boolean;
  /** Is it one that catches its breath, and for how long it has been at it (s); under 0, how long it stands first. */ winded: boolean; breath: number;
};
export type You = { x: number; z: number; y: number; eye: Vec; facing: Vec; /** How far off your steps are heard (m). */ loud: number; down: boolean };
/** What the other player has to know. */
export type Told = Omit<Hit, 'id'> | Omit<Lain, 'id'>;
export type HordeOptions = {
  /** How many bodies there are, if not the usual number. */ size?: number; /** The way to the other player. */ theirRoute?: Route; tell?(m: Told): void;
  ground(body: () => Walker): Ground; /** What the fallen lie on. */ under: Ground; route: Route;
  /** May one turn up here: near buildings, on open ground? */
  fits(x: number, z: number): boolean;
  /** Is there nothing between these two? */
  open(a: Vec, b: Vec): boolean;
  /** 0 to 1: how badly the player needs rounds. */
  short(): number; /** How often they have anything on them, against usual. */ plenty(): number;
  /** How many are about at this hour, and how many of those run (0 to 1). */
  many(): number; runners(): number;
  /** The building or the room of a base this one is in, if any; and the ways from one to another, null being the open. */
  house(p: Vec): object | null; ways(from: object | null, to: object | null): { way: Breach; out: boolean; more: number }[];
  /** The way round one of the town's buildings to a spot outside it. */
  round(w: Breach, from: Pt, to: Pt): Pt;
  /** In the same room but a floor above it, with no stairs: what holds that floor up. */
  props(room: object): { way: Breach; out: boolean; more: number }[];
  /** The stairs to take after somebody on another floor. */
  stairs(from: Vec, to: Vec): Pt | null;
  /** One of them hits it. */
  bang(w: Breach, at: Vec): void;
  /** They will not let go of you: a big night. How many of those are still to come. */
  raid(): boolean; came(n: number): void; /** So many of them are out of reach, not dead. */ lost(n: number): void; dark(): boolean;
  /** Could the camera see something as big as a body here? */ seen(x: number, y: number, z: number): boolean;
  /** The nearest dead animal, if any is about. */ meal?(at: Pt): Pt | null;
  bitten(from: Pt, /** It was your companion. */ mate: boolean): void; groan(at: Pt): void;
};

export async function createHorde(o: HordeOptions) {
  const file = (n: string) => new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/zombies/${n}.glb`), [moves, ...bodies] = await Promise.all(['moves', ...Object.keys(BODIES)].map(file)), talls = Object.values(BODIES);
  const object = new THREE.Group(), all: One[] = [], turn = new THREE.Quaternion(), frame = new THREE.Quaternion(), whole = new THREE.Quaternion();
  object.name = 'zombies';
  const eats = new Mover(clone(bodies[0].scene), await loadMoves()).clip('Feed', 'feed');
  const clip = (n: string) => { if (n === 'Feed') return eats; const c = moves.animations.find((a) => a.name === n); if (!c) throw new Error(`no zombie move called ${n}`); return c; };
  // washed out and dirtied a little differently, so they are not all the same four people
  const skins = bodies.map((b) => b.scene.getObjectByProperty('isSkinnedMesh', true) as THREE.SkinnedMesh);
  /** What makes each body as tall as it should be: they were not all made to one measure. */
  const sizes = skins.map(({ geometry: g }, i) => { g.computeBoundingBox(); return talls[i] / (g.boundingBox!.max.y - g.boundingBox!.min.y); });
  const looks = skins.map((k) => { const made = k.material as THREE.MeshStandardMaterial; return ['#cfd0c4', '#b9b3a2', '#a9b3ae', '#c4ae9c'].map((c) => { const m = made.clone(); m.color.set(c); return m; }); });
  const more = (i: number) => {
    const kind = i % bodies.length, body = clone(bodies[kind].scene), holder = new THREE.Group(), mixer = new THREE.AnimationMixer(body), mesh = body.getObjectByProperty('isSkinnedMesh', true) as THREE.Mesh, rnd = Math.random;
    body.scale.setScalar(sizes[kind] * (0.95 + 0.1 * rnd())); body.rotation.y = Math.PI; // the model faces the other way from a walker
    mesh.material = looks[kind][Math.floor(i / bodies.length) % 4]; mesh.frustumCulled = false; mesh.receiveShadow = true;
    holder.add(body); holder.visible = false; object.add(holder);
    const play = Object.fromEntries(MOVES.map((n) => { const a = mixer.clipAction(clip(n)).play(); a.setEffectiveWeight(n === 'Idle' ? 1 : 0); if (n in ONCE) a.timeScale = 0; else a.time = rnd() * a.getClip().duration; return [n, a]; })) as One['moves'];
    const mix = Object.fromEntries(MOVES.map((n) => [n, n === 'Idle' ? 1 : 0])) as One['mix'];
    const rig = new Rig(body), f = new THREE.Vector3(), b = new THREE.Vector3();
    body.updateMatrixWorld(true); rig.at('LeftFoot', f); rig.at('LeftToeBase', b); // as it was made: standing flat
    const sole = { ankle: f.y, fall: (f.y - b.y) / Math.hypot(f.x - b.x, f.z - b.z) };
    const one: One = { mind: new Mind('walker', rnd), walker: null as never, object: holder, mixer, moves: play, mix, rig, sole, mesh, head: new THREE.Vector3(), sees: false, look: rnd() * 0.3, here: false, reach: 0, pace: 0, round: rnd(), g: 0, felt: 0, fell: 0, style: styleFrom(0), doll: null, holds: null, like: Object.values(WHO)[kind], life: 'neighbor', stuck: 0, groan: 3 + rnd() * 15, shoved: 0, by: { x: 0, z: 0 }, mate: false, job: null, beat: -1, shun: '', road: null, climb: null, blow: { how: 'left', far: 0.5, high: 1.3, on: 0 }, veer: 0, veers: 1, lag: 0, shown: false, winded: false, breath: 0 };
    one.walker = new Walker(o.ground(() => one.walker));
    all.push(one);
  };
  for (let i = 0; i < (o.size ?? MOST); i++) more(i);
  /** Two players here: the other one is somebody the dead turn up around as well. `follows`: their computer thinks for them, and this one only shows them. `now_`: seconds so far. */
  let shared = false, follows = false, now_ = 0; const lain = new Map<number, Omit<Lain, 'id'>>();

  /** Turn a bone about one of the body's own axes: x tips forward, z tips sideways. */
  const bend = (one: One, b: Joint, axis: THREE.Vector3, angle: number) => {
    if (Math.abs(angle) < 1e-3) return;
    const bone = one.rig.bones[b];
    bone.parent!.getWorldQuaternion(frame).invert().multiply(whole); // the body's axes, as the bone's parent sees them
    turn.setFromAxisAngle(axis, angle);
    bone.quaternion.premultiply(turn.premultiply(frame).multiply(frame.invert()));
  };

  const next = (g: number) => { const n = Math.floor(Math.random() * OWNERS); return n === g ? (n + 1) % OWNERS : n; };
  const place = (one: One, x: number, z: number, g = next(one.g)) => {
    one.mind = new Mind(Math.random() < o.runners() ? 'jogger' : 'walker', Math.random);
    one.walker.place(x, z, Math.random() * Math.PI * 2);
    one.rig.back(); one.doll = null; one.holds = null; one.g = g; one.felt = 0; one.style = styleFrom(g);
    one.here = one.object.visible = true; one.sees = one.mate = false; one.job = one.climb = one.road = null; one.shun = ''; one.beat = -1; one.blow.on = 0; one.lag = 0; one.shown = false; one.winded = Math.random() < WINDED; one.breath = -Math.random() * 3; one.veer = 0; one.reach = one.pace = one.stuck = 0; one.object.rotation.set(0, 0, 0, 'YXZ'); for (const n of MOVES) one.mix[n] = n === 'Idle' ? 1 : 0;
  };
  /** Try one spot for one that is missing: never where you could see it appear. */
  /** A place for one more. If none is free, the one that has lain there longest goes, the searched ones first, and none right beside you. */
  const place_ = (you: Pt, other: Pt | null = null): One | undefined => all.find((k) => !k.here) ?? all.filter((k) => k.mind.state === 'dead' && k.mind.time > LIE && Math.hypot(k.walker.x - you.x, k.walker.z - you.z) > 12 && (!other || Math.hypot(k.walker.x - other.x, k.walker.z - other.z) > 12)).sort((a, b) => Number(!!a.holds) - Number(!!b.holds) || b.mind.time - a.mind.time)[0];
  /** The two players are so far apart that each has the dead around them. */
  const split = (a: Pt, b: Pt | null) => b !== null && Math.hypot(a.x - b.x, a.z - b.z) > GONE;
  const inView = (p: You, x: number, y: number, z: number, r: number) => (x - p.x) * p.facing.x + (z - p.z) * p.facing.z > 0.4 * r && o.open(p.eye, { x, y: y + 1.6, z });
  /** `other`: the other player, who must not see it appear either. */
  const arrive = (you: You, near: number, other: You | null = null) => {
    const apart = split(you, other); if (all.filter((k) => k.here && k.mind.state !== 'dead' && (!apart || Math.hypot(k.walker.x - you.x, k.walker.z - you.z) < GONE)).length >= o.many()) return;
    const one = place_(you, other); if (!one) return;
    const a = Math.random() * Math.PI * 2, r = near + Math.random() * (TO - near), x = you.x + Math.cos(a) * r, z = you.z + Math.sin(a) * r;
    if (!o.fits(x, z)) return;
    const y = one.walker['ground'].heightAt(x, z), far = other ? Math.hypot(x - other.x, z - other.z) : Infinity;
    if (inView(you, x, y, z, r) || far < near || (far < TO && inView(other!, x, y, z, far))) return;
    place(one, x, z);
    if (o.raid()) { one.mind.hold(you); o.came(1); }
  };

  const v = new THREE.Vector3(), aim = new THREE.Vector3(), fore = new THREE.Vector3(), left = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  /** How far each foot is to the side (m). */
  const APART = 0.1;
  /** A direction in the body's own terms: to its left, up, and ahead. */
  const own = (out: THREE.Vector3, l: number, u: number, a: number) => out.copy(left).multiplyScalar(l).addScaledVector(UP, u).addScaledVector(fore, a).normalize();
  const step = (one: One, side: 1 | -1, f: Foot, lame: boolean) => {
    const { rig, walker: w, style, sole } = one, S = side > 0 ? 'Left' : 'Right', out = lame ? 0.35 + 0.25 * style.drag : 0.12;
    // where the ankle goes: over the ground that is really there
    aim.set(w.x, 0, w.z).addScaledVector(left, side * (APART + (lame ? 0.03 : 0))).addScaledVector(fore, f.ahead);
    const ground = Math.max(w.y - 0.3, Math.min(w.y + 0.3, w['ground'].heightAt(aim.x, aim.z, w.y + 0.3)));
    aim.y = ground + sole.ankle + f.up + Math.sin(f.tip) * 0.13;
    rig.reach(`${S}UpLeg`, `${S}Leg`, `${S}Foot`, aim, v.copy(fore).addScaledVector(left, side * out * 0.6));
    rig.point(`${S}Foot`, `${S}ToeBase`, own(v, side * out, -sole.fall - Math.sin(f.tip) * 1.1, Math.cos(f.tip)));
  };

  const spot = new THREE.Vector3(), elbow = new THREE.Vector3();
  /** Its fists, its shoulder or one arm through the gap. */
  const hammer = (one: One) => {
    const { rig, walker: w, blow } = one, p = beating(blow.how, Math.max(0, one.beat), blow.far, blow.high), on = blow.on;
    one.object.position.addScaledVector(fore, p.surge * on); one.object.updateMatrixWorld(true);
    bend(one, 'Spine', X, p.lean * 0.6 * on); bend(one, 'Spine', UP, p.twist * 0.5 * on); bend(one, 'Spine1', UP, p.twist * 0.5 * on); bend(one, 'Spine2', X, p.lean * 0.4 * on);
    one.object.updateMatrixWorld(true);
    for (const [S, k, h] of [['Left', 1, p.left], ['Right', -1, p.right]] as const) {
      spot.set(w.x, w.y + h.u, w.z).addScaledVector(left, h.l).addScaledVector(fore, h.a - 0.09); // the wrist, a hand short of the wood
      rig.reach(`${S}Arm`, `${S}ForeArm`, `${S}Hand`, spot, elbow.copy(left).multiplyScalar(k).addScaledVector(UP, -0.5));
      rig.point(`${S}Hand`, `${S}HandMiddle4`, own(v, 0, blow.how === 'grab' ? -0.1 : 0.75, 0.7));
    }
    rig.only(ARMS, on);
  };
  /** Over the sill on its belly, hands down first, the bad leg last. */
  const drag = (one: One) => {
    const { rig, style, mind } = one, c = one.climb!, k = Math.min(1, c.t / CLIMB), p = climbing(k, c.y0, c.sill, c.y1), mx = (c.a.x + c.b.x) / 2, mz = (c.a.z + c.b.z) / 2, on = Math.min(1, k / 0.1), jerk = mind.state === 'reel' ? 0.3 * Math.sin(Math.min(1, mind.time / 0.4) * Math.PI) : 0;
    const to = (at: { x: number; y: number }, side: number) => spot.set(mx, at.y, mz).addScaledVector(fore, at.x).addScaledVector(left, side);
    bend(one, 'Hips', X, (p.pitch * 0.8 - jerk) * on); one.object.updateMatrixWorld(true);
    const hips = rig.bones.Hips; v.setFromMatrixPosition(hips.matrixWorld).lerp(to(p.hips, 0), on); hips.position.copy(hips.parent!.worldToLocal(v)); one.object.updateMatrixWorld(true);
    bend(one, 'Spine1', X, (p.pitch * 0.2 - jerk) * on); bend(one, 'Neck', X, -p.pitch * 0.32 * on); bend(one, 'Head', X, -p.pitch * 0.25 * on); one.object.updateMatrixWorld(true);
    for (const [S, side] of [['Left', 1], ['Right', -1]] as const) {
      const bad = side === style.bad; to(bad ? p.drag : p.lead, side * 0.12); spot.y += one.sole.ankle;
      rig.reach(`${S}UpLeg`, `${S}Leg`, `${S}Foot`, spot, elbow.copy(fore).multiplyScalar(Math.max(0.1, 1 - p.pitch * 0.4)).addScaledVector(UP, -p.pitch * 0.6).addScaledVector(left, side * 0.35));
      rig.point(`${S}Foot`, `${S}ToeBase`, own(v, side * 0.15, p.pitch > 1.2 ? -0.8 : -one.sole.fall, p.pitch > 1.2 ? -0.35 : 1));
      to(p.hands, side * 0.2); spot.y += 0.04;
      rig.reach(`${S}Arm`, `${S}ForeArm`, `${S}Hand`, spot, elbow.copy(left).multiplyScalar(side).addScaledVector(UP, 0.4));
      rig.point(`${S}Hand`, `${S}HandMiddle4`, own(v, 0, -0.25, 1));
    }
    rig.only(LEGS, on); rig.only(ARMS, on);
  };

  const pose = (one: One, dt: number) => {
    const { mind, walker: w, rig, style, mix } = one, turned = one.object;
    if (one.doll) { // nobody in there now
      if (!one.doll.still) { one.doll.update(dt); turned.updateMatrixWorld(true); rig.drape(); }
      turned.position.y = w.y - Math.max(0, mind.time - (one.holds ? KEEP : LIE) + 4) * 0.12;
      return;
    }
    const ease = 1 - Math.exp(-dt * 6);
    one.pace += (w.speed - one.pace) * ease;
    one.reach += ((mind.state === 'hunt' ? 1 : 0) - one.reach) * (1 - Math.exp(-dt * 2.5));
    const round = roundOf(style, one.pace);
    one.round += (w.speed * dt) / round;
    // the move that fits, and a quick blend over to it
    const once: Once | null = mind.state === 'strike' ? 'Attack' : mind.state === 'reel' ? 'Hit' : null;
    const about = one.winded && !mind.feeds && mind.state === 'wander' && one.pace < 0.12;
    one.breath = about ? one.breath + dt : -0.5 - Math.random() * 2;
    const now: Move = once ?? (mind.feeds ? 'Feed' : one.breath > 0 ? 'Breath' : one.pace < 0.12 ? 'Idle' : one.pace < 2.5 ? 'Zombie_Walk' : 'Zombie_Run'), swap = 1 - Math.exp(-dt * (once ? 16 : now === 'Breath' || now === 'Feed' || (now === 'Idle' && mix.Breath + mix.Feed > 0.05) ? 2.5 : 7)); // down onto its knees, and up again, in its own time
    let sum = 0;
    for (const n of MOVES) { mix[n] += ((n === now ? 1 : 0) - mix[n]) * swap; if (n !== now && mix[n] < 0.004) mix[n] = 0; sum += mix[n]; } // one that no longer shows is not worked out at all
    for (const n of MOVES) { mix[n] /= sum; one.moves[n].setEffectiveWeight(mix[n]); }
    one.moves.Idle.timeScale = 0.6; one.moves.Breath.timeScale = 0.7; one.moves.Zombie_Walk.timeScale = 0.5; one.moves.Zombie_Run.timeScale = Math.min(1.5, one.pace / PACES.Zombie_Run);
    if (once) one.moves[once].time = Math.min(one.moves[once].getClip().duration - 1e-3, mind.time * ONCE[once]);
    rig.back(); one.mixer.update(dt); rig.keep();
    turned.position.set(w.x, w.y, w.z); turned.rotation.y = w.yaw;
    turned.updateWorldMatrix(true, true);
    turned.children[0].getWorldQuaternion(whole);
    fore.set(0, 0, 1).applyQuaternion(whole); left.set(1, 0, 0).applyQuaternion(whole);
    const walking = mix.Zombie_Walk, running = mix.Zombie_Run, loose = mix.Idle + walking + running, t = performance.now() / 1000 + style.step * 90, g = gait(one.round, round, style), slow = Math.sin(t * 0.9), after = one.reach;
    // the back: bent over, thrown about by the bad leg
    const over = style.hunch * (0.75 * mix.Idle + walking + 0.7 * running + 0.35 * mix.Attack), roll = -style.bad * (g.roll * walking + (0.07 + 0.03 * slow) * mix.Idle);
    bend(one, 'Spine', X, over * 0.45 + g.pitch * walking); bend(one, 'Spine', Z, roll); bend(one, 'Spine1', X, over * 0.3); bend(one, 'Spine2', X, over * 0.3); bend(one, 'Spine2', Z, -roll * 0.5);
    // the head hangs, until there is something to look at; then it comes up and leads
    bend(one, 'Neck', X, (0.3 * (1 - after) - over * 0.55 * after + 0.05 * slow) * loose); bend(one, 'Head', X, (0.22 * (1 - after) - over * 0.3 * after - g.pitch * 0.6 * walking) * loose);
    bend(one, 'Neck', Z, style.loll * 0.45 * loose); bend(one, 'Head', Z, (style.loll * (0.7 + 0.2 * slow) + g.roll * 0.6 * walking) * loose);
    // the hips sink onto the bad leg
    const hips = rig.bones.Hips;
    v.setFromMatrixPosition(hips.matrixWorld).addScaledVector(UP, -g.drop * walking).addScaledVector(left, -style.bad * g.over * walking);
    hips.position.copy(hips.parent!.worldToLocal(v));
    turned.updateMatrixWorld(true);
    if (walking > 0.02) { step(one, style.bad === 1 ? 1 : -1, g.bad, true); step(one, style.bad === 1 ? -1 : 1, g.good, false); rig.only(LEGS, walking); }
    // arms: dead weight, swinging late, with one or both coming up when it is after you
    if (loose > 0.02) {
      const swing = Math.sin((one.round - 0.2) * Math.PI * 2) * (0.1 * walking + 0.35 * running);
      ([['Left', 1], ['Right', -1]] as const).forEach(([S, k], i) => {
        const up = after * style.arms[i], mine = swing * k + 0.03 * Math.sin(t * (1.3 + 0.3 * i));
        rig.point(`${S}Arm`, `${S}ForeArm`, own(v, k * (0.24 - 0.1 * up), -1 + 1.0 * up, 0.12 + mine + 1.1 * up));
        rig.point(`${S}ForeArm`, `${S}Hand`, own(v, k * (0.06 - 0.12 * up), -1 + 1.12 * up, 0.3 + mine * 1.4 + 0.9 * up));
        rig.point(`${S}Hand`, `${S}HandMiddle4`, own(v, k * 0.02, -1 + 0.35 * up, 0.25 + 0.5 * up)); // limp at the wrist
      });
      rig.only(ARMS, loose * (1 - 0.25 * running));
    }
    if (one.climb) drag(one); else { one.blow.on += ((one.beat >= 0 ? 1 : 0) - one.blow.on) * (1 - Math.exp(-dt * 9)); if (one.blow.on > 0.02) hammer(one); }
    turned.updateMatrixWorld(true);
    rig.at('Head', one.head); one.head.y += 0.07; one.head.addScaledVector(fore, 0.03);
  };

  let frame_ = 0; const under = remembered(o.house);
  /** Puts its body in place, as often as anybody could tell. Where it stands and its head are right every frame, so it can always be hit. */
  const show = (one: One, dt: number, d: number) => {
    const { walker: w, object: body } = one, seen = o.seen(w.x, w.y + 1, w.z), every = one.doll || one.climb || (seen && (!one.shown || one.beat >= 0 || one.blow.on > 0.02)) ? 1 : posing(d, seen);
    one.lag += dt; one.shown = seen; one.mesh.castShadow = d < SHADOW; one.mesh.visible = (seen || d < SHADOW) && d < GONE;
    if ((frame_ + all.indexOf(one)) % every === 0) { pose(one, one.lag); one.lag = 0; return; }
    one.head.x += w.x - body.position.x; one.head.y += w.y - body.position.y; one.head.z += w.z - body.position.z; body.position.set(w.x, w.y, w.z); body.rotation.y = w.yaw;
  };
  const over_ = {}, b_ = (_: Breach, b: Pt) => o.under.heightAt(b.x, b.z);
  /** Round whatever is in the way to stand before it: a way found on the map of open spots, asked for again only now and then. */
  const lead = (one: One, way: Breach, out: boolean, dt: number): Pt => {
    const w = one.walker, to = stand(way, out); if (way.piece === undefined) return out ? o.round(way, w, to) : to; if (Math.hypot(to.x - w.x, to.z - w.z) < 1.5) { const m = (way.hole.from + way.hole.to) / 2, q = along(way.side, m), k = (w.x - q.x) * -way.side.uz + (w.z - q.z) * way.side.ux; if (out ? k > 0 : k < 0) return to; }
    const before = along(way.side, (way.hole.from + way.hole.to) / 2, out ? 1.15 : -1.3); let r = one.road;
    if (!r || r.to.x !== to.x || r.to.z !== to.z || (r.age -= dt) < 0) r = one.road = { to, ps: o.route.path(w, before) ?? [before], age: 2 + Math.random() };
    while (r.ps.length > 1 && o.route.clear(w, r.ps[1])) r.ps.shift();
    while (r.ps.length > 1 && Math.hypot(r.ps[0].x - w.x, r.ps[0].z - w.z) < 0.3) r.ps.shift();
    return r.ps[0];
  };
  /** Shut out, or in: which way it goes for, and what it does there. Where to walk now, or null if this is not what it is doing. */
  const breaking = (one: One, prey: You, round: Route | undefined, dt: number): Pt | null => {
    const { mind, walker: w } = one, drop = () => { one.job = null; one.beat = -1; return null; };
    if (mind.state === 'reel' || mind.state === 'strike') { one.beat = -1; return null; }
    if (mind.state !== 'hunt') return drop();
    const mine = under.of(w), theirs = under.of(prey); if (!mine && !theirs) return drop();
    if (mine) { const up = o.stairs(w, prey); if (up) { drop(); return up; } }
    const over = mine !== null && prey.y - w.y > 1.8 && Math.hypot(prey.x - w.x, prey.z - w.z) < 9 && o.props(mine).length > 0;
    if (!over && (mine === theirs || round?.step(w))) return drop();
    let job = one.job; const to_ = over ? over_ : theirs;
    if (job && (job.from !== mine || job.to !== to_)) job = null;
    let out = job?.out ?? true;
    const there = job && Math.hypot(w.x - stand(job.way, out).x, w.z - stand(job.way, out).z) < (job.way.door && gapes(job.way) ? 1.05 : 0.5);
    if (job && !there && one.stuck > 3) { one.shun = job.way.key; job = null; one.stuck = 0; }
    const taken = (k: Breach) => (k.key === one.shun ? Infinity : all.reduce((n, z) => n + Number(z !== one && z.here && z.mind.state !== 'dead' && z.job?.way.key === k.key), 0));
    if (!job || (one.look === 0.25 && !gapes(job.way))) { const best = choose(over ? o.props(mine!) : o.ways(mine, theirs), w, taken); if (best && (!job || gapes(best.way) || (!there && taken(job.way) > 1))) { job = { way: best.way, out: best.out, time: job?.time ?? 0, from: mine, to: to_ }; out = best.out; } else if (!best && !job) one.shun = ''; } // a hole anywhere, and they all find out
    if (!job) return drop();
    one.job = job; job.time += dt;
    if (o.raid() || o.dark() || job.time < TIRES) mind.hold(prey);
    if (!there) { one.beat = -1; return lead(one, job.way, out, dt); }
    const mates = all.filter((z) => z !== one && z.here && z.mind.state !== 'dead' && z.job?.way.key === job.way.key && z.job.out === out), aside = mates.length ? (all.indexOf(one) < all.indexOf(mates[0]) ? -0.27 : 0.27) : 0;
    /** Shuffles sideways or up to the wood, without turning. True once it is there. */
    const shuffle = (l: number, off: number) => { const p = spotAt(job.way, out, l, off), x = p.x - w.x, z = p.z - w.z, L = Math.hypot(x, z), by = Math.min(L, dt * 0.8); if (L > 1e-3) { w.x += (x / L) * by; w.z += (z / L) * by; } return L < 0.06; };
    if (gapes(job.way)) {
      one.beat = -1; const b = stand(job.way, !out);
      if (job.way.door || (job.way.piece !== undefined && !job.way.climb) || (job.way.piece === null && w.y > b_(job.way, b) + 0.3)) return b;
      if (!free(job.way, all.some((z) => z !== one && z.here && z.mind.state !== 'dead' && (z.climb?.way.key === job.way.key || (z.beat === -2 && z.job?.way.key === job.way.key))))) // somebody is climbing, or lining up to: wait your turn
        { one.stuck = 0; return b; }
      if (!shuffle(0, OVER)) { one.stuck = 0; one.beat = -2; return b; }
      one.climb = { way: job.way, back: false, a: { x: w.x, z: w.z }, b, y0: w.y, y1: w['ground'].heightAt(b.x, b.z, job.way.s.floor + 1), sill: job.way.s.floor + job.way.hole.y0, t: 0 }; one.blow.on = 0; return b;
    }
    one.stuck = 0;
    if (!shuffle(aside, CLOSE) && one.beat < 0) { one.beat = -2; return spotAt(job.way, !out, aside, CLOSE); }
    if (one.beat < 0) { one.beat = 0; one.blow.how = nextBlow(Math.random, hasGap(job.way), one.blow.how); }
    const was = one.beat, high = one.blow.how === 'grab' ? job.way.s.floor + gapAt(job.way) - w.y : Math.max(1.05, Math.min(1.5, job.way.s.floor + (job.way.hole.y0 + job.way.hole.y1) / 2 - w.y + (job.way.door ? 0.35 : 0))); one.beat += dt; one.blow.high = high; one.blow.far = CLOSE + depth(job.way, out);
    if (was < LANDS && one.beat >= LANDS) { const x = -Math.sin(w.yaw), z = -Math.cos(w.yaw); o.bang(job.way, { x: w.x + x * one.blow.far, y: w.y + high, z: w.z + z * one.blow.far }); for (const k of all) if (k !== one && k.here && k.mind.state === 'wander' && Math.hypot(k.walker.x - w.x, k.walker.z - w.z) < BANG) k.mind.hold(prey); }
    if (one.beat >= BEAT) { one.beat -= BEAT; one.blow.how = nextBlow(Math.random, hasGap(job.way), one.blow.how); }
    return spotAt(job.way, !out, aside, CLOSE);
  };

  /** It drops: from just as it stood, with what was moving it and what hit it. */
  const pockets = new Pockets();
  const drop = (one: One, blow: Blow | null, head: boolean) => {
    const { walker: w, rig } = one;
    one.object.updateMatrixWorld(true);
    one.doll = letGo(rig, w, { x: -Math.sin(w.yaw) * one.pace, y: 0, z: -Math.cos(w.yaw) * one.pace }, o.under, head ? 0.1 : 0.3 + 0.35 * Math.random());
    one.fell = now_; if (blow) one.doll.hit(blow.at, { x: blow.d.x * blow.push, y: blow.d.y * blow.push * 0.5, z: blow.d.z * blow.push });
    rig.limp(one.doll); rig.drape();
    if (follows) { one.holds = null; const r = lain.get(all.indexOf(one)); if (r?.g === one.g) known(one, r); return; }
    pockets.plenty = o.plenty(); one.life = pockets.life(one.like); one.holds = pockets.of(one.life, o.short()); o.tell?.(lying(one));
  };
  const lying = (one: One): Omit<Lain, 'id'> => ({ t: 'lain', i: all.indexOf(one), g: one.g, x: one.walker.x, y: one.walker.y, z: one.walker.z, yaw: one.walker.yaw, life: one.life, has: one.holds ?? [] });
  const known = (one: One, r: Omit<Lain, 'id'>) => { one.life = r.life; empty(one, r.has); };
  /** This much is left on it. With nothing left it sinks away, but not under your hands. */
  const empty = (one: One, left: Stack[]) => { one.holds = left.length ? left : null; if (!one.holds) one.mind.time = Math.min(one.mind.time, LIE - 10); };
  /** The end of it, whatever it had left. */
  const die = (one: One) => { one.mind.hurt(1e9, one.walker); one.climb = null; drop(one, null, false); };
  /** A blow lands, and shows. True if that was the end of it. */
  const take = (one: One, n: number, head: boolean, by: Pt, blow: Blow | null, shove: boolean): boolean => {
    const end = one.mind.hurt(n, by, shove); one.felt = FELT;
    if (shove && one.climb && one.climb.t < CLIMB * TOPPLES) one.climb.back = true;
    if (shove) { one.shoved = 0.1 + 0.09 * (blow?.push ?? 2); one.by = { x: by.x, z: by.z }; }
    if (end) drop(one, blow, head);
    return end;
  };
  const ran = (one: One, v: Vec, spin?: number) => { if (one.mind.state !== 'dead') die(one); one.doll!.throw(v, spin); };
  const tellHit = (one: One, n: number, by: Pt, blow: Blow | null, s: boolean, h: boolean, v: number[] | null = null) => o.tell?.({ t: 'hit', i: all.indexOf(one), g: one.g, n: Math.min(1e6, n), by: [by.x, by.z], b: blow && [blow.at.x, blow.at.y, blow.at.z, blow.d.x, blow.d.y, blow.d.z, blow.push], s, h, v });
  /** One that is up, as whoever thinks for it says. What you just did to it shows for a moment first. */
  const watch = (one: One, s: Stand, dt: number) => {
    const { walker: w, mind } = one; Object.assign(w, { x: s.x, y: s.y, z: s.z, yaw: s.yaw, speed: s.speed }); mind.pass(dt); mind.feeds = s.feeds;
    if ((one.felt -= dt) <= 0) Object.assign(mind, { state: s.state, time: s.time, health: s.health });
    one.beat = s.beat ? s.beat.t : -1; if (s.beat) Object.assign(one.blow, { how: s.beat.how, far: s.beat.far, high: s.beat.high });
    const c = s.climb; one.climb = c && { way: null as never, a: { x: c.ax, z: c.az }, b: { x: c.bx, z: c.bz }, y0: c.y0, y1: c.y1, sill: c.sill, t: c.t, back: c.back };
  };

  return {
    object, all,
    /** Put them round you as you arrive. */
    begin(you: You) { if (shared || follows) return; if (o.raid()) o.lost(all.filter((k) => k.here && k.mind.state !== 'dead').length); for (const k of all) { k.here = k.object.visible = false; } for (let i = 0, n = Math.max(400, o.many() * 80); i < n; i++) arrive(you, 28); },
    /** So many of them come for you out of the dark, from at least this near (m). How many did. */
    come(you: You, n: number, near = 9) {
      let k = 0; if (follows) return k;
      for (let i = 0; i < 400 && k < n; i++) {
        const one = place_(you) ?? all.find((z) => z.mind.state === 'wander' || z.mind.state === 'dead'); if (!one) break;
        const a = Math.random() * Math.PI * 2, r = near + Math.random() * 9 + i * 0.03, x = you.x + Math.cos(a) * r, z = you.z + Math.sin(a) * r;
        if (!o.fits(x, z) || o.house({ x, y: you.y + 0.5, z }) || all.some((q) => q.here && Math.hypot(q.walker.x - x, q.walker.z - z) < 1)) continue;
        place(one, x, z); one.mind.hold(you); k++;
      }
      return k;
    },
    /** Bodies for this many at once. Only the test tools ask for more than there are. */
    grow(n: number) { while (all.length < n) more(all.length); },
    /** One of each body in each of its colors in view while the shaders are made, or the first sight of one would stall. */
    show(on: boolean, at: Vec) { for (const k of all.slice(0, bodies.length * 4)) { k.object.visible = on || k.here; if (on) { k.object.position.set(at.x, at.y, at.z); k.mesh.castShadow = k.mesh.visible = true; } } },
    /** `shot`: how far off a shot of yours is heard now (m), 0 if there was none. `friend`: your companion, if they are somewhere the dead could find them. */
    update(dt: number, you: You, shot: number, friend: You | null = null) {
      if (follows) { follows = false; for (const k of all) { k.job = k.climb = k.road = null; k.beat = -1; k.mind.goal = null; k.felt = 0; } } // the other one is gone: from here on this computer thinks for them
      const other = shared ? friend : null; now_ += dt;
      frame_++; under.tick(dt); for (let i = 0; i < 4; i++) if (other && i % 2) arrive(other, FROM, you); else arrive(you, FROM, other);
      o.route.update(you, 250); if (other) o.theirRoute?.update(other, 250);
      // by day the extra ones are gone, once you are not near enough to see them go
      let over = all.filter((k) => k.here && k.mind.state !== 'dead').length - o.many() * (split(you, other) ? 2 : 1);
      for (const one of all) {
        if (!one.here) continue;
        if (one.mind.state === 'dead') one.climb = null;
        const { mind, walker: w } = one, mine = Math.hypot(w.x - you.x, w.z - you.z), theirs = other ? Math.hypot(w.x - other.x, w.z - other.z) : Infinity, /** To the nearer of you. */ d = Math.min(mine, theirs), facing = { x: -Math.sin(w.yaw), z: -Math.cos(w.yaw) };
        const extra = over > 0 && mind.state === 'wander' && d > FROM && !one.sees;
        if (extra) over--;
        if (extra || d > GONE || (mind.state === 'dead' && mind.time > (one.holds ? KEEP : LIE))) { if (mind.state !== 'dead' && o.raid()) o.lost(1); one.here = one.object.visible = false; continue; }
        if ((one.look -= dt) <= 0 && mind.state !== 'dead') { one.look = 0.25; 
          const spots = (p: You) => !p.down && canSee(w, facing, p) && o.open({ x: w.x, y: w.y + 1.6, z: w.z }, p.eye), a = spots(you), b = friend !== null && spots(friend);
          one.sees = a || b; if (one.sees) one.mate = b && (!a || Math.hypot(w.x - friend!.x, w.z - friend!.z) < mine * (one.mate ? 1.1 : 0.8)); // the nearer of you, and it does not keep changing its mind
        }
        if (!friend || (friend.down && one.mate)) { if (one.mate) one.sees = one.mate = false; }
        const prey = one.mate ? friend! : you, noisy = !you.down && mine < Math.max(shot, you.loud) ? you : friend && !friend.down && Math.hypot(w.x - friend.x, w.z - friend.z) < friend.loud ? friend : null;
        if (o.raid() && mind.state === 'wander') { if (other && !other.down && (theirs < mine || you.down)) { one.mate = true; mind.hold(other); } else mind.hold(you); }
        if (other && !one.sees && noisy) one.mate = noisy === other; // it goes to whoever it heard, and by the way to them
        if (mind.update(dt, { me: w, you: prey, sees: one.sees, noise: noisy && { x: noisy.x, z: noisy.z }, over: prey.down, meal: mind.state === 'wander' && !o.raid() ? (o.meal?.(w) ?? null) : null })) o.bitten(w, one.mate);
        if (one.climb) { // over the sill, slowly: hit it now
          const c = one.climb; if (c.back) c.t -= dt * 3.2; else if (mind.state !== 'reel') c.t += dt;
          const k = Math.max(0, Math.min(1, c.t / CLIMB)), e = Math.max(0, Math.min(1, climbing(k, c.y0, c.sill, c.y1).hips.x / 1.32 + 0.5)); w.x = c.a.x + (c.b.x - c.a.x) * e; w.z = c.a.z + (c.b.z - c.a.z) * e; w.y = c.y0 + (c.y1 - c.y0) * e; w.yaw = Math.atan2(-(c.b.x - c.a.x), -(c.b.z - c.a.z)); w.speed = 0;
          if (k >= 1) { one.climb = null; one.job = null; w.place(c.b.x, c.b.z, w.yaw); } else if (c.back && k <= 0) { one.climb = null; w.place(c.a.x, c.a.z, w.yaw); }
        } else if (mind.state !== 'dead') {
          if ((one.groan -= dt) <= 0) { one.groan = (mind.state === 'hunt' ? 4 : 12) + Math.random() * 9; o.groan(w); }
          const round = !one.mate ? o.route : other ? o.theirRoute : undefined, at = breaking(one, prey, round, dt);
          let to = at ?? mind.goal;
          if (one.climb) { one.object.position.set(w.x, w.y, w.z); show(one, dt, mine); continue; }
          if (to && !at && mind.state === 'hunt' && round && !o.route.clear(w, to)) to = round.step(w) ?? to;
          let forward = 0;
          const face = mind.state === 'strike' ? prey : to;
          if (face) {
            let x = face.x - w.x, z = face.z - w.z; const L = Math.hypot(x, z) || 1; x /= L; z /= L;
            for (const k of all) if (k !== one && k.here && k.mind.state !== 'dead') { const a = w.x - k.walker.x, b = w.z - k.walker.z, e = Math.hypot(a, b); if (e < 0.9 && e > 1e-3) { x += (a / e) * (0.9 - e) * 1.6; z += (b / e) * (0.9 - e) * 1.6; } } // give each other room
            if ((one.veer -= dt) > 0 && one.beat < 0) [x, z] = [x * 0.25 - z * one.veers, z * 0.25 + x * one.veers];
            const want = Math.atan2(-x, -z), off = Math.atan2(Math.sin(want - w.yaw), Math.cos(want - w.yaw));
            w.yaw += Math.sign(off) * Math.min(Math.abs(off), dt * (mind.state === 'wander' ? 1.8 : 4));
            forward = (mind.pace / WALK) * Math.max(0.15, Math.cos(off)) * one.style.speed * (mind.pace < 2.5 ? lurch(one.round, one.style) : 1);
            if (one.beat >= 0 || one.beat === -2) forward = 0;
          }
          let strafe = 0;
          if ((one.shoved -= dt) > 0) { const L = Math.hypot(w.x - one.by.x, w.z - one.by.z) || 1, ax = (w.x - one.by.x) / L, az = (w.z - one.by.z) / L, s = Math.sin(w.yaw), c = Math.cos(w.yaw); const hard = 1.1 * Math.min(1, one.shoved / 0.25); forward = -hard * (ax * s + az * c); strafe = hard * (ax * c - az * s); }
          w.update(dt, { forward, strafe, run: false, crouch: false, jump: false });
          // walking on the spot against something: give this up
          one.stuck = forward > 0.05 && w.speed < mind.pace * 0.15 ? one.stuck + dt : 0;
          if (one.stuck > 0.9 && one.veer <= -1 && mind.state === 'hunt') { one.veer = 1; one.veers = Math.random() < 0.5 ? 1 : -1; }
          if (one.stuck > 2 && mind.state === 'wander' && !mind.feeds) { mind.goal = null; one.stuck = 0; }
          for (const p of friend ? [you, friend] : [you]) { const e = Math.hypot(w.x - p.x, w.z - p.z); if (e < BODY * 2 && e > 1e-3 && !p.down) { w.x = p.x + ((w.x - p.x) / e) * BODY * 2; w.z = p.z + ((w.z - p.z) / e) * BODY * 2; } }
        }
        show(one, dt, mine);
      }
    },
    /** There is another player here, who the dead go for as well. */
    get shared() { return shared; }, set shared(yes: boolean) { shared = yes; },
    /** Another computer thinks for them just now. */
    get follows() { return follows; },
    /** Instead of `update`: they are where the other computer says they are. */
    follow(dt: number, you: You, s: Sight) {
      follows = true; frame_++; now_ += dt;
      while (all.length <= Math.max(-1, ...s.up.keys()) && all.length < 64) more(all.length);
      all.forEach((one, i) => {
        const up = s.up.get(i), lies = s.lie.get(i), w = one.walker, gone = () => { one.here = one.object.visible = false; };
        if (up) {
          if (!one.here || one.g !== up.g || (one.doll && now_ - one.fell > DOUBT)) { place(one, up.x, up.z, up.g); one.mind = new Mind(up.runs ? 'jogger' : 'walker', Math.random); }
          if (!one.doll) watch(one, up, dt);
        } else if (lies !== undefined) {
          if (one.here && one.g === lies) { if (!one.doll) die(one); }
          else { const r = lain.get(i); if (r?.g !== lies) gone(); else { place(one, r.x, r.z, r.g); w.y = r.y; w.yaw = r.yaw; one.object.position.set(r.x, r.y, r.z); one.object.rotation.y = r.yaw; one.object.updateMatrixWorld(true); die(one); } }
        } else if (!one.doll || now_ - one.fell > DOUBT) gone();
        if (!one.here) return;
        if (one.doll) one.mind.pass(dt); else if ((one.groan -= dt) <= 0) { one.groan = (one.mind.state === 'hunt' ? 4 : 12) + Math.random() * 9; o.groan(w); }
        show(one, dt, Math.hypot(w.x - you.x, w.z - you.z));
      });
    },
    /** All of them as they are now, for the other player's computer. */
    sight(): Sight {
      const s: Sight = { up: new Map(), lie: new Map(), raid: o.raid() };
      all.forEach((one, i) => {
        if (!one.here) return; if (one.mind.state === 'dead') { s.lie.set(i, one.g); return; } const { walker: w, mind, climb: c, blow } = one;
        s.up.set(i, { i, g: one.g, x: w.x, y: w.y, z: w.z, yaw: w.yaw, speed: w.speed, health: mind.health, state: mind.state as State, time: mind.time, feeds: mind.feeds, runs: mind.kind === 'jogger', beat: one.beat >= 0 ? { t: one.beat, how: blow.how, far: blow.far, high: blow.high } : null, climb: c && { ax: c.a.x, az: c.a.z, bx: c.b.x, bz: c.b.z, y0: c.y0, y1: c.y1, sill: c.sill, t: Math.max(0, c.t), back: c.back } });
      }); return s;
    },
    /** Everyone who lies here, for somebody who has just come. */
    lying: () => all.filter((k) => k.here && k.doll).map(lying),
    /** What the other computer says happened to one of them. */
    hear(m: DeadMsg | Told) {
      const one = all[m.i];
      if (m.t === 'lain') { lain.set(m.i, m); if (one?.here && one.g === m.g) { if (!one.doll && follows) die(one); if (one.doll) known(one, m); } return; }
      if (!one?.here || one.g !== m.g || one.mind.state === 'dead') return; const by = { x: m.by[0], z: m.by[1] }, b = m.b;
      if (m.v) ran(one, { x: m.v[0], y: m.v[1], z: m.v[2] }, m.v[3]); else take(one, m.n, m.h, by, b && { at: { x: b[0], y: b[1], z: b[2] }, d: { x: b[3], y: b[4], z: b[5] }, push: b[6] }, m.s);
    },
    /** It was searched: this much is still on it. */
    left(one: One, left: Stack[]) { empty(one, left); o.tell?.(lying(one)); },
    /** A vehicle, or anything as big, runs one down at `v` (m/s). */
    runDown(one: One, v: Vec, spin?: number) { if (one.mind.state !== 'dead') tellHit(one, 1e6, one.walker, null, false, false, [v.x, v.y, v.z, spin ?? 3]); ran(one, v, spin); },
    /** The first one a bullet meets before `range`. */
    hit(from: Vec, d: Vec, range: number) {
      let best: { distance: number; head: boolean; one: One } | null = null;
      for (const one of all) if (one.here && one.mind.state !== 'dead') { let s = struck(from, d, one.object.position, one.head); if (one.climb) { if (s && !s.head) s = null; for (const j of ['Hips', 'Spine2'] as const) { const t = ball(from, d, one.rig.at(j, spot), 0.24); if (t !== null && (!s || t < s.distance)) s = { distance: t, head: false }; } } if (s && s.distance < (best?.distance ?? range)) best = { ...s, one }; }
      return best;
    },
    /** The nearest body here that nobody has searched. */
    fallen(at: Vec, reach: number): One | null {
      let best: One | null = null, near = reach;
      for (const one of all) if (one.here && one.doll && one.holds) { const w = one.doll.at('waist'), d = Math.hypot(w.x - at.x, w.z - at.z) + Math.abs(w.y - at.y) * 0.3; if (d < near) { near = d; best = one; } }
      return best;
    },
    /** A body at your feet that somebody has been through already. */
    bare: (at: Vec, reach: number): boolean => all.some((one) => { if (!one.here || !one.doll || one.holds) return false; const w = one.doll.at('waist'); return Math.hypot(w.x - at.x, w.z - at.z) + Math.abs(w.y - at.y) * 0.3 < reach; }),
    /** The nearest one in front of you within arm's reach. */
    near(from: Vec, d: Vec, reach: number) {
      let best: { distance: number; head: boolean; one: One } | null = null;
      for (const one of all) if (one.here && one.mind.state !== 'dead') {
        const x = one.object.position.x - from.x, z = one.object.position.z - from.z, L = Math.hypot(x, z), flat = Math.hypot(d.x, d.z) || 1;
        if (L < (best?.distance ?? reach) && Math.abs(one.object.position.y - from.y) < 2.4 && x * d.x + z * d.z > 0.7 * L * flat && o.open(from, { x: one.object.position.x, y: one.object.position.y + 1.3, z: one.object.position.z })) best = { distance: L, head: false, one };
      }
      return best;
    },
    /** Its blow was stopped: it reels off whoever stopped it. */
    turnAway(from: Pt, by: Pt) { const one = all.find((o) => o.walker === from); if (one && one.mind.state !== 'dead') { tellHit(one, 0, by, null, true, false); take(one, 0, false, by, null, true); one.shoved = 0.2; } },
    /** True if that was the end of it. */
    hurt({ one, head }: { one: One; head: boolean }, damage: number, by: Pt, blow: Blow | null = null, shove = false): boolean {
      const n = damage * (head ? HEADSHOT : 1); if (one.mind.state !== 'dead') tellHit(one, n, by, blow, shove, head); return take(one, n, head, by, blow, shove);
    },
  };
}
export type Horde = Awaited<ReturnType<typeof createHorde>>;
