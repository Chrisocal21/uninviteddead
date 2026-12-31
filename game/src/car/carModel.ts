/**
 * The El Cajon's shape. It is Chris's own model: built in code for Salvage Road, redrawn with about a tenth of the triangles for Open Most Days, and brought over from there
 * (`game/src/farm/carModel.ts`) without the lettering: no badges here. The hood, both doors, the tailgate, the steering wheel and the four wheels are pieces of their own.
 * Each is one mesh: how rough and how metal every bit is travels with its color. It faces +z and stands on y = 0.
 */
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, Euler, Float32BufferAttribute, Group, LatheGeometry, Color, Matrix4, Mesh,
  MeshBasicNodeMaterial, Object3D, PlaneGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3, type Material,
} from 'three/webgpu';
import { color, uniform } from 'three/tsl';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { shade } from '../land/world/shade';
import { agedGlass, agedMetal, dated, type Ages } from './aged';
import { SIZE } from './car';
import { HEADS, TAILS } from './lights';
import { SPOKES, WHEEL } from './wheel';

type V = [number, number, number];
type Finish = [color: number, rough: number, metal: number];
type Piece = 'body' | 'hood' | 'left' | 'right' | 'tailgate' | 'steering' | 'needle' | 'wheel';
const PAINT: Finish = [0x243e55, 0.28, 0.5], CHROME: Finish = [0xe1e5e9, 0.17, 0.95], BRUSHED: Finish = [0x9da5ae, 0.36, 0.85], TRIM: Finish = [0x68737e, 0.43, 0.7], STEEL: Finish = [0x4d535a, 0.5, 0.75], BLACK: Finish = [0x11161b, 0.78, 0],
  RUBBER: Finish = [0x202124, 0.9, 0], TAN: Finish = [0xa98454, 0.83, 0], PIPING: Finish = [0x735335, 0.9, 0], CARPET: Finish = [0x3e372b, 1, 0], ENGINE: Finish = [0x2d4656, 0.62, 0.45], RED: Finish = [0xa9080b, 0.24, 0.1], AMBER: Finish = [0xdc7416, 0.25, 0], LAMP: Finish = [0xd3dde2, 0.14, 0.25];
/** How each of them gets old (`aged.ts`). */
const agesAs = (f: Finish): Ages => (f === PAINT ? 'paint' : f === CHROME || f === BRUSHED || f === TRIM || f === STEEL ? 'bright' : f === TAN || f === PIPING || f === CARPET ? 'cloth' : f === RED || f === AMBER || f === LAMP ? 'lamp' : 'rubber');
/** The bed is this much longer than the car it began as, and the middle moves back by half of it. The source's own middle is this high off the ground. */
const LONGER = 0.4, SHIFT = LONGER / 2, UP = 0.666, REAR = -2.44 - LONGER, AXLES = [-1.5, 1.6], DOOR0 = -0.58, DOOR1 = 0.73, SILL = -0.21;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

export type CarModel = { object: Group; /** Front left, front right, back left, back right. */ wheels: Object3D[]; /** Turn it about its own z. */ steering: Object3D; /** On the dials, from the driver's left. Turn them about their own z. */ needles: Object3D[]; /** 0 shut, 1 open. */ hood(k: number): void; door(side: 1 | -1, k: number): void; tailgate(k: number): void; /** How bright the lamps look, front and back. 0 is out. */ glow(head: number, tail: number): void; /** The painted metal, for what is bolted on, and the hood itself, for what goes up with it. */ metal: Material; lid: Object3D; triangles: number };

