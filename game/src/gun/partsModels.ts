/** Every weapon part as a model, true to size, in the terms of the place it goes on: -z towards the muzzle, or the edge of a blade, and +y up. And each of them lying loose, for the pack and the hand. */
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fuse } from './fuse';
import type { ModId, On } from './parts';
import { coat, even, glass, plain, stuff } from './partsPaint';
import { bodyOf, blend, coil, cord, lump, onto, pipe, rolled, sleeve, strip, sweep, thicker, wound, type Body } from './partsShapes';
import type { HeldId, MeleeId } from './rules';
import { box, profile, type Corner } from './weaponGeometry';

type At = [number, number, number];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const put = (g: THREE.Object3D, geometry: THREE.BufferGeometry, m: THREE.Material, at: At = [0, 0, 0], turn: At = [0, 0, 0]) => { const o = new THREE.Mesh(geometry, m); o.position.set(...at); o.rotation.set(...turn); g.add(o); return o; };
/** A block with soft edges. Small ones need fewer faces for that. */
const softBox = (g: THREE.Object3D, size: At, r: number, m: THREE.Material, at: At) => put(g, new RoundedBoxGeometry(...size, r > 0.003 ? 3 : r > 0.0012 ? 2 : 1, r), m, at);
const rod = (g: THREE.Object3D, r: number, long: number, m: THREE.Material, at: At, turn: At = [Math.PI / 2, 0, 0], r2 = r) => put(g, new THREE.CylinderGeometry(r2, r, long, 20), m, at, turn);
/** Turned on a lathe round y: [how far out, how high], in either direction: the solid side is found here. */
function lathe(points: [number, number][], n = 32): THREE.BufferGeometry {
  const all = [...points, [0, points[points.length - 1][1]], [0, points[0][1]]], area = all.reduce((s, [r, y], i) => { const [r2, y2] = all[(i + 1) % all.length]; return s + r * y2 - r2 * y; }, 0);
  const g = new THREE.LatheGeometry((area < 0 ? [...points].reverse() : points).map(([r, y]) => new THREE.Vector2(r, y)), n); g.userData.upright = true; return g;
}
/** The same round z: [how far out, where along z]. */
const turned = (g: THREE.Object3D, points: [number, number][], m: THREE.Material, at: At = [0, 0, 0], n = 32) => put(g, lathe(points, n), m, at, [Math.PI / 2, 0, 0]);
/** A frame with a window in it, across the barrel: how wide, high and round outside and inside, and how deep. */
function hoop(g: THREE.Object3D, m: THREE.Material, [w, h, r]: At, [iw, ih, ir]: At, deep: number, at: At) {
  const round = <T extends THREE.Path>(p: T, w: number, h: number, r: number): T => { const x = w / 2, y = h / 2; p.moveTo(-x + r, -y); p.lineTo(x - r, -y); p.quadraticCurveTo(x, -y, x, -y + r); p.lineTo(x, y - r); p.quadraticCurveTo(x, y, x - r, y); p.lineTo(-x + r, y); p.quadraticCurveTo(-x, y, -x, y - r); p.lineTo(-x, -y + r); p.quadraticCurveTo(-x, -y, -x + r, -y); return p; };
  const s = round(new THREE.Shape(), w, h, r), b = 0.0007; s.holes.push(round(new THREE.Path(), iw, ih, ir)); const e = new THREE.ExtrudeGeometry(s, { depth: deep - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 8 }); e.translate(0, 0, -(deep - b * 2) / 2);
  const geometry = toCreasedNormals(e, Math.PI / 4); geometry.userData.deep = true; return put(g, geometry, m, at);
}
const nail = (g: THREE.Object3D, at: At, turn: At = [0, 0, 0]) => { put(g, new THREE.CylinderGeometry(0.0026, 0.0028, 0.0009, 12), stuff('scrap'), at, turn); };
/** One shell, its brass at the bottom. */
function shell(g: THREE.Object3D, at: At, turn: At = [0, 0, 0], green = false) {
  const o = new THREE.Group(); o.position.set(...at); o.rotation.set(...turn); g.add(o); const r = 0.0098;
  put(o, new THREE.CylinderGeometry(r, r, 0.046, 18), plain(green ? 'hullGreen' : 'hull'), [0, 0.006, 0]); put(o, new THREE.CylinderGeometry(r + 0.0003, r + 0.0003, 0.013, 18), plain('brass'), [0, -0.0215, 0]); put(o, new THREE.CylinderGeometry(r + 0.0014, r + 0.0014, 0.0018, 18), plain('brass'), [0, -0.0285, 0]);
  put(o, new THREE.CylinderGeometry(r * 0.62, r * 0.9, 0.0016, 12), plain(green ? 'hullGreen' : 'hull'), [0, 0.0296, 0]);
}

/** A little window with a red dot in it. `back`: how far back its middle is. */
function dotSight(g: THREE.Object3D, back: number) {
  const b = coat('black'), hole = plain('hole'), wing: Corner[] = [[-0.0215, 0.005, 0.001], [-0.0215, 0.0098, 0.002], [-0.008, 0.0112, 0.004], [0.0105, 0.0245, 0.005], [0.0205, 0.0262, 0.002], [0.0205, 0.005, 0.001]];
  softBox(g, [0.0262, 0.0086, 0.046], 0.0016, b, [0, 0.0043, back]); for (const s of [-1, 1]) profile(g, wing, 0.0027, 0.0008, b).position.set(s * 0.0126, 0, back);
  hoop(g, b, [0.0282, 0.0246, 0.0055], [0.0228, 0.0172, 0.0036], 0.0078, [0, 0.0157, back + WINDOW.z]); put(g, new THREE.PlaneGeometry(0.0232, 0.0176), glass(), [0, 0.0157, back + WINDOW.z + 0.0015]);
  softBox(g, [0.0092, 0.0036, 0.008], 0.0012, b, [0, 0.0098, back + 0.0165]); box(g, [0.003, 0.0016, 0.0005], hole, [0, 0.0102, back + 0.0124]);
  for (const z of [-0.002, 0.0065]) softBox(g, [0.0018, 0.0042, 0.0062], 0.0008, stuff('rubber'), [-0.0136, 0.0052, back + z]);
  for (const [x, y, z, a] of [[0.0137, 0.0056, 0.0045, 0.5], [0.0137, 0.0056, -0.005, 1.4]]) { rod(g, 0.0024, 0.0012, plain('bright'), [x, y, back + z], [0, 0, Math.PI / 2]); box(g, [0.0003, 0.0007, 0.0038], hole, [x + 0.0006, y, back + z]).rotation.x = a; }
  rod(g, 0.0021, 0.001, plain('bright'), [0.0076, 0.0087, back + 0.0155], [0, 0, 0]); box(g, [0.0034, 0.0002, 0.0006], hole, [0.0076, 0.0093, back + 0.0155]).rotation.y = 0.6;
}
/** The window of the dot sight: its middle over the place it goes on, and half its size (m). */
export const WINDOW = { y: 0.0157, z: -0.0152, wide: 0.0102, high: 0.0074 };
/** How far back the dot sight sits on each gun. */
export const DOT_BACK: Partial<Record<HeldId, number>> = { pistol: -0.008, pump: -0.004 };

