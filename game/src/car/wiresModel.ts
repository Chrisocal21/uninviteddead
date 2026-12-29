/** Under the steering column, in the truck itself: the ignition housing, the bare ends, your hands with the two leads, and sparks. What they do is in `wires.ts`. */
import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, Quaternion, SphereGeometry, TubeGeometry, Vector3 } from 'three/webgpu';
import { vertexColor } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HAND_LOOSE, HAND_PINCH, LEFT_HAND_MODEL, RIGHT_HAND_MODEL, loadHand, mirrored } from '../gun/hand';
import { gloveTexture, sleeveTexture } from '../gun/paint';
import type { Did, Wiring } from './wires';

const ENDS = 6, SEGS = 30, ROUND = 7, BITS = 26, WIDE = 0.2, COPPER = '#d98d4f', INSULATION = ['#a8362c', '#c79b33', '#3f6f9c', '#4f7d49', '#b9b2a0', '#6d4b7a'];
type P = [number, number, number];

/** A lead that bends as your hand moves: from the housing's edge to its bare copper. */
class Lead {
  readonly mesh: Mesh; private pos = new Float32Array((SEGS + 1) * (ROUND + 1) * 3); private nor = new Float32Array(this.pos.length);
  constructor(material: MeshStandardNodeMaterial, private from: Vector3, color: string) {
    const g = new BufferGeometry(), at: number[] = [], W = ROUND + 1, col = new Float32Array(this.pos.length), a = new Color(color), b = new Color(COPPER);
    for (let i = 0; i < SEGS; i++) for (let j = 0; j < ROUND; j++) { const k = i * W + j; at.push(k, k + 1, k + W, k + W, k + 1, k + W + 1); }
    for (let i = 0; i <= SEGS; i++) for (let j = 0; j < W; j++) (i > SEGS * 0.88 ? b : a).toArray(col, (i * W + j) * 3);
    g.setAttribute('position', new BufferAttribute(this.pos, 3)); g.setAttribute('normal', new BufferAttribute(this.nor, 3)); g.setAttribute('color', new BufferAttribute(col, 3)); g.setIndex(at);
    this.mesh = new Mesh(g, material); this.mesh.frustumCulled = false;
  }
  /** `by`: where it leaves your fingers. `to`: its bare tip. */
  bend(by: Vector3, to: Vector3) {
    const low = this.from.clone().lerp(by, 0.45); low.y -= 0.05; low.z += 0.03;
    const line = new CatmullRomCurve3([this.from, low, by, to]), v = new Vector3(), t = new Vector3(), s = new Vector3(), u = new Vector3();
    for (let i = 0; i <= SEGS; i++) {
      line.getPoint(i / SEGS, v); line.getTangent(i / SEGS, t); s.set(0.3, 0, 1).cross(t).normalize(); u.crossVectors(t, s); const thick = i === SEGS ? 0.0006 : i > SEGS * 0.88 ? 0.0022 : 0.004;
      for (let j = 0; j <= ROUND; j++) { const w = (j / ROUND) * Math.PI * 2, at = (i * (ROUND + 1) + j) * 3, x = Math.cos(w), y = Math.sin(w); for (let e = 0; e < 3; e++) { const n = s.getComponent(e) * x + u.getComponent(e) * y; this.nor[at + e] = n; this.pos[at + e] = v.getComponent(e) + n * thick; } }
    }
    for (const n of ['position', 'normal']) (this.mesh.geometry.getAttribute(n) as BufferAttribute).needsUpdate = true;
  }
}

