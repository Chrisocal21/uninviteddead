/** What lies straight on the grate: a patty of ground meat, a skewer, a flatbread. And how it looks on its way from raw to burnt: red and wet, then pale from the rim in, then brown and shiny with the marks of the grate, and at last black, dry and cracked. Everything goes slowly from one into the next. How far it is comes from `recipes.ts`. */
import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardNodeMaterial, Vector3, type Node, type Object3D } from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cut } from './broth';
import { cameraViewMatrix, clamp, cos, float, length, max, mix, modelWorldMatrix, mx_noise_float, normalLocal, normalize, positionLocal, smoothstep, uniform, vec3, vec4 } from 'three/tsl';

/** Half as wide as it is, and how thick (m). */
export const WIDE = 0.064, THICK = 0.022;
/** The bars of a grate are this far apart (m). */
const BARS = 0.0225;
/** A little noise in a line, the same every time. */
const wave = (a: number, seed: number) => 0.5 * Math.sin(a * 2 + seed) + 0.3 * Math.sin(a * 3 + seed * 2.3) + 0.2 * Math.sin(a * 7 + seed * 1.7);
/** Pressed flat between two hands: not quite round, thinner at the rim, and split a little there. */
export function pattyShape(seed = 0, wide = WIDE, thick = THICK): BufferGeometry {
  const around = 44, line: [number, number][] = [[0, 1], [0.3, 1.02], [0.58, 1], [0.8, 0.95], [0.93, 0.82], [0.995, 0.6], [1, 0.38], [0.96, 0.16], [0.86, 0.02], [0.5, 0], [0, 0]], at: number[] = [], index: number[] = [];
  for (const [r, h] of line) for (let i = 0; i <= around; i++) {
    const a = ((i % around) / around) * Math.PI * 2, out = r * wide * (1 + 0.035 * wave(a, seed) + (r > 0.9 ? 0.02 * Math.sin(a * 13 + seed * 5) : 0)), lump = h > 0.5 ? 0.0011 * Math.sin(a * 5 + r * 9 + seed) + 0.0008 * Math.sin(a * 9 - r * 14 + seed * 3) : 0;
    at.push(out * Math.cos(a), h * thick + lump * Math.min(1, r * 3), out * Math.sin(a));
  }
  for (let j = 0; j < line.length - 1; j++) for (let i = 0; i < around; i++) { const a = j * (around + 1) + i, b = a + around + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  const n = g.getAttribute('normal'); for (let j = 0; j < line.length; j++) { const a = j * (around + 1), b = a + around, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); if (!j || j === line.length - 1) for (let i = 0; i <= around; i++) n.setXYZ(a + i, 0, j ? -1 : 1, 0); } // no seam, and no point in the middle
  return g;
}
const c = (hex: string) => { const { r, g, b } = new Color(hex).multiplyScalar(0.42); return vec3(r, g, b); };
/** What it is made of, raw, half done and brown: two colors each, and a third for the light bits in it. */
type Stuff = { raw: [string, string, string]; pale: [string, string]; brown: [string, string, string]; /** Green bits in it. */ green?: true; /** How coarse it is, against ground meat. */ coarse: number };
const STUFF = {
  meat: { raw: ['#8f2529', '#bd4a47', '#dcb3a4'], pale: ['#9c7867', '#bb9c86'], brown: ['#7d4a28', '#4c2814', '#9c6334'], green: true, coarse: 1 },
  cut: { raw: ['#7f1f24', '#a93a3a', '#d8a698'], pale: ['#94705f', '#b08f7a'], brown: ['#74421f', '#43220f', '#94592c'], coarse: 0.55 },
  onion: { raw: ['#e6dcc2', '#d6c79c', '#f0ead6'], pale: ['#e6d3a0', '#d0b472'], brown: ['#a9713a', '#6e3f1c', '#cf9a55'], coarse: 0.5 },
  dough: { raw: ['#d9cca8', '#c8b88e', '#e4dabb'], pale: ['#e2d3a8', '#d5c08c'], brown: ['#c08c4a', '#8a5526', '#dcb274'], coarse: 0.6 },
} as const satisfies Record<string, Stuff>;
/** `done`: 0 raw, 1 as it should be. `char`: from then on, 0 to 1 black. `seed`: no two are the same. `disc`: how wide it is if it is round and flat, so the heat comes in from its rim. */
export function pattySkin(done = 0, char = 0, seed = 0, marked = true, of: keyof typeof STUFF = 'meat', disc: number | null = WIDE, thick = THICK) {
  const { raw: R, pale: P, brown: B, green: bitty, coarse } = STUFF[of] as Stuff;
  const k = uniform(done), burnt = uniform(char), p = positionLocal, m = new MeshStandardNodeMaterial();
  // both as values and not as fixed numbers: or each one gets a program of its own, and the game stops for seconds while that is made
  const at = p.add(uniform(new Vector3(seed * 0.7, seed * 1.3, seed * 0.4))), marks = uniform(marked ? 1 : 0);
  const from = (disc ? length(p.xz).div(disc) : float(0.5)) as Node<'float'>, soft = mx_noise_float(at.mul(62)), grain = mx_noise_float(at.mul(330 * coarse)), fine = mx_noise_float(at.mul(720).add(5));
  // the heat comes in from the rim and from below
  const inward = float(1).sub(from).mul(0.55).add(disc ? p.y.div(thick).mul(0.12) : float(0)), cooked = smoothstep(0, 1, k.mul(1.68).sub(inward).add(soft.mul(0.16))) as Node<'float'>, brown = smoothstep(0.5, 1.12, k.mul(1.3).sub(inward.mul(0.45)).add(soft.mul(0.2)).add(grain.mul(0.1))) as Node<'float'>, black = smoothstep(0, 1, burnt.mul(1.9).sub(inward.mul(1.25)).add(soft.mul(0.28))) as Node<'float'>;
  const fat = smoothstep(0.26, 0.5, grain) as Node<'float'>, bits = smoothstep(0.42, 0.56, mx_noise_float(at.mul(210).add(31))) as Node<'float'>;
  const raw = mix(mix(c(R[0]), c(R[1]), soft.mul(0.5).add(0.5).add(fine.mul(0.25))), c(R[2]), fat.mul(0.55)), pale = mix(c(P[0]), c(P[1]), grain.mul(0.5).add(0.5)), crust = mix(mix(c(B[0]), c(B[1]), soft.mul(0.6).add(0.5)), c(B[2]), fat.mul(0.55)), coal = mix(c('#0c0908'), c('#1f1a18'), grain.mul(0.5).add(0.5));
  const green = mix(c('#3d5a26'), c('#2a2f17'), cooked); // the nettle in it
  // the grate, on both sides: you turned it over while nobody looked
  const stripe = smoothstep(0.62, 0.93, cos(p.z.add(soft.mul(0.0016)).mul((Math.PI * 2) / BARS))).mul(smoothstep(0.62, 1.02, k)).mul(smoothstep(1.02, 0.86, from)).mul(marks) as Node<'float'>;
  let color = mix(raw, pale, cooked); color = mix(color, crust, brown); if (bitty) color = mix(color, green, bits.mul(0.62)); color = mix(color, c('#1b0d06'), stripe.mul(0.82));
  // dry cracks, with a gray edge
  const line = mx_noise_float(at.mul(118).add(9)).abs().add(mx_noise_float(at.mul(260)).mul(0.05)), crack = smoothstep(0.055, 0.0, line).mul(black) as Node<'float'>, ash = smoothstep(0.13, 0.05, line).mul(black).mul(0.35) as Node<'float'>;
  color = mix(mix(mix(color, coal, black.mul(0.97)), c('#57504a'), ash), c('#030202'), crack); m.colorNode = vec4(color, 1);
  // small lumps of ground meat, worked out from the same noise a hair further on
  const height = (q: Node<'vec3'>) => mx_noise_float(q.mul(330 * coarse)).mul(0.0008).add(mx_noise_float(q.mul(118).add(9)).abs().clamp(0, 0.08).mul(black.mul(0.03))), h = 0.0007, h0 = height(at as Node<'vec3'>);
  const slope = vec3(height(at.add(vec3(h, 0, 0)) as Node<'vec3'>).sub(h0), height(at.add(vec3(0, h, 0)) as Node<'vec3'>).sub(h0), height(at.add(vec3(0, 0, h)) as Node<'vec3'>).sub(h0)).div(h), bumped = normalize(normalLocal.sub(slope.mul(mix(float(0.85), float(1.25), max(brown, black)))));
  m.normalNode = normalize(cameraViewMatrix.mul(vec4(modelWorldMatrix.mul(vec4(bumped, 0)).xyz, 0)).xyz);
  // wet, then shiny with fat, then dry
  const wet = mix(float(0.4), mix(float(0.52), float(0.36), smoothstep(-0.1, 0.35, soft)), brown); m.roughnessNode = clamp(mix(wet, float(0.97), black), 0.05, 1); m.metalness = 0;
  return { material: m, /** How far it is now. */ set(to: number, coal_: number) { k.value = to; burnt.value = coal_; } };
}
/** It draws together as it cooks, and gets a little higher. Then it dries out. */
export const shrinks = (done: number, char: number): [number, number] => [1 - 0.11 * Math.min(1, done) - 0.05 * char, 1 + 0.2 * Math.min(1, done) - 0.24 * char];
const SHAPES = new Map<string, BufferGeometry>(), shapeOf = (key: string, make: () => BufferGeometry) => { let g = SHAPES.get(key); if (!g) SHAPES.set(key, (g = make())); return g; };
/** Something on the grate: how far it is, and gone again. */
export type Piece = { mesh: Object3D; set(done: number, char: number): void; drop(): void; materials: MeshStandardNodeMaterial[] };
/** One to look at. `n`: which one. `marked`: it lies on a grate, and shows it. */
export function patty(done: number, char: number, n = 0, marked = true): Piece {
  const skin = pattySkin(done, char, n * 0.31, marked), mesh = new Mesh(shapeOf(`patty ${n % 4}`, () => pattyShape((n % 4) * 1.9)), skin.material), set = (d: number, b: number) => { skin.set(d, b); const [w, h] = shrinks(d, b); mesh.scale.set(w, h, w); }; mesh.name = 'patty'; mesh.receiveShadow = true; set(done, char); return { mesh, set, drop: () => skin.material.dispose(), materials: [skin.material] };
}
/** Flatbread: thin, and it blows up a little. */
export const FLAT = 0.082;
export function flatbread(done: number, char: number, n = 0): Piece {
  const skin = pattySkin(done, char, 3 + n * 0.37, false, 'dough', FLAT, 0.011), mesh = new Mesh(shapeOf(`bread ${n % 3}`, () => pattyShape(5 + (n % 3) * 2.3, FLAT, 0.011)), skin.material), set = (d: number, b: number) => { skin.set(d, b); mesh.scale.set(1 - 0.03 * d, 1 + 0.75 * d - 0.4 * b, 1 - 0.03 * d); }; mesh.receiveShadow = true; set(done, char); return { mesh, set, drop: () => skin.material.dispose(), materials: [skin.material] };
}
/** Hardtack: square, thick and flat, with rows of holes pricked in it, so it dries through and does not rise. */
export const TACK = { wide: 0.072, thick: 0.013 } as const;
let pricked: MeshStandardNodeMaterial | null = null;
export function hardtack(done: number, char: number, n = 0): Piece {
  const skin = pattySkin(done, char, 7 + n * 0.41, false, 'dough', null, TACK.thick), { wide, thick } = TACK, mesh = new Mesh(shapeOf('tack', () => { const g = new BoxGeometry(wide, thick, wide, 6, 1, 6).translate(0, thick / 2, 0), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (wide / 2), z = p.getZ(i) / (wide / 2), k = 1 - 0.07 * (x * z) ** 2; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; }), skin.material), set = (d: number, b: number) => skin.set(0.72 * d, b);
  const holes = new Mesh(shapeOf('tack holes', () => mergeGeometries(Array.from({ length: 16 }, (_, i) => new CylinderGeometry(0.0021, 0.0021, 0.0006, 8).translate(((i % 4) - 1.5) * 0.0155, thick + 0.0001, (Math.floor(i / 4) - 1.5) * 0.0155)))!), (pricked ??= new MeshStandardNodeMaterial({ color: new Color('#4a2f18').multiplyScalar(0.42), roughness: 1 }))); mesh.add(holes); mesh.receiveShadow = true; set(done, char); return { mesh, set, drop: () => skin.material.dispose(), materials: [skin.material] };
}
/** Meat and onion in turns on a peeled stick, along x, with its thick end out (+x). */
export function onStick(done: number, char: number, n = 0): Piece {
  const meat = pattySkin(done, char, 7 + n * 0.41, false, 'cut', null), onion = pattySkin(done, char, 11 + n * 0.53, false, 'onion', null), wood = new MeshStandardNodeMaterial({ color: new Color('#a98a5c').multiplyScalar(0.42), roughness: 0.8 }), all = new Group();
  const some = (from: number) => shapeOf(`stick ${n % 3} ${from}`, () => mergeGeometries(Array.from({ length: 9 }, (_, i) => i).filter((i) => i % 2 === from).map((i) => cut(from ? 0.0105 : 0.0135, i * 1.7 + n, from ? 0.95 : 0.92).scale(from ? 0.36 : 0.85, 1, 1).rotateX(i * 1.3 + n).translate(-0.078 + i * 0.0182, 0, 0)))!);
  const body = new Group(); body.add(new Mesh(some(0), meat.material), new Mesh(some(1), onion.material)); const stick = new Mesh(shapeOf('stick', () => new CylinderGeometry(0.0021, 0.0032, 0.27, 7).rotateZ(-Math.PI / 2).translate(0.012, 0, 0)), wood); for (const m of [...body.children, stick] as Mesh[]) m.receiveShadow = true; all.add(body, stick); all.position.y = 0.0125; const out = new Group(); out.add(all);
  const set = (d: number, b: number) => { meat.set(d, b); onion.set(d, b); const w = 1 - 0.1 * Math.min(1, d) - 0.07 * b; body.scale.set(1, w, w); }; set(done, char); return { mesh: out, set, drop: () => { meat.material.dispose(); onion.material.dispose(); wood.dispose(); }, materials: [meat.material, onion.material] };
}