/** Scrap, cloth and tape round the muzzle. */
function muffler(g: THREE.Object3D, stub = true) {
  if (stub) rod(g, 0.0077, 0.044, plain('bright'), [0, 0, 0.018]); else rod(g, 0.0162, 0.002, plain('hole'), [0, 0, -0.006]);
  turned(g, [[0.0084, 0.0025], [0.0125, 0], [0.0155, -0.004], [0.016, -0.02], [0.0158, -0.08]], stuff('cloth'));
  const y = new THREE.Group(); y.rotation.x = -Math.PI / 2; g.add(y); const lumpy = blend([0, 0.02, 0.045, 0.062, 0.082], [0.0163, 0.0174, 0.0168, 0.0177, 0.0167].map((r) => pipe(r)(0)));
  put(y, wound(thicker(lumpy, -0.0012), { from: 0.001, to: 0.03, turns: 1.6, wide: 0.022, thick: 0.0016, loose: 0.001, seed: 11 }), stuff('cloth')); put(y, wound(lumpy, { from: 0.018, to: 0.079, turns: 3.6, wide: 0.0235, thick: 0.0008, loose: 0.0012, seed: 12, start: 1 }), stuff('tape')); put(y, wound(lumpy, { from: 0.004, to: 0.012, turns: 1.4, wide: 0.012, thick: 0.0011, seed: 13, start: 2.4 }), stuff('tape'));
  turned(g, [[0.0155, -0.074], [0.0176, -0.0755], [0.0181, -0.079], [0.0177, -0.086], [0.0182, -0.093], [0.0176, -0.1], [0.0158, -0.1032], [0.0095, -0.1038], [0.0066, -0.1035], [0.0058, -0.1005]], stuff('scrap')); rod(g, 0.0062, 0.002, plain('hole'), [0, 0, -0.1012]);
  for (const a of [0.6, 2.3, 4.4]) nail(g, [Math.cos(a) * 0.0178, Math.sin(a) * 0.0178, -0.0895], [0, 0, a - Math.PI / 2]);
}
/** A block of steel with slots that let the blast out upward. */
function brake(g: THREE.Object3D, stub = true) {
  const b = coat('black'), hole = plain('hole'); if (stub) rod(g, 0.0077, 0.04, plain('bright'), [0, 0, 0.018]);
  profile(g, [[0.0006, -0.0168, 0.001], [0.0006, 0.0192, 0.002], [0.0265, 0.0192, 0.004], [0.0318, 0.0145, 0.002], [0.0318, -0.0118, 0.004], [0.0275, -0.0168, 0.002]], 0.0278, 0.0019, b);
  for (const z of [-0.0085, -0.0165]) { softBox(g, [0.0152, 0.001, 0.0048], 0.0004, hole, [0, 0.0189, z]); for (const s of [-1, 1]) softBox(g, [0.001, 0.0125, 0.0046], 0.0004, hole, [s * 0.0136, 0.0045, z - 0.001]).rotation.x = 0.24; }
  turned(g, [[0.0082, -0.0312], [0.0084, -0.0326], [0.0068, -0.0328], [0.006, -0.0312]], plain('bright')); rod(g, 0.0062, 0.0012, hole, [0, 0, -0.0317]);
  for (const s of [-1, 1]) { rod(g, 0.0018, 0.0008, plain('bright'), [s * 0.0139, -0.0098, -0.0062], [0, 0, Math.PI / 2]); box(g, [0.0002, 0.0005, 0.0028], hole, [s * 0.0144, -0.0098, -0.0062]).rotation.x = 0.7 * s; } for (const s of [-1, 1]) box(g, [0.0002, 0.0009, 0.016], plain('bright'), [s * 0.0139, -0.0045, -0.018]);
}
/** A short light under the barrel. `lens`: its glass, which glows while it is on. */
function gunLight(g: THREE.Object3D, lens: THREE.Material) {
  const b = coat('black'), hole = plain('hole');
  softBox(g, [0.0296, 0.0062, 0.0285], 0.0014, b, [0, -0.0012, 0.0015]); for (const s of [-1, 1]) softBox(g, [0.0024, 0.0088, 0.0265], 0.0009, b, [s * 0.0146, 0.002, 0.0015]);
  softBox(g, [0.0232, 0.0178, 0.0335], 0.0042, b, [0, -0.0118, 0.0015]); turned(g, [[0.0098, -0.0135], [0.0116, -0.0165], [0.0124, -0.0178], [0.0124, -0.0205], [0.0116, -0.0212], [0.0116, -0.0222], [0.0124, -0.0229], [0.0126, -0.0318], [0.0119, -0.0335], [0.0101, -0.0337], [0.0099, -0.0322]], b, [0, -0.0125, 0]);
  rod(g, 0.0102, 0.0008, lens, [0, -0.0125, -0.0322]); for (const s of [-1, 1]) softBox(g, [0.0052, 0.0075, 0.0095], 0.0018, stuff('rubber'), [s * 0.0094, -0.0105, 0.021]).rotation.y = s * 0.24;
  rod(g, 0.0033, 0.0016, plain('bright'), [-0.0156, -0.0002, 0.004], [0, 0, Math.PI / 2]); box(g, [0.0003, 0.0009, 0.0052], hole, [-0.01645, -0.0002, 0.004]).rotation.x = 0.4; box(g, [0.0002, 0.0016, 0.012], plain('bright'), [0.01165, -0.013, 0]);
}
/** A few flat pieces of scrap, taped to the rail, or only to each other. */
function railWeight(g: THREE.Object3D, loose = false) {
  const s = stuff('scrap'); softBox(g, [0.0225, 0.0052, 0.05], 0.0009, s, [0.0004, -0.0024, 0]); softBox(g, [0.0242, 0.0048, 0.0455], 0.0009, s, [-0.0006, -0.0075, 0.001]).rotation.y = 0.05; softBox(g, [0.021, 0.0056, 0.0425], 0.0009, s, [0.0008, -0.0128, -0.0015]).rotation.y = -0.07;
  const round = new THREE.Group(); round.rotation.x = -Math.PI / 2; round.position.set(0, loose ? -0.0077 : -0.0055, 0); g.add(round); const block = loose ? boxBody(0.0126, 0.0083, 0.0014, 0) : boxBody(0.0143, 0.0112, 0.0018, 0);
  put(round, wound(block, { from: -0.0175, to: -0.009, turns: 2.2, wide: 0.0125, thick: 0.0007, loose: 0.0006, seed: 21 }), stuff('tape')); put(round, wound(block, { from: 0.0085, to: 0.0155, turns: 2.1, wide: 0.0125, thick: 0.0007, loose: 0.0007, seed: 22, start: 2 }), stuff('tape'));
  for (const [x, z] of [[-0.005, 0.0005], [0.0055, -0.0015]]) nail(g, [x, -0.0158, z], [Math.PI, 0, 0]);
}
/** A box to wind something round, its sides half as wide and deep as this, its corners cut by `r`. */
const boxBody = (hx: number, hz: number, r: number, cz: number): Body => { const N = 36, out = new Float32Array(N); for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); out[i] = Math.min(hx / Math.max(c, 1e-6), hz / Math.max(s, 1e-6), (hx + hz - r) / (c + s)); } const g = { x: 0, z: cz, r: out }; return () => g; };