function maker() {
  const parts: BufferGeometry[] = [], put = (g: BufferGeometry, color: string, p: P = [0, 0, 0], rx = 0, rz = 0) => {
    g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.applyMatrix4(new Matrix4().compose(new Vector3(...p), new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), rx).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), rz)), new Vector3(1, 1, 1)));
    const c = new Color(color), n = g.getAttribute('position').count, rgb = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(rgb, i * 3); g.setAttribute('color', new BufferAttribute(rgb, 3)); parts.push(g);
  };
  return { put, box: (color: string, size: P, p: P, rz = 0, rx = 0) => put(new BoxGeometry(...size), color, p, rx, rz), disc: (color: string, r: number, deep: number, p: P, n = 20) => put(new CylinderGeometry(r, r, deep, n), color, p, Math.PI / 2), pipe: (color: string, r: number, points: P[]) => put(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 18, r, 7), color), done: () => mergeGeometries(parts) };
}
function housing(): BufferGeometry {
  const { box, disc, pipe, done } = maker();
  box('#24282a', [0.42, 0.24, 0.008], [0, 0, -0.045]); for (const y of [-0.08, -0.045, 0.045]) box('#2e3335', [0.38, 0.004, 0.005], [0, y, -0.04]);
  box('#101213', [0.45, 0.022, 0.06], [0, 0.125, -0.02]); box('#101213', [0.45, 0.022, 0.06], [0, -0.125, -0.02]); for (const s of [-1, 1]) box('#101213', [0.022, 0.24, 0.06], [s * 0.218, 0, -0.02]);
  disc('#9a9fa1', 0.026, 0.05, [0, 0.082, -0.018], 28); disc('#5a5f61', 0.019, 0.054, [0, 0.082, -0.017], 28); box('#08090a', [0.0045, 0.022, 0.004], [0, 0.082, 0.0095]); // the lock, with nothing in it
  for (const s of [-1, 1]) for (const y of [-0.095, 0.095]) { disc('#a4a8a9', 0.007, 0.006, [s * 0.185, y, -0.038], 12); box('#2c2f30', [0.01, 0.002, 0.002], [s * 0.185, y, -0.034], 0.7 * s); }
  // a loom comes down behind the lock and splits into the bare ends
  for (let i = 0; i < ENDS; i++) {
    const x = (i / (ENDS - 1) - 0.5) * WIDE; pipe(INSULATION[i], 0.0038, [[(i - 2.5) * 0.007 - 0.1, 0.118, -0.03], [x * 0.7 - 0.05, 0.075, -0.03 + (i % 2) * 0.008], [x, 0.045, -0.024], [x, 0.012, -0.014]]); pipe(COPPER, 0.0021, [[x, 0.014, -0.0145], [x, 0, -0.011], [x, -0.016, -0.009]]);
    disc('#c9c3b2', 0.0062, 0.012, [x, 0.03, -0.026], 10);
  }
  pipe('#17191a', 0.009, [[0.2, 0.05, -0.035], [0.13, 0.095, -0.03], [0.06, 0.112, -0.034], [-0.12, 0.12, -0.036]]); pipe('#17191a', 0.0055, [[-0.2, -0.06, -0.034], [-0.08, -0.095, -0.028], [0.09, -0.085, -0.032], [0.2, -0.1, -0.034]]);
  return done();
}
/** A sleeve with a few folds in it, from the wrist back towards you. */
function sleeveShape(): BufferGeometry {
  const g = new CylinderGeometry(0.05, 0.0345, 0.34, 28, 26, true), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.17, a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.min(1, y * 14) * (0.045 * Math.sin(y * 62 + a * 2) + 0.03 * Math.sin(y * 118 - a * 3)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); return g.rotateX(Math.PI / 2).translate(0, -0.006, 0.265);
}

