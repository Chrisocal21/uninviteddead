/** Draws the glass and the boards in the doors and windows, what is left of the broken ones, and your hands with the hammer. */
import { BufferAttribute, Group, Mesh, type Material, type Object3D, type PerspectiveCamera } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { sleeved } from '../car/wiresModel';
import { HAND_FIST, HAND_FLAT, mirrored } from '../gun/hand';
import { DARKNESS, clearGlass, dusted } from './leaves';
import { stepOf } from '../life/boards';
import { nailUp } from './boardsView';
import { blown } from './broken';
import { yawOf } from './fronts';
import { look } from '../build/skins';
import { Kit, type V } from './kit';
import { along } from './plots';
import { blownIn, dice, rag, splinters, teeth } from './shards';
import type { Way } from './ways';

/** How far off they are drawn (m). */
const DRAWN = 90, /** Blows of the hammer to a job. */ BLOWS = 4, /** Where the glass is, from the face of the wall, and the dark behind an empty one. */ GLASS = -0.09, DARK = -0.15;
/** A mesh made once, with stretches of it that come and go. */
function stretches(kit: Kit, dusty: boolean, material: Material) {
  const g = dusty ? dusted(kit.geometry()) : kit.geometry(), live = g.index as BufferAttribute, all = live.array.slice(), m = new Mesh(g, material); m.receiveShadow = !dusty; if (dusty) m.renderOrder = 2;
  return { m, show([from, to]: readonly [number, number], on: boolean) { if (from === to) return; if (on) live.array.set(all.subarray(from, to), from); else live.array.fill(all[from], from, to); live.needsUpdate = true; } };
}

