/**
 * A small carpenter: boxes, beams and flat faces in the worn building textures, merged into as few meshes as possible.
 * From Open Most Days (`game/src/world/kit.ts`), with only the layers this game uses, and each corner's height kept for the dirt.
 */
import { BufferAttribute, BufferGeometry } from 'three/webgpu';

/** The order the pictures are stacked in. */
export const LAYERS = ['tin', 'door', 'trim', 'house_trim', 'siding', 'house_roof', 'stone', 'brick', 'planks', 'shingle', 'wood', 'green', 'asphalt', 'concrete', 'plain'] as const;
export type Layer = (typeof LAYERS)[number];
/** Metres across one repeat of a layer. */
const SPAN: Partial<Record<Layer, number>> = { tin: 5.4, wood: 2.4, door: 2.4, planks: 3, concrete: 5 };
export type Look = { layer: Layer; tint?: [number, number, number]; rough?: number };
type V = [number, number, number];

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V) => Math.hypot(...a);
const unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Kit {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private col: number[] = []; private lay: number[] = []; private idx: number[] = [];
  private ox = 0; private oy = 0; private oz = 0; private c = 1; private s = 0;
  private riseX = 0; private riseZ = 0;

  /** Work in a frame at (x, y, z) turned by `yaw` about y (yaw 0: front faces +z) until the next call. */
  at(x: number, y: number, z: number, yaw = 0, riseX = 0, riseZ = 0): this { this.ox = x; this.oy = y; this.oz = z; this.c = Math.cos(yaw); this.s = Math.sin(yaw); this.riseX = riseX; this.riseZ = riseZ; return this; }
  get triangles() { return this.idx.length / 3; }
  /** Corners so far. */
  get points() { return this.lay.length / 2; }

  /** A flat face; corners anticlockwise from outside. `u` runs from the first corner to the second. The texture starts at `from`, so pieces of one wall that share it line up. */
  face(points: V[], look: Look, from: V = points[0]): this {
    const k = SPAN[look.layer] ?? 4, [a, b] = points, ux = unit(sub(b, a)), n = unit(cross(sub(b, a), sub(points[points.length - 1], a))), vx = cross(n, ux);
    const t = look.tint ?? [1, 1, 1], base = this.pos.length / 3, shift = (from[0] * 0.37 + from[2] * 0.61 + from[1] * 0.13) % 1;
    const tilted = this.riseX || this.riseZ ? unit([n[0] - n[1] * this.riseX, n[1], n[2] - n[1] * this.riseZ]) : n;
    for (const p of points) {
      const d = sub(p, from);
      this.pos.push(this.ox + p[0] * this.c + p[2] * this.s, this.oy + p[1] + p[0] * this.riseX + p[2] * this.riseZ, this.oz - p[0] * this.s + p[2] * this.c);
      this.nor.push(tilted[0] * this.c + tilted[2] * this.s, tilted[1], -tilted[0] * this.s + tilted[2] * this.c);
      this.uv.push((d[0] * ux[0] + d[1] * ux[1] + d[2] * ux[2]) / k + shift, (d[0] * vx[0] + d[1] * vx[1] + d[2] * vx[2]) / k + shift);
      this.col.push(...t.map((v) => Math.round(Math.min(1, v) * 255)), Math.round((look.rough ?? 0.92) * 255));
      this.lay.push(LAYERS.indexOf(look.layer), p[1]);
    }
    for (let i = 2; i < points.length; i++) this.idx.push(base, base + i - 1, base + i);
    return this;
  }

  /** A squared timber or slab from `a` to `b`: `w` across, `h` tall (measured square to it), its middle on the line. */
  beam(a: V, b: V, w: number, h: number, look: Look, up: V = [0, 1, 0]): this {
    const d = unit(sub(b, a)), r = unit(cross(d, Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.99 ? [1, 0, 0] : up)), u = cross(r, d);
    const q = (e: V, i: number, j: number): V => [0, 1, 2].map((k) => e[k] + r[k] * i * (w / 2) + u[k] * j * (h / 2)) as V;
    this.face([q(a, 1, -1), q(b, 1, -1), q(b, 1, 1), q(a, 1, 1)], look).face([q(b, -1, -1), q(a, -1, -1), q(a, -1, 1), q(b, -1, 1)], look);
    this.face([q(a, 1, 1), q(b, 1, 1), q(b, -1, 1), q(a, -1, 1)], look).face([q(b, 1, -1), q(a, 1, -1), q(a, -1, -1), q(b, -1, -1)], look);
    return this.face([q(a, -1, -1), q(a, 1, -1), q(a, 1, 1), q(a, -1, 1)], look).face([q(b, 1, -1), q(b, -1, -1), q(b, -1, 1), q(b, 1, 1)], look);
  }

  /** A board on a wall (the wall faces +z): its front and its four edges. */
  slab(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, look: Look): this {
    this.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], look).face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], look);
    this.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], look);
    return this.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], look).face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], look);
  }

  /** A box standing on `y`, centred on (x, z). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, look: Look): this {
    return w >= d ? this.beam([x - w / 2, y + h / 2, z], [x + w / 2, y + h / 2, z], d, h, look) : this.beam([x, y + h / 2, z - d / 2], [x, y + h / 2, z + d / 2], w, h, look);
  }

  /** A post, square, from the ground up. */
  post(x: number, y: number, z: number, t: number, h: number, look: Look): this { return this.beam([x, y, z], [x, y + h, z], t, t, look, [0, 0, 1]); }

  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('color', new BufferAttribute(new Uint8Array(this.col), 4, true));
    g.setAttribute('_layer', new BufferAttribute(new Float32Array(this.lay), 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}
