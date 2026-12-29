/** Draws the glass and the boards in the doors and windows, and your hands with the hammer. */
import { Group, Mesh, MeshStandardNodeMaterial, PlaneGeometry, type Material, type Object3D, type PerspectiveCamera } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { sleeved } from '../car/wiresModel';
import { HAND_FIST, HAND_FLAT, mirrored } from '../gun/hand';
import { look, yawOf } from './fronts';
import { THICK } from './inside';
import { Kit } from './kit';
import { along } from './plots';
import { boardsOf, type Way } from './ways';

/** How far off they are drawn (m). */
const DRAWN = 90, /** Blows of the hammer to a job. */ BLOWS = 4, GLASS_DRAWN = 45;
const WOOD = [look('wood', 1, 0.88, 0.72), look('wood', 0.86, 0.74, 0.6), look('wood', 0.95, 0.8, 0.62)], NAIL = look('plain', 0.2, 0.2, 0.2, 0.5);

export async function createWays(all: Way[], material: Material) {
  const object = new Group(), pane = new MeshStandardNodeMaterial({ color: '#9fb0ae', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false });
  object.name = 'ways';
  const hung = all.map((w) => {
    const g = new Group(), p = along(w.side, (w.hole.from + w.hole.to) / 2); g.position.set(w.side.a.x, w.s.floor, w.side.a.z); g.rotation.y = yawOf(w.side); object.add(g);
    let glass: Mesh | null = null;
    if (!w.door) { const { from, to, y0, y1 } = w.hole; glass = new Mesh(new PlaneGeometry(to - from, y1 - y0), pane); glass.position.set((from + to) / 2, (y0 + y1) / 2, -0.09); glass.renderOrder = 2; g.add(glass); }
    return { w, g, glass, at: p, boards: null as Mesh | null, n: -1, jolt: 0 };
  });
  /** Again after one changed. */
  const show = (w?: Way) => {
    for (const h of hung) {
      if (w && h.w !== w) continue;
      if (h.n === h.w.boards) continue;
      h.n = h.w.boards; if (h.boards) { h.g.remove(h.boards); h.boards.geometry.dispose(); h.boards = null; }
      if (!h.n) continue;
      const k = new Kit(), { from, to } = h.w.hole, z = -THICK - 0.025;
      boardsOf(h.w).forEach(([y0, y1], i) => {
        const n = Math.max(1, Math.round((y1 - y0) / 0.24)), t = (y1 - y0) / n;
        for (let j = 0; j < n; j++) {
          const y = y0 + (j + 0.5) * t, off = ((i * 3 + j * 5) % 7) / 7 - 0.5, tip = off * 0.05;
          k.beam([from - 0.13 + off * 0.06, y - tip, z - 0.004 * ((i + j) % 2)], [to + 0.13 + off * 0.08, y + tip, z - 0.004 * ((i + j) % 2)], 0.035, t * 0.985, WOOD[(i + j * 2) % 3]);
          for (const x of [from - 0.06, to + 0.06]) k.box(x, y - 0.01, z - 0.024, 0.02, 0.02, 0.012, NAIL);
        }
      });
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
    swing: (() => { let was = 0; return (k: number | null, camera: PerspectiveCamera): boolean => {
      hands.visible = k !== null; if (k === null) { was = 0; return false; }
      const beat = k * BLOWS, on = beat % 1, back = on < 0.62 ? Math.sin((on / 0.62) * Math.PI * 0.5) : Math.max(0, 1 - ((on - 0.62) / 0.14) ** 2), rise = Math.min(1, k * 9, (1 - k) * 9), landed = Math.floor(beat + 0.24) > was; if (landed) was = Math.floor(beat + 0.24);
      hands.position.copy(camera.position); hands.quaternion.copy(camera.quaternion);
      right.g.position.set(0.2 + 0.05 * back, -0.2 + 0.13 * back - 0.4 * (1 - rise), -0.42 + 0.12 * back); right.g.rotation.set(-0.35 + 1.05 * back, 0.25, 0.1); right.hand.blendPose(FIST, FIST, 1);
      left.g.position.set(-0.17, -0.13 - 0.4 * (1 - rise), -0.5); left.g.rotation.set(0.5, -0.35, 0.25); left.hand.blendPose(HAND_FLAT, HAND_FLAT, 1);
      return landed && was <= BLOWS;
    }; })(),
    /** While the shaders are made. */
    warm(on: boolean, camera: PerspectiveCamera) { hands.visible = on; if (on) { hands.position.copy(camera.position); hands.quaternion.copy(camera.quaternion); } for (const h of hung) { if (on) h.g.visible = true; if (h.glass) { h.glass.visible = on || h.w.glass; h.glass.frustumCulled = !on; } } },
    update({ position: c }: PerspectiveCamera, dt = 0) { for (const h of hung) { if (h.jolt > 0 && h.boards) { h.jolt = Math.max(0, h.jolt - dt / 0.35); const s = h.jolt * h.jolt * Math.cos((1 - h.jolt) * 16); h.boards.position.set(0, 0.006 * s, -0.022 * Math.abs(s)); } const d = Math.hypot(h.at.x - c.x, h.at.z - c.z); h.g.visible = d < DRAWN; if (h.glass) h.glass.visible = h.w.glass && d < GLASS_DRAWN; } },
  };
}