/** The end of a longer magazine under the grip. */
function longMag(g: THREE.Object3D) {
  const b = coat('black'), m = plain('hole'); softBox(g, [0.0222, 0.0485, 0.0362], 0.0022, b, [0, -0.022, 0]); softBox(g, [0.0272, 0.0085, 0.046], 0.0028, b, [0, -0.0485, 0]);
  for (const s of [-1, 1]) for (const z of [-0.0085, 0.0055]) softBox(g, [0.0008, 0.034, 0.0032], 0.0003, m, [s * 0.01115, -0.0225, z]);
  for (let i = 0; i < 4; i++) { rod(g, 0.0017, 0.0007, plain('brass'), [0, -0.0085 - i * 0.0096, 0.0181], [Math.PI / 2, 0, 0]); } box(g, [0.013, 0.0004, 0.0008], m, [0, -0.0528, 0.012]); box(g, [0.013, 0.0004, 0.0008], m, [0, -0.0528, 0.015]);
}
/** A magazine alone, its base plate at the bottom, as it goes into the grip. */
function magazine(g: THREE.Object3D, at: At, turn: At = [0, 0, 0]) {
  const o = new THREE.Group(); o.position.set(...at); o.rotation.set(...turn); g.add(o); const steel = stuff('black'), m = plain('hole');
  softBox(o, [0.0222, 0.0705, 0.0362], 0.0018, steel, [0, 0.0375, 0]); softBox(o, [0.0275, 0.0078, 0.0468], 0.0028, coat('black'), [0, 0, 0]); for (const s of [-1, 1]) for (const z of [-0.0085, 0.0055]) softBox(o, [0.0006, 0.05, 0.003], 0.0002, m, [s * 0.0112, 0.0375, z]);
  for (let i = 0; i < 4; i++) rod(o, 0.0016, 0.0006, plain('brass'), [0, 0.02 + i * 0.0105, 0.0181]);
  box(o, [0.0165, 0.0006, 0.029], m, [0, 0.0729, 0.001]); put(o, new THREE.CapsuleGeometry(0.0046, 0.0145, 4, 14), plain('brass'), [0, 0.0742, -0.001], [Math.PI / 2, 0, 0]); rod(o, 0.0047, 0.0012, plain('brass'), [0, 0.0742, 0.0125]);
}
const taping = (g: THREE.Object3D, y: number) => { const o = new THREE.Group(); o.position.y = y; g.add(o); const b = boxBody(0.0142, 0.0239, 0.0012, 0); put(o, wound(b, { from: 0.0125, to: -0.0135, turns: 3.3, wide: 0.0145, thick: 0.0008, loose: 0.0007, seed: 31, start: 1 }), stuff('tape')); };
/** The second magazine, upside down under the first, with tape round both. */
const tapedMags = (g: THREE.Object3D) => { magazine(g, [0, -0.0042, 0], [Math.PI, 0, 0]); taping(g, -0.0006); };

/** Cloth wound round a grip or a forend, tied off with its ends hanging. `knot`: which side, how far along, and 1 for ends that hang straight down, clear of the fingers. */
function clothWrap(g: THREE.Object3D, on: Body, from: number, to: number, knot: [number, number, number?], sack = false) {
  const m = stuff(sack ? 'burlap' : 'cloth'), long = Math.abs(to - from), wide = sack ? 0.026 : 0.0225, thick = sack ? 0.0019 : 0.0014; put(g, wound(on, { from, to, turns: long / (wide * 0.66), wide, thick, loose: 0.0016, seed: sack ? 41 : 42, start: 0.5, tile: 0.05 }), m);
  const [a, y, down = 0] = knot, p = onto(on, y, a, thick * 1.2), way = v(Math.cos(a), 0, Math.sin(a)), side = v(-Math.sin(a), 0, Math.cos(a)); put(g, lump([0.0085, 0.0075, 0.0065], 43, 0.35), m, p.toArray() as At, [0, -a, 0]);
  for (const [s, l] of [[1, 0.026], [-1, 0.019]]) put(g, strip([p.clone(), p.clone().addScaledVector(side, s * l * (0.4 - 0.2 * down)).addScaledVector(way, 0.0032).add(v(0, -l * 0.4 * down, 0)), p.clone().addScaledVector(side, s * l * (1 - 0.6 * down)).addScaledVector(way, 0.0012 + 0.003 * down).add(v(0, -l * (0.35 + 0.6 * down), 0))], 0.0085, 0.0009, way, { tile: 0.05 }), m);
}
/** Rubber pulled over it, with ribs to hold on to. */
const rubberSleeve = (g: THREE.Object3D, on: Body, from: number, to: number) => { const long = Math.abs(to - from), ribs = Math.round(long / 0.0085); put(g, sleeve(on, { from, to, rows: ribs * 6, tile: 0.08, thick: (k, a) => { const edge = Math.min(k, 1 - k) * long, inside = Math.min(1, Math.max(0, (edge - 0.005) / 0.004)); return 0.0019 + 0.0012 * inside * Math.max(0, Math.sin(k * ribs * Math.PI * 2)) ** 1.5 * (0.75 + 0.25 * Math.sin(a * 3)) + (edge < 0.004 ? 0.0008 : 0); } }), stuff('rubber')); };

