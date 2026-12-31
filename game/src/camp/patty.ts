/** A patty of ground meat, and how it looks on its way from raw to burnt: red and wet, then pale from the rim in, then brown and shiny with the marks of the grate, and at last black, dry and cracked. Everything goes slowly from one into the next. How far it is comes from `recipes.ts`. */
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardNodeMaterial, type Node } from 'three/webgpu';
import { cameraViewMatrix, clamp, cos, float, length, max, mix, modelWorldMatrix, mx_noise_float, normalLocal, normalize, positionLocal, smoothstep, uniform, vec3, vec4 } from 'three/tsl';

/** Half as wide as it is, and how thick (m). */
export const WIDE = 0.054, THICK = 0.021;
/** The bars of a grate are this far apart (m). */
const BARS = 0.0225;
/** A little noise in a line, the same every time. */
const wave = (a: number, seed: number) => 0.5 * Math.sin(a * 2 + seed) + 0.3 * Math.sin(a * 3 + seed * 2.3) + 0.2 * Math.sin(a * 7 + seed * 1.7);
/** Pressed flat between two hands: not quite round, thinner at the rim, and split a little there. */
export function pattyShape(seed = 0): BufferGeometry {
  const around = 44, line: [number, number][] = [[0, 1], [0.3, 1.02], [0.58, 1], [0.8, 0.95], [0.93, 0.82], [0.995, 0.6], [1, 0.38], [0.96, 0.16], [0.86, 0.02], [0.5, 0], [0, 0]], at: number[] = [], index: number[] = [];
  for (const [r, h] of line) for (let i = 0; i <= around; i++) {
    const a = ((i % around) / around) * Math.PI * 2, out = r * WIDE * (1 + 0.035 * wave(a, seed) + (r > 0.9 ? 0.02 * Math.sin(a * 13 + seed * 5) : 0)), lump = h > 0.5 ? 0.0011 * Math.sin(a * 5 + r * 9 + seed) + 0.0008 * Math.sin(a * 9 - r * 14 + seed * 3) : 0;
    at.push(out * Math.cos(a), h * THICK + lump * Math.min(1, r * 3), out * Math.sin(a));
  }
  for (let j = 0; j < line.length - 1; j++) for (let i = 0; i < around; i++) { const a = j * (around + 1) + i, b = a + around + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  const n = g.getAttribute('normal'); for (let j = 0; j < line.length; j++) { const a = j * (around + 1), b = a + around, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); if (!j || j === line.length - 1) for (let i = 0; i <= around; i++) n.setXYZ(a + i, 0, j ? -1 : 1, 0); } // no seam, and no point in the middle
  return g;
}
const c = (hex: string) => { const { r, g, b } = new Color(hex).multiplyScalar(0.42); return vec3(r, g, b); };
/** `done`: 0 raw, 1 as it should be. `char`: from then on, 0 to 1 black. `seed`: no two are the same. */
export function pattySkin(done = 0, char = 0, seed = 0, marked = true) {
  const k = uniform(done), burnt = uniform(char), p = positionLocal, at = p.add(vec3(seed * 0.7, seed * 1.3, seed * 0.4)), m = new MeshStandardNodeMaterial();
  const from = length(p.xz).div(WIDE), soft = mx_noise_float(at.mul(62)), grain = mx_noise_float(at.mul(330)), fine = mx_noise_float(at.mul(720).add(5));
  // the heat comes in from the rim and from below
  const inward = float(1).sub(from).mul(0.55).add(p.y.div(THICK).mul(0.12)), cooked = smoothstep(0, 1, k.mul(1.68).sub(inward).add(soft.mul(0.16))) as Node<'float'>, brown = smoothstep(0.5, 1.12, k.mul(1.3).sub(inward.mul(0.45)).add(soft.mul(0.2)).add(grain.mul(0.1))) as Node<'float'>, black = smoothstep(0, 1, burnt.mul(1.9).sub(inward.mul(1.25)).add(soft.mul(0.28))) as Node<'float'>;
  const fat = smoothstep(0.26, 0.5, grain) as Node<'float'>, bits = smoothstep(0.42, 0.56, mx_noise_float(at.mul(210).add(31))) as Node<'float'>;
  const raw = mix(mix(c('#8f2529'), c('#bd4a47'), soft.mul(0.5).add(0.5).add(fine.mul(0.25))), c('#e7c3b4'), fat.mul(0.6)), pale = mix(c('#9c7867'), c('#bb9c86'), grain.mul(0.5).add(0.5)), crust = mix(mix(c('#7d4a28'), c('#4c2814'), soft.mul(0.6).add(0.5)), c('#9c6334'), fat.mul(0.55)), coal = mix(c('#0c0908'), c('#1f1a18'), grain.mul(0.5).add(0.5));
  const green = mix(c('#3d5a26'), c('#2a2f17'), cooked); // the nettle in it
  // the grate, on both sides: you turned it over while nobody looked
  const stripe = smoothstep(0.62, 0.93, cos(p.x.add(soft.mul(0.0016)).mul((Math.PI * 2) / BARS))).mul(smoothstep(0.62, 1.02, k)).mul(smoothstep(1.02, 0.86, from)).mul(marked ? 1 : 0) as Node<'float'>;
  let color = mix(raw, pale, cooked); color = mix(color, crust, brown); color = mix(color, green, bits.mul(0.62)); color = mix(color, c('#1b0d06'), stripe.mul(0.82));
  // dry cracks, with a gray edge
  const line = mx_noise_float(at.mul(118).add(9)).abs().add(mx_noise_float(at.mul(260)).mul(0.05)), crack = smoothstep(0.055, 0.0, line).mul(black) as Node<'float'>, ash = smoothstep(0.13, 0.05, line).mul(black).mul(0.35) as Node<'float'>;
  color = mix(mix(mix(color, coal, black.mul(0.97)), c('#57504a'), ash), c('#030202'), crack); m.colorNode = vec4(color, 1);
  // small lumps of ground meat, worked out from the same noise a hair further on
  const height = (q: Node<'vec3'>) => mx_noise_float(q.mul(330)).mul(0.0011).add(mx_noise_float(q.mul(118).add(9)).abs().clamp(0, 0.08).mul(black.mul(0.03))), h = 0.0007, h0 = height(at as Node<'vec3'>);
  const slope = vec3(height(at.add(vec3(h, 0, 0)) as Node<'vec3'>).sub(h0), height(at.add(vec3(0, h, 0)) as Node<'vec3'>).sub(h0), height(at.add(vec3(0, 0, h)) as Node<'vec3'>).sub(h0)).div(h), bumped = normalize(normalLocal.sub(slope.mul(mix(float(0.85), float(1.25), max(brown, black)))));
  m.normalNode = normalize(cameraViewMatrix.mul(vec4(modelWorldMatrix.mul(vec4(bumped, 0)).xyz, 0)).xyz);
  // wet, then shiny with fat, then dry
  const wet = mix(float(0.4), mix(float(0.52), float(0.36), smoothstep(-0.1, 0.35, soft)), brown); m.roughnessNode = clamp(mix(wet, float(0.97), black), 0.05, 1); m.metalness = 0;
  return { material: m, /** How far it is now. */ set(to: number, coal_: number) { k.value = to; burnt.value = coal_; } };
}
/** It draws together as it cooks, and gets a little higher. Then it dries out. */
export const shrinks = (done: number, char: number): [number, number] => [1 - 0.11 * Math.min(1, done) - 0.05 * char, 1 + 0.2 * Math.min(1, done) - 0.24 * char];
const SHAPES = new Map<number, BufferGeometry>(), shapeOf = (n: number) => { let g = SHAPES.get(n); if (!g) SHAPES.set(n, (g = pattyShape(n * 1.9))); return g; };
/** One to look at. `n`: which one. */
export function patty(done: number, char: number, n = 0): { mesh: Mesh; set(done: number, char: number): void; drop(): void } {
  const skin = pattySkin(done, char, n * 0.31), mesh = new Mesh(shapeOf(n % 4), skin.material), set = (d: number, b: number) => { skin.set(d, b); const [w, h] = shrinks(d, b); mesh.scale.set(w, h, w); }; mesh.name = 'patty'; mesh.receiveShadow = true; set(done, char); return { mesh, set, drop: () => skin.material.dispose() };
}