export function createCarModel(): CarModel {
  const solid = {} as Record<Piece, BufferGeometry[]>, glass = {} as Record<Piece, BufferGeometry[]>;
  let piece: Piece = 'body';
  const during = (p: Piece, draw: () => void) => { const was = piece; piece = p; draw(); piece = was; };
  const put = (g: BufferGeometry, into: typeof solid) => { g.clearGroups(); (into[piece] ??= []).push(g); };
  /** One bit of the car: where it goes and what it is made of. */
  const add = (g: BufferGeometry, finish_: Finish, place?: Matrix4) => {
    if (place) g.applyMatrix4(place);
    const [color, rough, metal] = finish_; dated(g, agesAs(finish_), piece === 'wheel' || piece === 'steering' || piece === 'needle' ? 0.8 : 0);
    const n = g.getAttribute('position').count, c = new Color(color), rgb = new Float32Array(n * 3), finish = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { rgb.set([c.r, c.g, c.b], i * 3); finish.set([rough, metal], i * 2); }
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
    g.deleteAttribute('uv'); g.setAttribute('color', new BufferAttribute(rgb, 3)); g.setAttribute('finish', new BufferAttribute(finish, 2));
    put(g, solid);
  };
  const one = new Vector3(1, 1, 1), at = (p: V, rx = 0, ry = 0, rz = 0, scale = one) => new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), scale);
  const box = (m: Finish, size: V, p: V, rx = 0, rz = 0) => add(new BoxGeometry(...size), m, at(p, rx, 0, rz));
  /** A box with its edges taken off, for what you see up close. */
  const soft = (m: Finish, size: V, p: V, r: number, rx = 0, rz = 0) => add(new RoundedBoxGeometry(...size, 1, Math.min(r, ...size.map((s) => s * 0.45))), m, at(p, rx, 0, rz));
  /** A skin over a grid of points, facing `outward`. */
  const sheet = (us: number[], vs: number[], sample: (u: number, v: number) => V, outward: V) => {
    const p: number[] = [], index: number[] = [], w = vs.length;
    us.forEach((u, i) => vs.forEach((v, j) => { p.push(...sample(u, v)); if (i < us.length - 1 && j < w - 1) { const a = i * w + j, b = a + w; index.push(a, b, a + 1, a + 1, b, b + 1); } }));
    const g = new BufferGeometry(), sum = new Vector3(), n1 = new Vector3();
    g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setIndex(index); g.computeVertexNormals();
    const n = g.getAttribute('normal');
    for (let i = 0; i < n.count; i++) sum.add(n1.fromBufferAttribute(n, i));
    if (sum.dot(n1.set(...outward)) < 0) { for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]; g.setIndex(index); g.computeVertexNormals(); }
    return g;
  };
  const skin = (m: Finish, us: number[], vs: number[], sample: (u: number, v: number) => V, outward: V) => add(sheet(us, vs, sample, outward), m);
  /** A flat piece with four corners, or three. */
  const quad = ([a, b, c, d]: V[], outward: V) => sheet([0, 1], [0, 1], (u, v) => (u ? (v ? c : b) : v ? d ?? a : a), outward);
  const patch = (m: Finish, points: V[], outward: V) => add(quad(points, outward), m);
  const pane = (g: BufferGeometry) => put(dated(g, 'none'), glass);
  const Y = new Vector3(0, 1, 0);
  const rod = (m: Finish, a: V, b: V, r: number, sides = 5, open = false) => {
    const from = new Vector3(...a), way = new Vector3(...b).sub(from), long = way.length();
    add(new CylinderGeometry(r, r, long, sides, 1, open), m, new Matrix4().compose(from.addScaledVector(way, 0.5), new Quaternion().setFromUnitVectors(Y, way.normalize()), one));
  };
  /** A thin strip of trim through the points. */
  const line = (m: Finish, points: V[], r: number) => { for (let i = 1; i < points.length; i++) rod(m, points[i - 1], points[i], r, 4, true); };
  const disc = (m: Finish, r: number, deep: number, p: V, side = false, n = 16) => add(new CylinderGeometry(r, r, deep, n), m, side ? at(p, 0, 0, Math.PI / 2) : at(p, Math.PI / 2));
  const torus = (m: Finish, r: number, thick: number, p: V, side = false, round = 4, n = 20) => add(new TorusGeometry(r, thick, round, n), m, at(p, 0, side ? Math.PI / 2 : 0));

  // ---------- the sides: a rounded shoulder and a tucked sill, narrower at the nose and tail ----------
  const taper = (z: number) => Math.abs(z) / (z < 0 ? -REAR : 2.44), top = (z: number) => 0.414 - 0.055 * taper(z) ** 5;
  const width = (y: number, z: number) => { const h = Math.min(1, Math.max(0, (y + 0.28) / 0.7)); return 0.9 + 0.09 * Math.sin(h * Math.PI * 0.9) - 0.015 * h - 0.045 * taper(z) ** 6; };
  const side = (s: number, y: number, z: number, off = 0): V => [s * (width(y, z) + off), y, z];
  const arch = (z: number) => AXLES.reduce((low, a) => (Math.abs(z - a) < 0.43 ? Math.max(low, -0.286 + Math.sqrt(0.43 ** 2 - (z - a) ** 2)) : low), -0.28);
  /** Where the skin is cut across: closer together round a wheel. */
  const cuts = (z0: number, z1: number, axle: number, more: number[]) => [z0, ...more, ...Array.from({ length: 13 }, (_, i) => axle - Math.cos((i / 12) * Math.PI) * 0.4299), z1].sort((a, b) => a - b);
  const BACK = cuts(REAR, DOOR0, AXLES[0], [-2.72, -2.4, -2.1, -0.8]), NOSE = cuts(DOOR1, 2.44, AXLES[1], [0.95, 2.2, 2.36]), DOOR = steps(5).map((t) => lerp(DOOR0, DOOR1, t));
  const doorName = (s: number): Piece => (s > 0 ? 'left' : 'right');
  for (const s of [-1, 1]) {
    const wall = (zs: number[], low: (z: number) => number, high: (z: number) => number, n: number) => skin(PAINT, zs, steps(n), (z, v) => side(s, lerp(low(z), high(z), v), z), [s, 0, 0]);
    const shoulder = (zs: number[]) => skin(PAINT, zs, steps(2), (z, v) => [s * lerp(0.79, width(top(z), z), v), top(z) + 0.015 * Math.sin(v * Math.PI), z], [0, 1, 0]);
    wall(BACK, arch, top, 6); wall(NOSE, arch, top, 6); wall([DOOR0, DOOR1], arch, () => SILL, 1);
    shoulder([REAR, -2.7, -2.5, -2.2, -1.4, DOOR0]); shoulder([DOOR1, 1.6, 2.1, 2.3, 2.44]);
    for (const axle of AXLES) {
      const edge = steps(12).map((t): V => { const y = -0.286 + Math.sin(t * Math.PI) * 0.431, z = axle + Math.cos(t * Math.PI) * 0.431; return side(s, y, z, 0.006); });
      line(CHROME, edge, 0.009);
      skin(BLACK, steps(12), [0, 1], (t, v) => { const [x, y, z] = edge[Math.round(t * 12)]; return [x - v * s * 0.16, y - v * 0.012, z]; }, [0, -1, 0]);
    }
    line(CHROME, [REAR + 0.14, -1.8, DOOR0].map((z) => side(s, 0.265, z, 0.004)), 0.005); line(CHROME, [DOOR1, 1.8, 2.3].map((z) => side(s, 0.265, z, 0.004)), 0.005);
    line(CHROME, [-0.99, 0, 1.08].map((z) => side(s, -0.235, z, 0.008)), 0.018);
    line(BLACK, [...steps(5).map((t) => side(s, lerp(0.412, -0.16, t), 0.75 - 0.02 * t, 0.005)), side(s, SILL, 0.61, 0.005), side(s, SILL, -0.46, 0.005), ...steps(5).map((t) => side(s, lerp(-0.14, 0.405, t), DOOR0, 0.005))], 0.0035);
    box(AMBER, [0.012, 0.036, 0.105], side(s, -0.055, 2.21, 0.008)); box(RED, [0.012, 0.036, 0.105], side(s, -0.055, REAR + 0.24, 0.008));
    during(doorName(s), () => {
      wall(DOOR, () => SILL, top, 6); shoulder([DOOR0, 0.1, DOOR1]);
      line(CHROME, [DOOR0, 0.1, DOOR1].map((z) => side(s, 0.265, z, 0.004)), 0.005);
      box(BLACK, [0.014, 0.032, 0.17], side(s, 0.31, -0.34, 0.007)); soft(CHROME, [0.029, 0.019, 0.14], side(s, 0.317, -0.34, 0.02), 0.007); disc(CHROME, 0.012, 0.007, side(s, 0.264, -0.34, 0.01), true, 8);
      soft(TAN, [0.025, 0.34, 1.21], [s * 0.838, 0.21, 0.075], 0.01); soft(PIPING, [0.075, 0.055, 0.31], [s * 0.795, 0.255, 0.02], 0.02); rod(CHROME, [s * 0.785, 0.31, 0.24], [s * 0.785, 0.31, 0.37], 0.008);
      // the mirror is on the door
      rod(CHROME, [s * 0.89, 0.442, 0.54], [s * 1.035, 0.493, 0.55], 0.012);
      add(new SphereGeometry(1, 12, 8), CHROME, at([s * 1.045, 0.515, 0.55], 0, 0, 0, new Vector3(0.085, 0.053, 0.035)));
      add(new CylinderGeometry(0.064, 0.064, 0.004, 16), CHROME, at([s * 1.045, 0.515, 0.513], Math.PI / 2));
    });
  }
  box(BLACK, [1.46, 0.09, 4.56 + LONGER], [0, -0.27, -SHIFT]); box(CARPET, [1.64, 0.05, 1.48], [0, -0.02, -0.02]);
  for (const s of [-1, 1]) { box(BLACK, [0.105, 0.05, 1.57], [s * 0.865, -0.032, 0.015]); box(BLACK, [0.165, 0.64, 0.03], [s * 0.833, 0.1, 0.86]); box(BLACK, [0.015, 0.64, 0.19], [s * 0.9, 0.1, 0.78]); } // the sill by the door and the walls by your feet, or the road shows through

  // ---------- the hood, the nose under it, and the engine bay ----------
  const hoodY = (x: number, z: number) => top(z) + 0.009 + 0.024 * (1 - (Math.abs(x) / 0.79) ** 1.5) + 0.018 * ((2.4 - z) / 1.55);
  during('hood', () => {
    skin(PAINT, steps(10).map((t) => (t * 2 - 1) * 0.79), [0.85, 1.3, 1.75, 2.1, 2.3, 2.41], (x, z) => [x, hoodY(x, z), z], [0, 1, 0]);
    for (const s of [-1, 1]) {
      skin(PAINT, [0.85, 1.3, 1.75, 2.1, 2.3, 2.41], [0, 1], (z, v) => [s * 0.79, lerp(top(z), hoodY(0.79, z), v), z], [s, 0, 0]);
      line(BLACK, [0.87, 1.8, 2.39].map((z): V => [s * 0.787, hoodY(0.787, z) + 0.001, z]), 0.0025); line(PAINT, [0.88, 1.8, 2.32].map((z): V => [s * 0.38, hoodY(0.38, z) + 0.005, z]), 0.004);
    }
  });
  const fold = (v: number) => 2.41 + 0.041 * Math.sin((v * Math.PI) / 2);
  skin(PAINT, steps(10).map((t) => (t * 2 - 1) * 0.79), steps(3), (x, v) => [x, lerp(hoodY(x, 2.41), 0.295, v), fold(v)], [0, 1, 1]);
  for (const s of [-1, 1]) skin(PAINT, steps(2), steps(3), (u, v) => [s * lerp(0.79, width(top(2.41), 2.41), u), lerp(top(2.41), 0.295, v), fold(v)], [0, 1, 1]);
  box(PAINT, [1.6, 0.055, 0.17], [0, 0.425, 0.785]);
  for (const s of [-1, 1]) box(BLACK, [0.03, 0.62, 1.56], [s * 0.765, 0.1, 1.63]);
  box(BLACK, [1.52, 0.6, 0.03], [0, 0.12, 0.86]); box(BLACK, [1.2, 0.42, 0.06], [0, 0.08, 2.3]);
  for (let i = -5; i <= 5; i++) box(STEEL, [0.012, 0.36, 0.01], [i * 0.1, 0.08, 2.265]);
  soft(ENGINE, [0.5, 0.32, 0.72], [0, 0.02, 1.55], 0.03); box(ENGINE, [0.3, 0.12, 0.62], [0, -0.17, 1.55]);
  for (const s of [-1, 1]) { soft(CHROME, [0.13, 0.07, 0.66], [s * 0.2, 0.21, 1.55], 0.02, 0, s * 0.4); for (const z of [1.3, 1.8]) rod(STEEL, [s * 0.27, 0.07, z], [s * 0.36, -0.05, z], 0.025); }
  box(BLACK, [0.22, 0.08, 0.5], [0, 0.22, 1.55]); add(new CylinderGeometry(0.17, 0.17, 0.07, 18), CHROME, at([0, 0.31, 1.5])); add(new CylinderGeometry(0.03, 0.03, 0.04, 8), CHROME, at([0, 0.36, 1.5]));
  disc(STEEL, 0.07, 0.08, [0.27, 0.04, 1.97], false, 10); disc(BLACK, 0.17, 0.02, [0, 0.03, 2.2], false, 12);
  box(BLACK, [0.26, 0.2, 0.17], [-0.55, 0.06, 2.06]); box(RED, [0.03, 0.03, 0.03], [-0.47, 0.175, 2.06]); box(CHROME, [0.03, 0.03, 0.03], [-0.63, 0.175, 2.06]);
  for (let i = -7; i <= 7; i++) box(BLACK, [0.012, 0.003, 0.055], [i * 0.075, 0.4545, 0.78]);

  // ---------- the roof and the glass ----------
  const roofY = (u: number, v: number) => 1.025 + 0.046 * Math.sin(u * Math.PI) + 0.01 * Math.sin(v * Math.PI);
  skin(PAINT, steps(8), steps(5), (u, v) => [(u * 2 - 1) * 0.765, roofY(u, v), -0.55 + v * 0.91], [0, 1, 0]);
  for (const end of [0, 1]) skin(PAINT, steps(8), [0, 1], (u, v) => [(u * 2 - 1) * 0.765, lerp(end ? 1.03 : 1.025, roofY(u, end), v), end ? 0.36 : -0.55], [0, 0, end ? 1 : -1]);
  for (const s of [-1, 1]) skin(PAINT, steps(5), [0, 1], (u, v) => [s * 0.765, lerp(1.025 + u * 0.005, roofY(0, u), v), -0.55 + u * 0.91], [s, 0, 0]);
  box(TAN, [1.41, 0.02, 0.77], [0, 0.998, -0.09]);
  const cut = (a: V, b: V, z: number): V => { const t = (z - a[2]) / (b[2] - a[2]); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), z]; };
  /** A frame between two outlines. `door`: its bottom edge lies along the top of that door, and the stretch over it goes with the door. */
  const ring = (m: Finish, outer: V[], inner: V[], outward: V, door?: number) => {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, [a, b, c, d] = [outer[i], outer[j], inner[i], inner[j]];
      if (door === undefined || i !== 3) { patch(m, [a, b, d, c], outward); continue; }
      const strip = (p: V, q: V, r: V, t: V) => patch(m, [p, q, t, r], outward);
      strip(a, cut(a, b, DOOR0), c, cut(c, d, Math.max(DOOR0, c[2]))); strip(cut(a, b, DOOR1), b, cut(c, d, Math.min(DOOR1, d[2])), d);
      during(doorName(door), () => strip(cut(a, b, DOOR0), cut(a, b, DOOR1), cut(c, d, Math.max(DOOR0, c[2])), cut(c, d, Math.min(DOOR1, d[2]))));
    }
  };
  /** A satin strip and a rubber seal where the glass meets the paint. */
  const molding = (outer: V[], inner: V[], outward: V, door?: number) => {
    const off = new Vector3(...outward).normalize().multiplyScalar(0.0015), line = (t: number) => inner.map((p, i): V => [lerp(p[0], outer[i][0], t) + off.x, lerp(p[1], outer[i][1], t) + off.y, lerp(p[2], outer[i][2], t) + off.z]);
    ring(BLACK, line(0.14), line(0), outward, door); ring(TRIM, line(0.36), line(0.14), outward, door);
  };
  /** The painted frame, and its lining, which is what you see from the seat. */
  const frame = (outer: V[], inner: V[], outward: V, door?: number) => {
    const o = new Vector3(...outward).normalize().multiplyScalar(-0.012), inside = (ps: V[]) => ps.map((p): V => [p[0] + o.x, p[1] + o.y, p[2] + o.z]);
    ring(PAINT, outer, inner, outward, door); ring(PIPING, inside(outer), inside(inner), [o.x, o.y, o.z], door);
  };
  const frontOut: V[] = [[-0.87, 0.435, 0.85], [0.87, 0.435, 0.85], [0.765, 1.03, 0.36], [-0.765, 1.03, 0.36]], frontIn: V[] = [[-0.813, 0.476, 0.821], [0.813, 0.476, 0.821], [0.719, 0.986, 0.394], [-0.719, 0.986, 0.394]];
  frame(frontOut, frontIn, [0, 0.6, 1]); molding(frontOut, frontIn, [0, 0.6, 1]);
  pane(sheet(steps(6), steps(3), (u, v) => [(u * 2 - 1) * lerp(0.813, 0.719, v), lerp(0.476, 0.986, v), lerp(0.821, 0.394, v) + 0.018 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI)], [0, 0.6, 1]));
  const rearOut: V[] = [[0.85, 0.43, -0.835], [-0.85, 0.43, -0.835], [-0.765, 1.025, -0.55], [0.765, 1.025, -0.55]], rearIn: V[] = [[0.747, 0.508, -0.798], [-0.747, 0.508, -0.798], [-0.69, 0.965, -0.578], [0.69, 0.965, -0.578]];
  frame(rearOut, rearIn, [0, 0.3, -1]); molding(rearOut, rearIn, [0, 0.3, -1]); pane(quad(rearIn, [0, 0.3, -1]));
  box(PAINT, [1.64, 0.08, 0.12], [0, 0.435, -0.813]);
  for (const s of [-1, 1]) {
    const outer: V[] = [[s * 0.87, 0.435, 0.85], [s * 0.765, 1.03, 0.36], [s * 0.765, 1.025, -0.55], [s * 0.915, 0.413, -0.94]], inner: V[] = [[s * 0.85, 0.478, 0.744], [s * 0.768, 0.978, 0.303], [s * 0.768, 0.973, -0.393], [s * 0.855, 0.478, -0.586]], out: V = [s, 0, 0];
    frame(outer, inner, out, s); molding(outer, inner, out, s);
    during(doorName(s), () => { pane(quad(inner, out)); patch(TRIM, [[s * 0.847, 0.478, 0.504], [s * 0.847, 0.478, 0.516], [s * 0.792, 0.846, 0.429], [s * 0.792, 0.846, 0.417]], out); });
    patch(PAINT, [outer[2], outer[3], [s * 0.85, 0.43, -0.835]], [s, 0, -1]);
    const ends = [-0.94, DOOR0, DOOR1, 0.85];
    for (let k = 0; k < 3; k++) during(k === 1 ? doorName(s) : 'body', () => patch(PAINT, [cut(outer[3], outer[0], ends[k]), cut(outer[3], outer[0], ends[k + 1]), side(s, top(ends[k + 1]), ends[k + 1]), side(s, top(ends[k]), ends[k])], [s, 1, 0]));
    rod(BLACK, [s * 0.34, 0.466, 0.855], [s * 0.55, 0.506, 0.792], 0.005); rod(BLACK, [s * 0.55, 0.506, 0.792], [s * 0.15, 0.509, 0.79], 0.006);
    box(BLACK, [0.56, 0.012, 0.43], [s * 0.4, 0.014, 0.28]);
  }
  rod(CHROME, [0, 0.958, 0.382], [0, 0.897, 0.395], 0.006); soft(BLACK, [0.185, 0.055, 0.025], [0, 0.875, 0.394], 0.009); box(CHROME, [0.17, 0.042, 0.002], [0, 0.875, 0.381]);

  // ---------- inside: the bench, the dash and the steering wheel ----------
  // low, as in any car with a roof like this: people sit on it with their feet on the floor and their heads under the roof (`SEATED` in player/figure.ts)
  soft(PIPING, [1.48, 0.07, 0.49], [0, 0.03, -0.27], 0.025); soft(TAN, [1.47, 0.1, 0.48], [0, 0.075, -0.27], 0.045); soft(TAN, [1.47, 0.6, 0.13], [0, 0.39, -0.505], 0.045, -0.17);
  for (let i = -6; i <= 6; i++) { box(TAN, [0.093, 0.018, 0.32], [i * 0.104, 0.123, -0.25]); box(TAN, [0.093, 0.46, 0.019], [i * 0.104, 0.4, -0.434], -0.17); }
  box(BLACK, [0.17, 0.027, 0.075], [0.17, 0.135, -0.19]); box(CHROME, [0.033, 0.008, 0.045], [0.17, 0.152, -0.19]);
  soft(TAN, [1.56, 0.19, 0.14], [0, 0.392, 0.594], 0.027); soft(BLACK, [1.61, 0.065, 0.27], [0, 0.515, 0.603], 0.025); box(BRUSHED, [0.73, 0.13, 0.015], [0.37, 0.42, 0.512]);
  for (const x of [0.2, 0.4, 0.6]) {
    disc(BLACK, 0.052, 0.006, [x, 0.423, 0.498], false, 16); torus(CHROME, 0.054, 0.004, [x, 0.423, 0.49], false, 3, 16);
    for (let i = 0; i < 9; i++) { const a = -0.65 + i * 0.48; const c = Math.cos(a), n = Math.sin(a), p = (r: number, w: number): V => [x + c * r - n * w, 0.423 + n * r + c * w, 0.493]; patch(CHROME, [p(0.037, -0.0015), p(0.045, -0.0015), p(0.045, 0.0015), p(0.037, 0.0015)], [0, 0, -1]); }
  }
  during('needle', () => box(AMBER, [0.042, 0.003, 0.002], [0.015, 0, 0]));
  box(BLACK, [0.2, 0.065, 0.012], [-0.12, 0.405, 0.515]); for (const x of [-0.255, 0.015]) disc(CHROME, 0.014, 0.012, [x, 0.403, 0.504], false, 8);
  box(PIPING, [0.42, 0.095, 0.012], [-0.52, 0.412, 0.515]); box(CHROME, [0.07, 0.008, 0.01], [-0.52, 0.445, 0.505]);
  // the column runs straight back from the dash to the middle of the wheel, and what you turn on it stands square to it (`wheel.ts`)
  const WY = WHEEL.y - UP, WZ = WHEEL.z - SHIFT, on = (far: number): V => [WHEEL.x, WY - Math.sin(WHEEL.lean) * far, WZ + Math.cos(WHEEL.lean) * far]; rod(BLACK, on(0.34), on(0.02), 0.025, 8); rod(BLACK, on(0.12), on(0.03), 0.032, 10); { const [x, y, z] = on(0.085); rod(CHROME, [x + 0.03, y, z], [x + 0.15, y - 0.012, z - 0.03], 0.006); }
  during('steering', () => { // round its own middle
    torus(BLACK, WHEEL.r, WHEEL.thick, [0, 0, 0], false, 8, 36); disc(CHROME, 0.036, 0.019, [0, 0, 0], false, 12);
    for (const a of SPOKES) rod(CHROME, [0, 0, 0], [Math.cos(a) * (WHEEL.r - 0.008), Math.sin(a) * (WHEEL.r - 0.008), 0], 0.009);
  });

  // ---------- the bed, really empty, and the tailgate ----------
  box(PAINT, [1.6, 0.075, 1.52 + LONGER], [0, -0.115, -1.64 - SHIFT]); box(PAINT, [1.63, 0.5, 0.065], [0, 0.15, -0.866]);
  for (let i = -6; i <= 6; i++) box(PAINT, [0.032, 0.013, 1.43 + LONGER], [i * 0.116, -0.07, -1.64 - SHIFT]);
  for (const s of [-1, 1]) {
    box(PAINT, [0.075, 0.46, 1.5 + LONGER], [s * 0.805, 0.16, -1.635 - SHIFT]); soft(PAINT, [0.3, 0.29, 0.84], [s * 0.707, 0.048, -1.5], 0.1);
    line(CHROME, [REAR + 0.09, -1.5, -0.98].map((z): V => [s * 0.836, top(z) + 0.012, z]), 0.008); for (const z of [-1.01, REAR + 0.24]) torus(BRUSHED, 0.026, 0.004, [s * 0.753, 0.27, z], true, 3, 10);
    // the corners either side of the gate, with the lamps
    box(PAINT, [0.175, 0.605, 0.08], [s * 0.803, 0.05, REAR + 0.029]); soft(CHROME, [0.16, 0.277, 0.036], [s * 0.84, 0.065, REAR - 0.023], 0.016); box(BLACK, [0.133, 0.25, 0.015], [s * 0.84, 0.065, REAR - 0.047]); box(RED, [0.112, 0.229, 0.018], [s * 0.84, 0.074, REAR - 0.06]);
    for (let i = 0; i < 5; i++) box(BLACK, [0.112, 0.004, 0.004], [s * 0.84, -0.01 + i * 0.042, REAR - 0.07]);
    add(new CylinderGeometry(0.032, 0.036, 0.3, 10), CHROME, at([s * 0.65, -0.293, REAR + 0.05], Math.PI / 2)); disc(BLACK, 0.026, 0.006, [s * 0.65, -0.293, REAR - 0.102], false, 8);
  }
  during('tailgate', () => {
    soft(PAINT, [1.43, 0.605, 0.08], [0, 0.05, REAR + 0.029], 0.02); soft(PAINT, [1.33, 0.267, 0.015], [0, 0.058, REAR - 0.018], 0.006); box(CHROME, [0.173, 0.038, 0.022], [0, 0.268, REAR - 0.026]);
    for (const s of [-1, 1]) box(CHROME, [0.15, 0.025, 0.015], [s * 0.59, -0.214, REAR - 0.028]);
  });

  // ---------- the face, the lamps and the bumpers ----------
  box(PAINT, [1.79, 0.43, 0.09], [0, 0.092, 2.405]); box(BLACK, [1.79, 0.267, 0.025], [0, 0.12, 2.461]); box(CHROME, [1.8, 0.022, 0.025], [0, 0.268, 2.475]); box(CHROME, [1.8, 0.014, 0.025], [0, -0.024, 2.475]);
  for (let i = 0; i < 8; i++) box(BRUSHED, [1.02, 0.007, 0.018], [0, 0.006 + i * 0.032, 2.481]);
  for (let i = -6; i <= 6; i++) box(BRUSHED, [0.004, 0.225, 0.015], [i * 0.08, 0.116, 2.48]);
  for (const x of [-0.788, -0.586, 0.586, 0.788]) {
    disc(BRUSHED, 0.099, 0.024, [x, 0.125, 2.479], false, 20); torus(CHROME, 0.09, 0.009, [x, 0.125, 2.498], false, 4, 20);
    add(new SphereGeometry(0.082, 14, 4, 0, Math.PI * 2, 0, Math.PI / 2), LAMP, at([x, 0.125, 2.498], Math.PI / 2, 0, 0, new Vector3(1, 0.19, 1)));
  }
  for (const s of [-1, 1]) { box(CHROME, [0.191, 0.063, 0.026], [s * 0.748, -0.073, 2.463]); box(AMBER, [0.162, 0.039, 0.013], [s * 0.748, -0.072, 2.481]); }
  for (const s of [-1, 1]) {
    const end = s < 0 ? -LONGER : 0;
    skin(CHROME, [-1, -0.94, -0.85, -0.7, -0.4, 0, 0.4, 0.7, 0.85, 0.94, 1].map((u) => u * 0.993), steps(8), (x, v) => { const a = v * Math.PI * 2; return [x, -0.184 + Math.cos(a) * 0.068, s * (2.486 - 0.1 * (Math.abs(x) / 0.993) ** 8) + end + s * Math.sin(a) * 0.068]; }, [0, 0, s]);
    for (const x of [-0.545, 0.545]) box(CHROME, [0.05, 0.226, 0.065], [x, -0.145, s * 2.535 + end]);
  }
  box(CHROME, [0.29, 0.114, 0.014], [0, -0.182, REAR - 0.12]); box(BLACK, [0.266, 0.09, 0.004], [0, -0.18, REAR - 0.128]);

  // ---------- one wheel, its good side toward +x ----------
  during('wheel', () => {
    const { wheel: R } = SIZE;
    add(new LatheGeometry([[0.245, -0.135], [0.3, -0.149], [0.354, -0.13], [R, -0.075], [R, 0.075], [0.354, 0.13], [0.3, 0.149], [0.245, 0.135]].map(([r, x]) => new Vector2(r, x)), 24).rotateZ(-Math.PI / 2), RUBBER);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; box(BLACK, [0.142, 0.006, 0.02], [0, Math.cos(a) * 0.377, Math.sin(a) * 0.377], a); }
    disc(BLACK, 0.249, 0.24, [0, 0, 0], true, 16); disc(STEEL, 0.184, 0.008, [0.127, 0, 0], true, 12); torus(CHROME, 0.243, 0.017, [0.143, 0, 0], true, 3, 22);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2, p = (r: number, w: number, x: number): V => [x, Math.cos(w) * r, Math.sin(w) * r];
      patch(CHROME, [p(0.052, a - 0.26, 0.167), p(0.229, a - 0.09, 0.149), p(0.229, a + 0.09, 0.149), p(0.052, a + 0.26, 0.167)], [1, 0, 0]); rod(BRUSHED, p(0.064, a, 0.153), p(0.223, a, 0.14), 0.014); disc(CHROME, 0.009, 0.012, p(0.064, a + 0.4, 0.174), true, 5);
    }
    disc(CHROME, 0.049, 0.022, [0.17, 0, 0], true, 10); disc(BLACK, 0.025, 0.003, [0.184, 0, 0], true, 6);
  });

  // ---------- join each piece, and hang it on its hinge ----------
  const plain = agedMetal(false), both = agedMetal(true), clear = agedGlass();
  let triangles = 0;
  const holder = (p: Piece, hinge: V = [0, 0, 0], own = false) => {
    const g = new Group(), shape = own ? new Vector3() : new Vector3(0, UP, SHIFT).sub(new Vector3(...hinge));
    g.name = `car ${p}`; g.position.set(...hinge);
    for (const [list, m] of [[solid[p], p === 'hood' || p === 'left' || p === 'right' ? both : plain], [glass[p], clear]] as [BufferGeometry[] | undefined, Material][]) {
      if (!list) continue;
      const joined = mergeGeometries(list).translate(shape.x, shape.y, shape.z), mesh = new Mesh(joined, m);
      list.forEach((x) => x.dispose()); mesh.castShadow = (m === plain || m === both) && p !== 'wheel' && p !== 'steering' && p !== 'needle'; mesh.receiveShadow = m !== clear;
      triangles += (joined.index!.count / 3) * (p === 'wheel' ? 4 : p === 'needle' ? 3 : 1); g.add(mesh);
    }
    return g;
  };
  const object = new Group(), lid = holder('hood', [0, 0.43 + UP, 0.85 + SHIFT]), left = holder('left', [0.93, 0, DOOR1 + SHIFT]), right = holder('right', [-0.93, 0, DOOR1 + SHIFT]), gate = holder('tailgate', [0, -0.2525 + UP, REAR - 0.011 + SHIFT]);
  const steering = holder('steering', [0, 0, 0], true), column = new Group();
  column.position.set(WHEEL.x, WHEEL.y, WHEEL.z); column.rotation.x = WHEEL.lean; column.add(steering);
  const pointer = holder('needle', [0, 0, 0], true), needles = [0.6, 0.4, 0.2].map((x) => { const n = pointer.clone(); n.position.set(x, 0.423 + UP, 0.4925 + SHIFT); object.add(n); return n; });
  const tire = holder('wheel', [0, 0, 0], true), wheels = [[1, SIZE.frontAxle], [-1, SIZE.frontAxle], [1, SIZE.rearAxle], [-1, SIZE.rearAxle]].map(([s, z]) => {
    const hub = new Group(), turn = new Group(); // the hub steers, and what is in it rolls
    for (const c of tire.children) { const m = (c as Mesh).clone(); if (s < 0) m.rotation.y = Math.PI; turn.add(m); }
    hub.position.set(s * SIZE.wheelX, SIZE.wheel, z); hub.add(turn); object.add(hub); return hub;
  });
  // the four of them throw one plain shadow, and the steering wheel none: it is under the roof
  object.add(shade(mergeGeometries(wheels.map((w) => new CylinderGeometry(SIZE.wheel, SIZE.wheel, 0.29, 16).rotateZ(Math.PI / 2).translate(...w.position.toArray()))), 'wheels shade'));
  // the dark under it, so it sits on the ground and does not seem to float
  const dark = document.createElement('canvas'); dark.width = 32; dark.height = 64;
  const ink = dark.getContext('2d')!, picture = ink.createImageData(32, 64), edge = (t: number) => Math.min(1, (1 - Math.abs(t * 2 - 1)) * 3.2);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 32; x++) picture.data[(y * 32 + x) * 4 + 3] = 165 * edge((x + 0.5) / 32) * edge((y + 0.5) / 64);
  ink.putImageData(picture, 0, 0);
  const under = new Mesh(new PlaneGeometry(2.5, 6).rotateX(-Math.PI / 2), new MeshBasicNodeMaterial({ map: new CanvasTexture(dark), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  under.name = 'under the car'; under.position.y = 0.035; object.add(under);
  // the lamps when they are on: thin skins over the ones in the body, always there and only ever turned up or down, so nothing has to be built while you play
  const shine = (hex: string, name: string, shapes: BufferGeometry[]) => {
    const level = uniform(0), m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }), mesh = new Mesh(mergeGeometries(shapes), m);
    m.colorNode = color(hex).mul(level); mesh.name = name; mesh.visible = true; object.add(mesh); return level;
  };
  const heads = shine('#fff0d2', 'headlights', HEADS.x.map((x) => new SphereGeometry(0.084, 14, 4, 0, Math.PI * 2, 0, Math.PI / 2).applyMatrix4(at([x, HEADS.y, HEADS.z], Math.PI / 2, 0, 0, new Vector3(1, 0.24, 1)))));
  const tails = shine('#ff0300', 'tail lights', TAILS.x.map((x) => new BoxGeometry(0.114, 0.231, 0.02).translate(x, TAILS.y, TAILS.z)));
  object.name = 'El Cajon'; object.add(holder('body'), lid, left, right, gate, column);
  return {
    object, wheels, steering, needles, triangles, metal: plain, lid,
    hood(k) { lid.rotation.x = -1.15 * k; }, door(s, k) { (s > 0 ? left : right).rotation.y = -s * 1.15 * k; }, tailgate(k) { gate.rotation.x = (-Math.PI / 2) * k; },
    glow(head, tail) { heads.value = head; tails.value = tail; },
  };
}