/** The plain end of the pump's barrel (m): how thick it is, and how high the line of its sights runs over the middle of it. */
const BARREL = 0.0107, SIGHTS = 0.0216;
/** A tube over the end of the barrel, from behind it to in front of it (z), open at the end. */
function tube(g: THREE.Object3D, from: number, to: number, r0: number, r1: number, deep: number) {
  turned(g, [[r0 - 0.0022, from + 0.0004], [r0, from], [r0 - (r0 - r1) * 0.6, from + (to - from) * 0.4], [r1, to + 0.0014], [r1 - 0.0006, to], [0.0101, to - 0.0004], [0.0096, to + 0.002], [0.0096, to + deep]], stuff('steel'), [0, 0, 0], 40); rod(g, 0.0098, 0.002, plain('hole'), [0, 0, to + deep]); put(g, new THREE.TorusGeometry(0.0111, 0.0007, 8, 40), plain('bright'), [0, 0, to - 0.0001]);
}
/** The bead at the end of the barrel: its top is on the line of the sights, whatever it is made of. */
const bead = (g: THREE.Object3D, z: number, white: boolean, foot = BARREL - 0.0004) => { const r = white ? 0.0046 : 0.0022, m = white ? stuff('white') : plain('brass'), high = SIGHTS + (white ? 0.0003 : 0) - r; put(g, new THREE.SphereGeometry(r, 20, 14), m, [0, high, z]); rod(g, white ? 0.0024 : 0.0015, high - foot, white ? m : stuff('steel'), [0, (high + foot) / 2, z], [0, 0, 0]); };
/** How far out the slotted barrel reaches, and where the beads go, from the end of the plain one (m). */
export const LONG = { slotted: 0.045 }, BEAD = { short: 0.011, slotted: -0.036 } as const;
/** A clamp round the barrel, with its screw. */
function band(g: THREE.Object3D, z: number, r: number) {
  const round = (i: number) => (i / 40) * Math.PI * 2; put(g, sweep(Array.from({ length: 41 }, (_, i) => v(Math.cos(round(i)) * r, Math.sin(round(i)) * r, z)), [[-0.0036, 0], [-0.0036, 0.0011], [0.0036, 0.0011], [0.0036, 0]], { up: (i) => v(Math.cos(round(i)), Math.sin(round(i)), 0), closed: true, tile: 0.08, sharp: true }), stuff('steel'));
  for (const x of [-0.0028, 0.0028]) softBox(g, [0.0034, 0.0072, 0.0072], 0.0009, stuff('steel'), [x, -r - 0.0026, z]); rod(g, 0.0018, 0.0128, plain('bright'), [0, -r - 0.003, z], [0, 0, Math.PI / 2]);
}
function slottedBarrel(g: THREE.Object3D, white: boolean) {
  tube(g, 0.026, -LONG.slotted, BARREL + 0.0021, BARREL + 0.0018, LONG.slotted - 0.0005); band(g, 0.0205, BARREL + 0.0021); bead(g, BEAD.slotted, white, 0.0122);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const a of [0.55, 1.12]) softBox(g, [0.0014, 0.0058, 0.0034], 0.0004, plain('hole'), [s * Math.cos(a) * 0.0122, Math.sin(a) * 0.0122, 0.0085 - i * 0.0102]).rotation.z = s * a;
}
const PEG: [number, number][] = [[0.0001, 0.0425], [0.0062, 0.042], [0.0098, 0.0392], [0.0114, 0.034], [0.0108, 0.021], [0.0104, 0.0095], [0.0122, 0.002], [0.013, -0.004], [0.0001, -0.0045]];
/** A peg of birch in front of your hand, tied on with cord. */
function handStop(g: THREE.Object3D, on: Body, y: number) {
  const o = new THREE.Group(), base = onto(on, y, -Math.PI / 2, 0); o.position.copy(base); g.add(o); // down is -z here
  put(o, lathe(PEG, 24), stuff('wood'), [0, 0, 0], [-Math.PI / 2, 0, 0.3]);
  const c = stuff('cord'); put(g, coil(thicker(on, 0.0002), y - 0.0135, y - 0.0275, 0.0016, { seed: 61 }), c); put(g, coil(thicker(on, 0.0002), y + 0.0135, y + 0.0245, 0.0016, { seed: 62, start: 2 }), c);
  for (const [dx, s] of [[0.0128, 1], [-0.0128, -1]]) put(g, cord([v(dx, y - 0.0205, base.z - 0.0015), v(dx * 1.02, y - 0.008, base.z - 0.0062 - 0.001 * s), v(dx, y + 0.008, base.z - 0.0058), v(dx * 0.9, y + 0.0185, base.z - 0.0012)].reduce<THREE.Vector3[]>((all, p, i, q) => { if (i < q.length - 1) for (let k = 0; k < 6; k++) all.push(p.clone().lerp(q[i + 1], k / 6)); else all.push(p); return all; }, []), 0.0015), c);
}
/** The end of the pump's stock, as `tools/assets/guns.py` makes it: how high from the middle of it, and half as wide as it is there (m). */
const BUTT: readonly [number, number][] = [[-0.0606, 0.0021], [-0.0595, 0.0052], [-0.056, 0.009], [-0.05, 0.0127], [-0.042, 0.0157], [-0.032, 0.0182], [-0.02, 0.0199], [-0.008, 0.0207], [0.004, 0.0206], [0.016, 0.0195], [0.026, 0.0178], [0.036, 0.0154], [0.045, 0.0125], [0.052, 0.0095], [0.0565, 0.0069], [0.0596, 0.0039], [0.0606, 0.0016]];
/** Soft rubber over the end of the stock: three ribs that give, on a plate with two screws. It stands in z = 0 and goes back from there. */
function buttPad(g: THREE.Object3D) {
  const slab = (from: number, deep: number, wider: number, round: number, m: THREE.Material) => {
    const at = BUTT.map(([y, x]) => new THREE.Vector2(x + wider - round, y + Math.sign(y) * (wider - round))), shape = new THREE.Shape([...at, ...at.map((p) => new THREE.Vector2(-p.x, p.y)).reverse()]);
    const e = new THREE.ExtrudeGeometry(shape, { depth: deep - 2 * round, bevelEnabled: round > 0, bevelThickness: round, bevelSize: round, bevelSegments: 3, steps: 1 }); e.userData.deep = true; put(g, e, m, [0, 0, from + round]);
  }, r = stuff('rubber'), dark = plain('hole');
  slab(-0.0004, 0.0024, 0.0004, 0, dark); for (let i = 0; i < 3; i++) { slab(0.002 + i * 0.0072, 0.0056, 0.0011, 0.0011, r); if (i < 2) slab(0.007 + i * 0.0072, 0.003, -0.0016, 0, dark); }
  for (const y of [-0.036, 0.034]) { rod(g, 0.0036, 0.0008, dark, [0, y, 0.0221]); rod(g, 0.0024, 0.0008, plain('bright'), [0, y, 0.0222]); }
}
/** A leather cuff with shells in it, two on each side. */
function shellLoops(g: THREE.Object3D, on: Body, y: number) {
  const l = stuff('leather'), long = 0.044; put(g, sleeve(on, { from: y - long / 2, to: y + long / 2, rows: 8, tile: 0.08, thick: (k) => 0.0021 + (k < 0.12 || k > 0.88 ? 0.0005 : 0) }), l);
  for (const s of [-1, 1]) for (const [i, dz] of [[0, 0.0125], [1, -0.0115]]) {
    const a = s > 0 ? 0 : Math.PI, p = onto(on, y, a, 0.0122); shell(g, [p.x, y - 0.004 - i * 0.002, p.z + dz - 0.004], [0, 0, 0], s > 0 && i === 1);
    for (const h of [-0.011, 0.0105]) { const m = v(p.x, y + h, p.z + dz - 0.004), path = Array.from({ length: 19 }, (_, k) => { const t = (k / 18) * Math.PI * 2; return v(m.x + Math.cos(t) * 0.0109, m.y, m.z + Math.sin(t) * 0.0109); }); put(g, sweep(path, [[-0.0048, 0], [-0.0048, 0.0014], [0.0048, 0.0014], [0.0048, 0]], { up: (k) => { const t = (k / 18) * Math.PI * 2; return v(Math.cos(t), 0, Math.sin(t)); }, closed: true, tile: 0.08, sharp: true }), l); }
  }
  for (const s of [-0.006, 0.006]) { const p = onto(on, y + s * 2, Math.PI / 2, 0.0024); put(g, cord([v(-0.006, p.y, p.z), v(0, p.y + 0.0012, p.z + 0.0014), v(0.006, p.y, p.z)], 0.0011), stuff('cord')); }
}
/** Four shells on the side of the receiver, in a strip of old hose. */
function shellCard(g: THREE.Object3D) { // it stands in x = 0 and points to -x
  softBox(g, [0.0022, 0.0395, 0.0905], 0.0009, stuff('leather'), [-0.0011, 0, 0]); for (let i = 0; i < 4; i++) { const z = -0.0327 + i * 0.0218; shell(g, [-0.0128, -0.0015 + (i % 2) * 0.0022, z], [0, 0, 0], i === 2); for (const y of [-0.0085, 0.0095]) put(g, sweep(Array.from({ length: 13 }, (_, k) => { const t = Math.PI / 2 + (k / 12) * Math.PI; return v(-0.0128 + Math.cos(t) * 0.0108, y, z + Math.sin(t) * 0.0107); }), [[-0.0046, 0], [-0.0046, 0.0013], [0.0046, 0.0013], [0.0046, 0]], { up: (k) => { const t = Math.PI / 2 + (k / 12) * Math.PI; return v(Math.cos(t), 0, Math.sin(t)); }, tile: 0.08, sharp: true }), stuff('leather')); }
  for (const [y, z] of [[0.016, -0.0425], [-0.016, -0.0425], [0.016, 0.0425], [-0.016, 0.0425]]) rod(g, 0.0021, 0.0012, plain('bright'), [-0.0024, y, z], [0, 0, Math.PI / 2]);
}
/** Cord round a handle, its end tucked under and one loose tail. */
function cordWrap(g: THREE.Object3D, on: Body, from: number, to: number) {
  const c = stuff('cord'); put(g, coil(on, from, to, 0.0016, { seed: 81 }), c); const a = 2.2, p = onto(on, to, a, 0.002); put(g, lump([0.0062, 0.0052, 0.0055], 82, 0.3), c, p.toArray() as At);
  put(g, cord(new THREE.CatmullRomCurve3([p, p.clone().add(v(-0.006, 0.004, 0.006)), p.clone().add(v(-0.009, -0.006, 0.011)), p.clone().add(v(-0.0085, -0.018, 0.0125))]).getPoints(16), 0.0014), c);
}
/** A loop of braided cord for your wrist, from the end of the handle. */
function wristLoop(g: THREE.Object3D, on: Body, end: number, hang: number) {
  const c = stuff('cord'), mid = on(end), s = Math.sign(hang) || 1; put(g, coil(on, end + s * 0.0045, end - s * 0.0045, 0.0017, { seed: 91 }), c); const x = mid.x - 0.004, z = mid.z + 0.012, L = Math.abs(hang);
  const loop = new THREE.CatmullRomCurve3([v(x, end, z), v(x - 0.013, end - s * L * 0.3, z + 0.014), v(x - 0.024, end - s * L * 0.72, z + 0.02), v(x - 0.008, end - s * L, z + 0.022), v(x + 0.014, end - s * L * 0.78, z + 0.017), v(x + 0.01, end - s * L * 0.34, z + 0.008), v(x + 0.002, end, z)]).getPoints(56);
  for (const d of [0, 1]) put(g, cord(loop.map((p, i) => p.clone().add(v(Math.sin(i * 1.1 + d * Math.PI) * 0.0013, 0, Math.cos(i * 1.1 + d * Math.PI) * 0.0013))), 0.0016), c); put(g, lump([0.0088, 0.0095, 0.0088], 92, 0.3), c, [x + 0.001, end - s * 0.012, z + 0.004]);
}
/** More handle below the old one. The hatchet itself sits higher (`HIGHER`). */
export const HIGHER = 0.062;
function longHandle(g: THREE.Object3D, on: Body) {
  const heights = [-0.137, -0.128, -0.105, -0.06, -0.01, 0.03, 0.062, 0.072], sizes = [0.0172, 0.0208, 0.0186, 0.0165, 0.0161, 0.0163, 0.0168, 0.0162], deep = [0.0215, 0.0282, 0.0252, 0.0232, 0.0243, 0.0262, 0.0278, 0.027], round = blend(heights, heights.map((y, i) => { const c = on(Math.max(y, -0.02)), r = new Float32Array(36).map((_, k) => { const a = (k / 36) * Math.PI * 2; return 1 / ((Math.abs(Math.cos(a)) / sizes[i]) ** 2.4 + (Math.abs(Math.sin(a)) / deep[i]) ** 2.4) ** (1 / 2.4); }); return { x: 0, z: c.z + (y < -0.02 ? (y + 0.02) * 0.1 : 0), r }; }));
  put(g, sleeve(round, { from: -0.137, to: 0.07, rows: 30, tile: 0.16, grain: true, thick: (k) => 0.0004 * Math.sin(k * 40) }), stuff('wood')); const cap = round(-0.137); put(g, new THREE.CylinderGeometry(1, 1, 0.002, 28), stuff('wood'), [cap.x, -0.1368, cap.z]).scale.set(0.0168, 1, 0.0212);
  put(g, coil(thicker(round, 0.0002), 0.036, 0.066, 0.0017, { seed: 95 }), stuff('cord')); for (const y of [0.026, 0.002]) nail(g, onto(round, y, Math.PI, 0.0004).toArray() as At, [0, 0, Math.PI / 2]);
}
/** Scrap tied behind the head of the hatchet. */
function backWeight(g: THREE.Object3D, head: Body) {
  const s = stuff('scrap'), behind = head(0), back = behind.z + behind.r[9] - 0.0035; softBox(g, [0.043, 0.05, 0.011], 0.0022, s, [0, 0.001, back + 0.0052]); softBox(g, [0.0385, 0.0435, 0.0105], 0.0022, s, [0.0008, -0.0015, back + 0.0152]).rotation.z = 0.09; for (const [x, y] of [[-0.011, 0.012], [0.012, -0.0135]]) put(g, new THREE.CylinderGeometry(0.0058, 0.0058, 0.0042, 6), s, [x, y, back + 0.0222], [Math.PI / 2, 0.3, 0]);
  const f = new THREE.Object3D(); g.add(f); const round = bodyOf([[g, f]], [-0.018, 0, 0.018], [-0.04, 0.04, 0, 0.3]), all: Body = (y) => { const a = head(y), b = round(y), z0 = a.z - a.r[27], z1 = b.z + b.r[9]; return { x: 0, z: (z0 + z1) / 2, r: new Float32Array(36).map((_, i) => { const t = (i / 36) * Math.PI * 2, c = Math.abs(Math.cos(t)), k = Math.abs(Math.sin(t)), wide = Math.max(a.r[0], b.r[0]), long = (z1 - z0) / 2; return Math.min(wide / Math.max(c, 1e-6), long / Math.max(k, 1e-6), (wide + long - 0.004) / (c + k)); }) }; }; g.remove(f);
  const c = stuff('cord'); for (const [y, k] of [[0.0155, 1], [-0.0145, 2]] as const) put(g, coil(all, y - 0.0042, y + 0.0042, 0.0016, { seed: 96 + k }), c);
}
/** What the rules of the wraps need to know: the weapon as it was made, and its places. */
export type On_ = { id: HeldId; on: On; weapon: THREE.Object3D; place: (name: string) => THREE.Object3D; lens: THREE.Material };
/** Handles: how far up and down the palm a wrap goes, and where the end of it is (m). */
const HANDLE: Record<MeleeId, { from: number; to: number; end: number; hang: number }> = { hunting: { from: 0.031, to: -0.041, end: -0.052, hang: 0.1 }, stone: { from: 0.024, to: -0.041, end: -0.044, hang: 0.1 }, hatchet: { from: 0.092, to: -0.052, end: -0.058, hang: 0.105 }, fireaxe: { from: 0.09, to: -0.3, end: -0.38, hang: 0.105 }, stoneaxe: { from: 0.09, to: -0.09, end: -0.11, hang: 0.105 }, pickaxe: { from: 0.09, to: -0.09, end: -0.11, hang: 0.105 } };
const handleOf = (w: On_) => bodyOf([[w.weapon, w.place('handle')]], [-0.085, -0.06, -0.05, -0.035, -0.02, 0, 0.02, 0.032, 0.05, 0.075, 0.1, 0.12, 0.15], [-0.03, 0.03, -0.05, 0.07]);
/** What lies along the barrel: +y ahead, +z up. */
const lying = (g: THREE.Object3D) => { const o = new THREE.Group(); o.rotation.x = -Math.PI / 2; g.add(o); return o; };
const along = (at: THREE.Object3D, thing: THREE.Object3D, heights: number[], near: [number, number, number, number]) => { const frame = new THREE.Object3D(); frame.rotation.x = -Math.PI / 2; at.add(frame); const b = bodyOf([[thing, frame]], heights, near); at.remove(frame); return b; };
/** The wood your left hand slides, without the barrel over it: what is on it slides too. */
const forendOf = (w: On_) => along(w.place('under'), w.weapon.getObjectByName('forend')!, [-0.074, -0.066, -0.05, -0.03, 0, 0.03, 0.05, 0.066, 0.073], [-0.05, 0.05, -0.02, 0.05]);
const stockOf = (w: On_) => along(w.place('cuff'), w.weapon.getObjectByName('stock')!, [-0.075, -0.05, -0.025, 0, 0.025, 0.05, 0.07], [-0.05, 0.05, -0.075, 0.075]);
const gripOf = (w: On_) => (w.id === 'pistol' ? bodyOf([[w.weapon, w.place('grip')]], [-0.034, -0.025, -0.01, 0.005, 0.018, 0.026], [-0.03, 0.03, -0.036, 0.034]) : bodyOf([[w.weapon, w.place('grip')]], [-0.047, -0.036, -0.024, -0.012, 0, 0.01, 0.02], [-0.024, 0.024, -0.0285, 0.028]));