export async function createWays(all: Way[], material: Material, groundAt: (x: number, z: number) => number, /** The years broke this one, so there may be a curtain and leaves. */ old: (w: Way) => boolean = () => false) {
  const object = new Group(), panes = new Kit(), bits = new Kit(), CLEAR = look('plain', 1);
  object.name = 'ways';
  /** Draws something, and says where in the mesh it is. */
  const part = (k: Kit, draw: () => void): readonly [number, number] => { const from = k.thirds; draw(); return [from, k.thirds]; };
  const hung = all.map((w) => {
    const g = new Group(), p = along(w.side, (w.hole.from + w.hole.to) / 2); g.position.set(w.side.a.x, w.s.floor, w.side.a.z); g.rotation.y = yawOf(w.side); object.add(g);
    if (w.door) return { w, g, glass: null, at: p, boards: null as Mesh | null, n: -1, jolt: 0 };
    const { from, to, y0, y1 } = w.hole, rnd = dice(p.x, p.z, 'shards'); for (const k of [panes, bits]) k.at(w.side.a.x, w.s.floor, w.side.a.z, yawOf(w.side));
    const whole = part(panes, () => panes.face([[from, y0, GLASS], [to, y0, GLASS], [to, y1, GLASS], [from, y1, GLASS]], CLEAR)), rim = part(panes, () => { panes.face([[from, y0, DARK], [to, y0, DARK], [to, y1, DARK], [from, y1, DARK]], DARKNESS); for (const t of teeth(w.hole, rnd)) panes.face(t.map(([x, y]): V => [x, y, GLASS]), CLEAR, undefined, [0, 0, 1]); });
    const bars = part(bits, () => w.hole.bars?.(bits, null)), stumps = part(bits, () => w.hole.bars?.(bits, dice(p.x, p.z, 'bars')));
    const lying = part(bits, () => { splinters(bits, w.hole, (x, z) => { const q = bits.spot(x, 0, z); return groundAt(q.x, q.z) - q.y; }, rnd, 16); bits.indoors = true; splinters(bits, w.hole, () => 0, rnd, 9, -1); if (old(w)) blownIn(bits, w.hole, rnd); bits.indoors = false; if (old(w) && blown(p.x, p.z)) rag(bits, w.hole, GLASS, rnd); });
    return { w, g, glass: { whole, rim, lying, bars, stumps, on: null as boolean | null }, at: p, boards: null as Mesh | null, n: -1, jolt: 0 };
  });
  // one drawing for all the glass in town, and one for all that lies about
  const clear = stretches(panes, true, clearGlass()), broke = stretches(bits, false, material); clear.m.name = 'ways glass'; broke.m.name = 'ways bits'; object.add(clear.m, broke.m);
  const glaze = (h: (typeof hung)[number]) => { if (!h.glass || h.glass.on === h.w.glass) return; const on = (h.glass.on = h.w.glass); clear.show(h.glass.whole, on); clear.show(h.glass.rim, !on); broke.show(h.glass.lying, !on); broke.show(h.glass.stumps, !on); broke.show(h.glass.bars, on); };
  hung.forEach(glaze);
  /** Again after one changed, or got older. */
  const show = (w?: Way) => {
    for (const h of hung) {
      if (w && h.w !== w) continue;
      const n = h.w.boards * 4 + (h.w.boards ? stepOf(h.w.old) : 0); if (h.n === n) continue;
      h.n = n; if (h.boards) { h.g.remove(h.boards); h.boards.geometry.dispose(); h.boards = null; }
      if (!h.n) continue;
      const k = new Kit(); nailUp(k, h.w);
      h.boards = new Mesh(k.geometry(), material); h.boards.castShadow = h.boards.receiveShadow = true; h.g.add(h.boards);
    }
  };
  show();
  // the hammer in your right hand, and the left one holding the board
  const hammer: Object3D = (await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/props/hammer.glb`)).scene, hands = new Group(), right = sleeved(1), left = sleeved(-1), FIST = mirrored(HAND_FIST);
  hands.name = 'hammer'; hands.visible = false; hands.add(right.g, left.g); await Promise.all([right.hand.ready, left.hand.ready]);
  hammer.position.set(-0.005, 0.035, -0.012); hammer.rotation.set(0.1, Math.PI, 0); right.g.add(hammer);
  hands.traverse((o) => { o.frustumCulled = false; });
  return {
    object, show, hands, hammer,
    /** Something struck the boards: they jump. */
    jolt(w: Way) { const h = hung.find((k) => k.w === w); if (h) h.jolt = 1; },
    /** `k`: 0 to 1 through the work, or null. True when a blow lands. */
    swing: (() => { let was = 0; return (k: number | null, camera: PerspectiveCamera, blows: number = BLOWS): boolean => {
      hands.visible = k !== null; if (k === null) { was = 0; return false; }
      const beat = k * blows, on = beat % 1, back = on < 0.62 ? Math.sin((on / 0.62) * Math.PI * 0.5) : Math.max(0, 1 - ((on - 0.62) / 0.14) ** 2), rise = Math.min(1, k * 9, (1 - k) * 9), landed = Math.floor(beat + 0.24) > was; if (landed) was = Math.floor(beat + 0.24);
      hands.position.copy(camera.position); hands.quaternion.copy(camera.quaternion);
      right.g.position.set(0.19 + 0.06 * back, -0.21 + 0.1 * back - 0.4 * (1 - rise), -0.6 + 0.08 * back); right.g.rotation.set(-0.5 + 0.95 * back, 0.3, 0.12); right.pose(FIST, FIST, 1);
      left.g.position.set(-0.17, -0.13 - 0.4 * (1 - rise), -0.5); left.g.rotation.set(0.5, -0.35, 0.25); left.pose(HAND_FLAT, HAND_FLAT, 1);
      return landed && was <= blows;
    }; })(),
    /** While the shaders are made. */
    warm(on: boolean, camera: PerspectiveCamera) { hands.visible = on; if (on) { hands.position.copy(camera.position); hands.quaternion.copy(camera.quaternion); } for (const h of hung) if (on) h.g.visible = true; for (const { m } of [clear, broke]) m.frustumCulled = !on; },
    update({ position: c }: PerspectiveCamera, dt = 0) { for (const h of hung) { if (h.jolt > 0 && h.boards) { h.jolt = Math.max(0, h.jolt - dt / 0.35); const s = h.jolt * h.jolt * Math.cos((1 - h.jolt) * 16); h.boards.position.set(0, 0.006 * s, -0.022 * Math.abs(s)); } const d = Math.hypot(h.at.x - c.x, h.at.z - c.z); h.g.visible = d < DRAWN; glaze(h); } },
  };
}
