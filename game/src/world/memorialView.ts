/** Draws the case on the back wall of the fire hall: the axe of a firefighter who died, behind glass, with a brass plate under it and the helmet on top. Broken, some of the glass stays in the frame and the rest lies on the floor. */
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, Group, LatheGeometry, Matrix4, Mesh, MeshStandardNodeMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, SphereGeometry, TorusGeometry, Vector2, Vector3, type Object3D } from 'three/webgpu';
import { whole, type Bit } from '../camp/wildView';
import { clearGlass, paneShape } from './leaves';
import { PANE, PLATE } from './station';

const W = PANE.half, H = PANE.high, F = 0.055, BACK = -0.045, FRONT = PANE.out, WOOD = '#4b2d1a', EDGE = '#61402a', FELT = '#1f3a2c', IRON = '#2b2c2d', LEATHER = '#1b1a19', BRASS = '#a5853f';
const box = (w: number, h: number, d: number, x: number, y: number, z: number): BufferGeometry => new BoxGeometry(w, h, d).translate(x, y, z);
/** The same bits of glass every time. */
const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** An old leather helmet, its long brim to the back (-z), standing on 0. */
function helmet(): Bit[] {
  const brim = new LatheGeometry([[0.1, 0.02], [0.128, 0.013], [0.152, 0.004], [0.154, 0], [0.126, 0.007], [0.1, 0.012]].map(([x, y]) => new Vector2(x, y)), 36), p = brim.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), out = (r - 0.1) / 0.054, tail = Math.max(0, -z / r) ** 2; p.setXYZ(i, x * 0.98, p.getY(i) + 0.012 - tail * out * 0.018, z * 1.22 - tail * out * 0.075); } brim.computeVertexNormals();
  const dome = new SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.1, 0.125, 0.124).translate(0, 0.024, 0), out: Bit[] = [[brim, LEATHER], [dome, LEATHER], [new CylinderGeometry(0.1015, 0.1015, 0.012, 30).scale(1, 1, 1.235).translate(0, 0.034, 0), '#2c2620']];
  for (const turn of [0, Math.PI / 4, Math.PI / 2, -Math.PI / 4]) out.push([new TorusGeometry(1, 0.045, 5, 22, Math.PI).rotateY(turn).scale(0.101, 0.127, 0.125).translate(0, 0.024, 0), '#242220']);
  out.push([box(0.012, 0.02, 0.19, 0, 0.152, -0.004), '#242220'], [new SphereGeometry(0.012, 10, 8).translate(0, 0.16, 0.09), BRASS]);
  // the shield on the front leans back against the dome
  const lean = new Matrix4().makeRotationX(-0.24).setPosition(0, 0.092, 0.127); out.push([box(0.074, 0.088, 0.006, 0, 0, 0).applyMatrix4(lean), '#6d1c15'], [box(0.082, 0.012, 0.009, 0, 0.044, 0).applyMatrix4(lean), BRASS], [box(0.03, 0.03, 0.009, 0, -0.004, 0.001).applyMatrix4(lean), BRASS]); return out;
}
function wood(): Bit[] {
  const deep = FRONT - BACK + 0.012, mid = (FRONT + BACK) / 2, out: Bit[] = [[box(2 * W, 2 * H, 0.008, 0, 0, BACK), FELT]];
  for (const s of [-1, 1]) out.push([box(F, 2 * H + 2 * F, deep, s * (W + F / 2), 0, mid), WOOD], [box(0.012, 2 * H, 0.014, s * (W - 0.006), 0, FRONT - 0.016), EDGE], [box(2 * W, F, deep, 0, s * (H + F / 2), mid), WOOD], [box(2 * W, 0.012, 0.014, 0, s * (H - 0.006), FRONT - 0.016), EDGE]);
  // the top is a small mantel, the bottom a sill
  out.push([box(2 * W + 2 * F + 0.1, 0.03, 0.31, 0, H + F + 0.015, BACK + 0.155), EDGE], [box(2 * W + 2 * F + 0.05, 0.02, 0.25, 0, H + F - 0.01, BACK + 0.125), WOOD], [box(2 * W + 2 * F + 0.05, 0.022, 0.21, 0, -H - F - 0.011, BACK + 0.105), EDGE]);
  for (const x of [-0.2, 0.26]) out.push([box(0.018, 0.02, 0.075, x, -0.034, 0.0), IRON], [box(0.018, 0.045, 0.012, x, -0.016, 0.04), IRON]); return out;
}
/** Teeth of glass that stay in the frame, and what fell: on the floor of the hall and a little in the case. `drop`: how far down the floor is. */
function splinters(drop: number): BufferGeometry {
  const rnd = luck(4711), at: number[] = [], tri = (...p: [number, number, number][]) => { for (const q of p) at.push(...q); };
  for (let x = -W; x < W; ) { const w = 0.03 + rnd() ** 2 * 0.24, x1 = Math.min(W, x + w); for (const s of [-1, 1]) if (rnd() < 0.8) tri([x, s * H, FRONT], [x1, s * H, FRONT], [Math.max(-W, Math.min(W, x + (x1 - x) * (rnd() * 2.6 - 0.8))), s * (H - 0.02 - rnd() ** 3 * 0.2), FRONT]); x = x1; }
  for (let y = -H; y < H; ) { const h = 0.03 + rnd() ** 2 * 0.2, y1 = Math.min(H, y + h); for (const s of [-1, 1]) if (rnd() < 0.8) tri([s * W, y, FRONT], [s * W, y1, FRONT], [s * (W - 0.02 - rnd() ** 3 * 0.24), Math.max(-H, Math.min(H, y + (y1 - y) * (rnd() * 2.6 - 0.8))), FRONT]); y = y1; }
  const lie = (x: number, y: number, z: number, big: number) => { const a = rnd() * 6.3; tri(...([0, 1.7 + rnd() * 0.7, 3.6 + rnd() * 1.2].map((k) => [x + Math.cos(a + k) * big * (0.5 + rnd() * 0.5), y + rnd() * 0.004, z + Math.sin(a + k) * big * (0.5 + rnd() * 0.5)]) as [number, number, number][])); };
  for (let i = 0; i < 64; i++) lie((rnd() + rnd() - 1) * 0.85, 0.004 - drop, 0.1 + rnd() * rnd() * 0.85, i < 14 ? 0.05 + rnd() * 0.05 : 0.012 + rnd() * 0.025); for (let i = 0; i < 12; i++) lie((rnd() - 0.5) * 2 * W * 0.9, -H + 0.004, 0.02 + rnd() * 0.08, 0.014 + rnd() * 0.025);
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); g.computeVertexNormals(); return g;
}
function plate(): Mesh {
  const paper = document.createElement('canvas'), pen = paper.getContext('2d')!; paper.width = 384; paper.height = 128; const shine = pen.createLinearGradient(0, 0, 384, 128); shine.addColorStop(0, '#8a6c30'); shine.addColorStop(0.45, '#c9a95c'); shine.addColorStop(1, '#8f7134'); pen.fillStyle = shine; pen.fillRect(0, 0, 384, 128);
  pen.strokeStyle = '#4d3a17'; pen.lineWidth = 3; pen.strokeRect(9, 9, 366, 110); pen.fillStyle = '#2c2009'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; const two = PLATE.length < 3; /* with a name there are three lines, a little smaller */ PLATE.forEach((line, i) => { pen.font = `600 ${i ? (two ? 32 : 28) : two ? 40 : 30}px Georgia, serif`; pen.fillText(i ? line : line.toUpperCase(), 192, two ? [48, 90][i] : [34, 66, 98][i], 340); });
  for (const x of [22, 362]) { pen.beginPath(); pen.arc(x, 64, 5, 0, 7); pen.fill(); } const map = new CanvasTexture(paper); map.colorSpace = SRGBColorSpace; map.anisotropy = 4; const m = new Mesh(new PlaneGeometry(0.24, 0.08), new MeshStandardNodeMaterial({ map, roughness: 0.42, metalness: 0.35 })); m.position.set(0.05, -0.19, BACK + 0.007); return m;
}
/** `at`: the middle of the axe. `axe`: as it is held, its handle up. `floor`: how high the floor of the hall is. */
export function createMemorial(at: { x: number; y: number; z: number; yaw: number } | null, axe: Object3D, floor: number) {
  const object = new Group(), it = new Group(), o = axe.clone(); object.name = 'the axe behind glass'; object.visible = !!at; if (at) { object.position.set(at.x, at.y, at.z); object.rotation.y = at.yaw; }
  const body = new Mesh(whole([...wood(), ...helmet().map(([g, c]): Bit => [g.applyMatrix4(new Matrix4().makeRotationY(0.16).scale(new Vector3(1.22, 1.16, 1.22)).setPosition(0.02, H + F + 0.03, 0.09)), c])]), new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.62 }));
  const glass = new Mesh(paneShape([{ x0: -W, x1: W, y0: -H, y1: H, luck: 0.4 }]), clearGlass()), bits = new Mesh(splinters(at ? at.y - floor : 1.6), new MeshStandardNodeMaterial({ color: '#c3d2cf', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.3, side: 2, depthWrite: false })); glass.position.z = FRONT;
  o.visible = true; o.position.set(0, 0, 0); o.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, 0, -1), new Vector3(-1, 0, 0), new Vector3(0, 1, 0))).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.2)); it.position.set(0.05, 0, 0.005); it.add(o);
  object.add(body, plate(), it, glass, bits); for (const m of [body, ...it.children]) m.traverse((q) => { if (q instanceof Mesh) { q.castShadow = q.receiveShadow = true; q.frustumCulled = true; } }); bits.receiveShadow = true;
  return { object, show(now: 'shut' | 'open' | 'empty') { it.visible = now !== 'empty'; glass.visible = now === 'shut'; bits.visible = now !== 'shut'; } };
}