/** Builds a part on a weapon. `to(name)` gives the holder for the place of that name. */
export const MODELS: Record<ModId, (to: (name: string) => THREE.Group, w: On_) => void> = {
  dotSight: (to, w) => dotSight(to('sight'), DOT_BACK[w.id]!),
  whiteSight: (to, w) => { if (w.id === 'pistol') { const g = to('sight'), m = stuff('white'); softBox(g, [0.0058, 0.0104, 0.0118], 0.0011, m, [0, 0.0049, -0.153]); softBox(g, [0.0098, 0.0008, 0.0165], 0.0003, m, [0.0004, 0.0003, -0.1525]).rotation.y = 0.06; } else if (!w.on.barrels) bead(to('muzzle'), BEAD.short, true); },
  muffler: (to) => muffler(to('muzzle')), brake: (to) => brake(to('muzzle')), gunLight: (to, w) => gunLight(to('under'), w.lens), railWeight: (to) => railWeight(to('under')), longMag: (to) => longMag(to('magazine')), tapedMags: (to) => tapedMags(to('magazine')),
  clothWrap: (to, w) => { if (w.id === 'pistol') clothWrap(to('grip'), gripOf(w), 0.02, -0.0245, [2.6, -0.012]); else if (w.id === 'pump') clothWrap(lying(to('under')), forendOf(w), -0.062, 0.066, [-1.15, -0.05, 1]); else clothWrap(to('grip'), gripOf(w), 0.012, -0.036, [2.2, -0.031, 1]); },
  rubberSleeve: (to, w) => { if (w.id === 'pistol') rubberSleeve(to('grip'), gripOf(w), 0.026, -0.0335); else rubberSleeve(lying(to('under')), forendOf(w), -0.068, 0.068); },
  slottedBarrels: (to, w) => slottedBarrel(to('muzzle'), w.on.sight === 'whiteSight'),
  handStop: (to, w) => handStop(lying(to('under')), forendOf(w), 0.05), buttPad: (to) => buttPad(to('butt')),
  shellLoops: (to, w) => shellLoops(lying(to('cuff')), stockOf(w), 0), shellCard: (to) => shellCard(to('side')),
  cordWrap: (to, w) => { const h = HANDLE[w.id as MeleeId]; cordWrap(to('handle'), handleOf(w), h.from, h.to); }, wristLoop: (to, w) => { const h = HANDLE[w.id as MeleeId]; wristLoop(to('handle'), handleOf(w), h.end, h.hang); }, longHandle: (to, w) => longHandle(to('handle'), handleOf(w)),
  whetstone: () => {}, backWeight: (to, w) => { const g = new THREE.Group(), f = new THREE.Object3D(), m = w.place('edge'); for (const o of [g, f]) { o.position.set(0, -0.0085, 0); o.rotation.x = 0.13; } to('edge').add(g); m.add(f); const head = bodyOf([[w.weapon, f]], [-0.018, 0, 0.018], [-0.04, 0.04, 0.128, 0.25]); m.remove(f); backWeight(g, head); },
  gunBlue: () => {}, steelWool: () => {}, greenPaint: () => {}, whitePaint: () => {}, rustWater: () => {},
  burlap: (to, w) => { if (w.id === 'hatchet') { const on = handleOf(w); clothWrap(to('handle'), on, 0.105, w.on.handle ? 0.06 : -0.045, [2.5, 0.07], true); return; } if (w.id === 'pump') { clothWrap(lying(to('under')), forendOf(w), -0.062, w.on.forend === 'handStop' ? 0.03 : 0.064, [-1.15, -0.05, 1], true); if (w.on.shells !== 'shellLoops') clothWrap(lying(to('cuff')), stockOf(w), -0.045, 0.05, [2.6, -0.034, 1], true); return; } if (!w.on.grip) clothWrap(to('grip'), gripOf(w), 0.01, -0.034, [2.2, -0.029, 1], true); },
};