export function createWiresModel() {
  const object = new Group(), material = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 }); material.emissiveNode = vertexColor().rgb.mul(0.3); // it is dark under a dash
  const back = new Mesh(housing(), material), right = new Lead(material, new Vector3(0.2, -0.06, -0.02), '#b8392f'), left = new Lead(material, new Vector3(-0.2, -0.04, -0.02), '#2f3133');
  const bulb = new MeshBasicNodeMaterial({ color: 0 }), lamp = new Mesh(new SphereGeometry(0.0065, 12, 8), bulb); lamp.position.set(0.075, 0.085, -0.032);
  // the same shirt and gloves as with a gun in hand
  const plaid = sleeveTexture(), hide = gloveTexture(); hide.repeat.set(3, 3); const sleeve = new MeshStandardNodeMaterial({ color: '#c8c8c8', roughness: 0.96, map: plaid, bumpMap: plaid, bumpScale: 0.6, emissive: '#ffffff', emissiveMap: plaid, emissiveIntensity: 0.12 }), cuff = new MeshStandardNodeMaterial({ color: '#4a3322', roughness: 0.9, map: hide, side: DoubleSide });
  const sleeves = sleeveShape(), cuffs = new CylinderGeometry(0.037, 0.03, 0.055, 24, 1, true).rotateX(Math.PI / 2).translate(0, -0.004, 0.085);
  const hold = [1, -1].map((side) => { const g = new Group(), hand = loadHand(g, side > 0 ? RIGHT_HAND_MODEL : LEFT_HAND_MODEL); const cloth = new Group(); cloth.rotation.y = side * 0.2; cloth.add(new Mesh(sleeves, sleeve), new Mesh(cuffs, cuff)); g.add(cloth); object.add(g); return { g, hand, side, at: new Vector3(side * 0.3, -0.3, 0.2), jab: 0 }; });
  const POSES = hold.map(({ side }) => [HAND_LOOSE, HAND_PINCH].map((p) => (side > 0 ? mirrored(p) : p)));
  object.name = 'wires'; object.add(back, right.mesh, left.mesh, lamp);
  const sparks = new InstancedMesh(new BoxGeometry(0.003, 0.003, 0.003), new MeshBasicNodeMaterial({ color: 0xffe2a6 }), BITS), bits = Array.from({ length: BITS }, () => ({ p: new Vector3(), v: new Vector3(), left: 0 })), m = new Matrix4(), none = new Matrix4().makeScale(0, 0, 0), flash = new Mesh(new SphereGeometry(0.008, 8, 6), new MeshBasicNodeMaterial({ color: 0xfff4d8 }));
  sparks.frustumCulled = false; for (let i = 0; i < BITS; i++) sparks.setMatrixAt(i, none); object.add(sparks, flash);
  let shown: Wiring | null = null, t = 0, blink = 0;
  const tip = new Vector3(), tip2 = new Vector3(), by = new Vector3(), meet = new Vector3(0, -0.045, 0.012), want = new Vector3();
  const burst = (at: Vector3, n: number, hard = 1) => { for (const b of bits) if (b.left <= 0 && n-- > 0) { b.p.copy(at); b.v.set((Math.random() - 0.5) * hard, (Math.random() - 0.2) * 0.7 * hard, Math.random() * 0.5 * hard); b.left = 0.12 + Math.random() * 0.22; } };
  return {
    object, ready: Promise.all(hold.map((h) => h.hand.ready)),
    /** Each frame while it is in front of you. Null: put away. */
    update(dt: number, w: Wiring | null, did: Did = null) {
      object.visible = !!w; if (!w) { shown = null; return; }
      if (w !== shown) { shown = w; blink = 0; tip.set(0.06, -0.1, 0.05); tip2.set(-0.06, -0.1, 0.05); for (const h of hold) { h.at.set(h.side * 0.25, -0.35, 0.25); h.jab = 0; } }
      t += dt; blink = Math.max(0, blink - dt * 9); const k = 1 - Math.exp(-dt * 30), rough = w.turning ? 0.3 + w.fill * 0.7 : 0;
      if (did) { blink = 1; burst(meet, 5 + Math.round(w.fill * 9), 0.7 + w.fill); } else if (Math.random() < dt * 22 * rough) { burst(meet, 1, 0.6); blink = Math.max(blink, 0.6); }
      // each tap strikes that hand's lead across the other
      for (const [i, h] of hold.entries()) {
        const mine = i ? tip2 : tip; h.jab = did === (i ? 'left' : 'right') || w.wired ? 1 : Math.max(0, h.jab - dt * 6); const off = (1 - h.jab) * (0.024 - 0.012 * w.fill);
        want.set(meet.x + h.side * (off + 0.0015), meet.y - off * 0.5 + Math.sin(t * 61 + i * 2) * 0.0012 * rough, meet.z + off * 0.8); mine.lerp(want, k);
        h.at.set(mine.x + h.side * 0.034, mine.y + 0.026, mine.z + 0.066); h.g.position.lerp(h.at, shown === w ? k : 1); h.g.rotation.set(0.62, h.side * 0.3, h.side * (-0.1 + 0.12 * h.jab)); h.hand.blendPose(POSES[i][0], POSES[i][1], 1);
      }
      for (const [lead, at, side] of [[right, tip, 1], [left, tip2, -1]] as const) lead.bend(by.set(at.x + side * 0.012, at.y - 0.012, at.z + 0.022), at);
      const power = w.turning ? 0.25 + 0.75 * w.fill : 0.1; bulb.color.setRGB(0.12 + power * 1.6, 0.04 + power * 0.7, 0.03 + power * 0.12);
      flash.visible = blink > 0.05; flash.position.copy(meet); flash.scale.setScalar(0.3 + blink * (0.7 + Math.random() * 0.5));
      for (const [i, b] of bits.entries()) { if (b.left > 0) { b.left -= dt; b.v.y -= dt * 3; b.p.addScaledVector(b.v, dt); } sparks.setMatrixAt(i, b.left > 0 ? m.makeTranslation(b.p.x, b.p.y, b.p.z) : none); }
      sparks.instanceMatrix.needsUpdate = true;
    },
    /** Drawn once while the game loads. */
    warm(on: boolean) { object.visible = right.mesh.visible = left.mesh.visible = flash.visible = on; },
  };
}