/** Joins the pieces of a part, with the right picture laid over each. */
export function done(g: THREE.Object3D): THREE.Group {
  g.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const m = o.material as THREE.MeshStandardMaterial; if (m.userData.lay && !o.geometry.userData.laid) o.geometry = even(o.geometry, m.userData.lay); });
  return fuse(g);
}

/** A tin with a lid, and a run of what is in it down the side. */
function tin(g: THREE.Object3D, r: number, h: number, paint: 'green' | 'cream') {
  const s = stuff('scrap'), p = plain(paint); put(g, new THREE.CylinderGeometry(r, r, h, 32), stuff('bare'), [0, 0, 0]); put(g, new THREE.CylinderGeometry(r + 0.0004, r + 0.0004, h * 0.62, 32, 1, true), plain('label'), [0, -h * 0.04, 0]); put(g, new THREE.CylinderGeometry(r + 0.0006, r + 0.0006, h * 0.2, 32, 1, true), p, [0, -h * 0.02, 0]);
  for (const y of [-h / 2, h / 2]) put(g, new THREE.TorusGeometry(r, 0.0016, 8, 36), s, [0, y, 0], [Math.PI / 2, 0, 0]); put(g, new THREE.CylinderGeometry(r * 0.84, r * 0.84, 0.0024, 32), s, [0, h / 2 + 0.0006, 0]); put(g, new THREE.TorusGeometry(r * 0.84, 0.0014, 8, 36), p, [0, h / 2 + 0.0014, 0], [Math.PI / 2, 0, 0]);
  for (const [a, l, w] of [[0.9, 0.5, 0.0052], [1.25, 0.3, 0.0038], [4.2, 0.42, 0.0046]]) { const top = v(Math.cos(a) * (r * 0.95), h / 2 + 0.0016, Math.sin(a) * (r * 0.95)), over = v(Math.cos(a) * (r + 0.0014), h / 2 - 0.002, Math.sin(a) * (r + 0.0014)), low = over.clone().setY(h / 2 - h * l); put(g, sweep([top, over, over.clone().lerp(low, 0.5), low], [[-w / 2, 0], [-w / 4, 0.0012], [w / 4, 0.0012], [w / 2, 0]], { up: () => v(Math.cos(a), 0.15, Math.sin(a)), tile: 0.08 }), p); }
  put(g, sweep(Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * Math.PI; return v(Math.cos(t) * (r + 0.0025), h * 0.3 - Math.sin(t) * h * 0.36, Math.sin(t) * (r + 0.007)); }), [[-0.0008, -0.0008], [-0.0008, 0.0008], [0.0008, 0.0008], [0.0008, -0.0008]], { tile: 0.08 }), plain('bright'));
}
/** A small bottle with a screw cap and an old label. */
function bottle(g: THREE.Object3D) { const b = plain('blue'); turned_(g, [[0.0001, -0.045], [0.019, -0.045], [0.0205, -0.0425], [0.0205, 0.016], [0.0185, 0.0225], [0.0105, 0.0285], [0.0098, 0.036]], b); put(g, new THREE.CylinderGeometry(0.0208, 0.0208, 0.034, 28, 1, true), plain('label'), [0, -0.0125, 0]); put(g, new THREE.CylinderGeometry(0.0118, 0.0122, 0.0135, 24), stuff('scrap'), [0, 0.0405, 0]); }
/** A jar of brown water with nails in it. */
function jar(g: THREE.Object3D) { turned_(g, [[0.0001, -0.052], [0.026, -0.052], [0.0285, -0.049], [0.0285, 0.022], [0.026, 0.029], [0.0235, 0.032]], plain('rusty')); put(g, new THREE.CylinderGeometry(0.0258, 0.0258, 0.013, 32), stuff('scrap'), [0, 0.039, 0]); put(g, new THREE.TorusGeometry(0.0258, 0.0012, 8, 32), stuff('scrap'), [0, 0.0335, 0], [Math.PI / 2, 0, 0]); put(g, new THREE.CylinderGeometry(0.0288, 0.0288, 0.024, 32, 1, true, 0.4, 2.2), plain('label'), [0, -0.012, 0]); }
const turned_ = (g: THREE.Object3D, points: [number, number][], m: THREE.Material) => put(g, lathe(points), m);
/** What a part looks like in your pack, where that is not what it looks like on the weapon. */
const LOOSE: Partial<Record<ModId, (g: THREE.Group) => void>> = {
  dotSight: (g) => dotSight(g, 0), whiteSight: (g) => { const m = plain('cream'); softBox(g, [0.0066, 0.0128, 0.0125], 0.0012, m, [0, 0.0088, 0]); softBox(g, [0.0098, 0.0036, 0.033], 0.001, coat('black'), [0, 0.0016, 0]); softBox(g, [0.0104, 0.0007, 0.016], 0.0003, m, [0.0003, 0.0036, 0.001]).rotation.y = 0.07; }, muffler: (g) => muffler(g, false), brake: (g) => brake(g, false), gunLight: (g) => gunLight(g, plain('lens')), railWeight: (g) => railWeight(g, true),
  longMag: (g) => { magazine(g, [0, 0, 0]); longMag(g); }, tapedMags: (g) => { magazine(g, [0, 0, 0]); tapedMags(g); },
  clothWrap: (g) => { put(g, rolled({ inner: 0.007, turns: 9, wide: 0.042, thick: 0.0021, seed: 101, tail: 0.03 }), stuff('cloth')); }, burlap: (g) => { put(g, rolled({ inner: 0.008, turns: 7, wide: 0.05, thick: 0.0032, seed: 102, tail: 0.034 }), stuff('burlap')); },
  rubberSleeve: (g) => rubberSleeve(g, boxBody(0.0155, 0.022, 0.012, 0), 0.032, -0.032), slottedBarrels: (g) => { turned(g, [[0.0098, 0.235], [0.0128, 0.2348], [0.0134, 0.234], [0.0134, 0.21], [0.0117, 0.063], [0.011, -0.087], [BARREL, -0.236]], stuff('steel'), [0, 0, 0], 36); rod(g, 0.0099, 0.001, plain('hole'), [0, 0, 0.2351]); const s = new THREE.Group(); s.position.z = -0.235; g.add(s); slottedBarrel(s, false); },
  handStop: (g) => { const o = new THREE.Group(); g.add(o); o.rotation.x = Math.PI; put(o, lathe(PEG, 24), stuff('wood')); put(o, coil(pipe(0.0107), 0.022, 0.012, 0.0016, { seed: 63 }), stuff('cord')); },
  buttPad: (g) => { buttPad(g); }, shellLoops: (g) => shellLoops(g, boxBody(0.0215, 0.036, 0.02, 0), 0), shellCard,
  cordWrap: (g) => { const c = stuff('cord'), path: THREE.Vector3[] = []; for (let i = 0; i <= 8 * 28; i++) { const t = (i / 28) * Math.PI * 2, k = i / 28; path.push(v(Math.cos(t) * (0.0305 + 0.0012 * Math.sin(k * 2.3)), Math.sin(t) * (0.0148 + 0.0011 * Math.cos(k * 1.7)), -0.0066 + 0.00165 * k + 0.0011 * Math.sin(t * 2 + k))); } put(g, cord(path, 0.0016), c); const mid = new THREE.Group(); mid.rotation.z = Math.PI / 2; g.add(mid); put(mid, coil(boxBody(0.0172, 0.0098, 0.007, 0), -0.0085, 0.0085, 0.0016, { seed: 83 }), c); },
  wristLoop: (g) => wristLoop(g, pipe(0.0055), 0.03, 0.07), longHandle: (g) => { const n = 9, ys = Array.from({ length: n }, (_, i) => -0.19 + (0.38 * i) / (n - 1)), w = [0.0205, 0.0172, 0.0158, 0.0155, 0.0158, 0.0162, 0.0165, 0.0162, 0.0135]; put(g, sleeve(blend(ys, w.map((r, i) => ({ x: 0, z: 0.006 * Math.sin(i * 0.8), r: new Float32Array(36).map((_, k) => { const a = (k / 36) * Math.PI * 2; return r / Math.hypot(Math.cos(a), Math.sin(a) * 0.66); }) }))), { from: -0.19, to: 0.19, rows: 36, tile: 0.16, grain: true, thick: () => 0.0005 }), stuff('wood')); for (const s of [-1, 1]) put(g, new THREE.CylinderGeometry(0.0145, 0.0145, 0.002, 24), stuff('wood'), [0, s * 0.1895, s > 0 ? 0 : 0]).scale.set(s > 0 ? 0.95 : 1.4, 1, s > 0 ? 1.4 : 2.1); },
  whetstone: (g) => { softBox(g, [0.15, 0.024, 0.05], 0.002, stuff('stone'), [0, 0, 0]); softBox(g, [0.151, 0.0092, 0.0508], 0.002, plain('hole'), [0, -0.0082, 0]); }, backWeight: (g) => { const s = stuff('scrap'); softBox(g, [0.043, 0.05, 0.011], 0.0022, s, [0, 0, 0]); softBox(g, [0.0385, 0.0435, 0.0105], 0.0022, s, [0.0008, -0.0015, 0.0102]).rotation.z = 0.09; for (const [x, y] of [[-0.011, 0.012], [0.012, -0.0135]]) put(g, new THREE.CylinderGeometry(0.0058, 0.0058, 0.0042, 6), s, [x, y, 0.0172], [Math.PI / 2, 0.3, 0]); const o = new THREE.Group(); o.position.z = 0.005; g.add(o); for (const y of [-0.0125, 0.012]) put(o, coil(boxBody(0.0224, 0.0115, 0.002, 0), y - 0.004, y + 0.004, 0.0016, { seed: 97 }), stuff('cord')); },
  gunBlue: bottle, steelWool: (g) => { put(g, lump([0.075, 0.034, 0.055], 111, 0.12, 4), stuff('wool')); }, greenPaint: (g) => tin(g, 0.034, 0.078, 'green'), whitePaint: (g) => tin(g, 0.034, 0.078, 'cream'), rustWater: jar,
};
/** A part as it lies in your pack or in your hand. */
export function loosePart(id: ModId): THREE.Object3D { const g = new THREE.Group(); LOOSE[id]!(g); const o = done(g); o.name = `loose ${id}`; return o; }
