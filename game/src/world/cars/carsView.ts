/** Draws the parked cars (`models.ts` says which, `body.ts` their shape), square by square, with what eighteen years outdoors did to them: paint gone dull, rust along the foot and the arches, dirt, and moss where the wet stays. */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardNodeMaterial, type Node, type Texture } from 'three/webgpu';
import { abs, attribute, cameraPosition, clamp, float, luminance, max, min, mix, normalWorldGeometry, normalize, positionWorld, select, smoothstep, texture, varying, vec2, vec3 } from 'three/tsl';
import type { CarPart } from '../../build/strip';
import { shade } from '../../land/world/shade';
import { parkedPose, type Item } from '../clutter';
import { PIECES, STUFF, carOf, type Car, type Panes, type Piece, type Shape } from './body';
import { COLORS, MODELS, type Look, type ModelName } from './models';

type F = Node<'float'>; type V3 = Node<'vec3'>;
/** The body's material. `color`: paint, and how rough. `_car`: how metal, how likely it rusts, whether it is car paint (1), something outside (0) or something in the cabin (a half), how high over the road (2.55 m is 1). `uv`: metres along the car and round it, moved by its luck. */
export function paintMaterial(weather: Texture): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial(); m.name = 'parked cars';
  const base = attribute('color', 'vec4') as Node<'vec4'>, car = attribute('_car', 'vec4') as Node<'vec4'>, at = varying(attribute('uv', 'vec2') as Node<'vec2'>), metal = car.x, prone = car.y, painted = smoothstep(0.7, 0.8, car.z) as unknown as F, outside = float(1).sub(smoothstep(0.3, 0.4, car.z).mul(float(1).sub(painted))) as unknown as F, high = car.w.mul(2.55), up = smoothstep(0.35, 0.85, normalWorldGeometry.y) as unknown as F;
  const wide = texture(weather, at.div(2.9)) as unknown as Node<'vec4'>, close = texture(weather, at.yx.div(0.83)) as unknown as Node<'vec4'>, tiny = texture(weather, at.div(0.31)) as unknown as Node<'vec4'>;
  // the sun takes the gloss, then the color: worst on what faces up
  const worn = clamp(smoothstep(0.38, 0.72, wide.r.mul(0.55).add(close.r.mul(0.3)).add(up.mul(0.22))).mul(up.mul(0.55).add(0.35)), 0, 1).mul(painted) as unknown as F, gray = vec3(luminance(base.rgb));
  let c = mix(base.rgb, mix(base.rgb, gray, 0.3).mul(0.82).add(0.075), worn) as unknown as V3; c = c.mul(wide.b.mul(0.14).add(0.9)) as unknown as V3;
  // rust: bubbles first, then whole patches, with a dark rim
  const eats = prone.mul(0.62).add(close.r.mul(0.42)).add(wide.r.mul(0.36)).add(tiny.r.mul(0.14)) as unknown as F, rust = smoothstep(0.86, 0.95, eats).mul(step01(prone)) as unknown as F, rim = smoothstep(0.8, 0.87, eats).mul(float(1).sub(rust)).mul(step01(prone)) as unknown as F, brown = mix(vec3(0.075, 0.026, 0.012), vec3(0.2, 0.078, 0.028), tiny.r.mul(0.6).add(close.b.mul(0.4)));
  c = mix(c, c.mul(vec3(0.55, 0.36, 0.24)), rim.mul(0.8)) as unknown as V3; c = mix(c, brown, rust) as unknown as V3;
  // streaks run down from it, dirt is thrown up from the road, dust lies on top, and moss sits in the wet corners
  const runs = smoothstep(0.55, 0.9, (texture(weather, vec2(at.x.div(0.9), at.y.div(5))) as unknown as Node<'vec4'>).g).mul(float(1).sub(up)).mul(painted), splash = smoothstep(0.62, 0.12, high.add(close.r.mul(0.35)).sub(0.12)).mul(float(1).sub(up)).mul(outside), dust = up.mul(wide.r.mul(0.5).add(close.g.mul(0.3)).add(0.08)), green = smoothstep(0.7, 0.86, wide.r.mul(0.5).add(close.r.mul(0.42)).add(up.mul(0.13))).mul(smoothstep(0.25, 0.8, normalWorldGeometry.y)).mul(outside);
  c = mix(c, c.mul(vec3(0.6, 0.5, 0.4)), runs.mul(0.5)) as unknown as V3; c = mix(c, vec3(0.085, 0.07, 0.05), splash.mul(0.62)) as unknown as V3; c = mix(c, vec3(0.15, 0.135, 0.105), dust.mul(0.42)) as unknown as V3; c = mix(c, mix(vec3(0.03, 0.045, 0.012), vec3(0.08, 0.1, 0.03), tiny.r), green.mul(0.85)) as unknown as V3;
  const dull = max(max(rust, green), max(splash.mul(0.8), dust.mul(0.75))) as unknown as F;
  m.colorNode = c; m.roughnessNode = clamp(mix(base.a.add(worn.mul(0.35)), 0.95, dull), 0.08, 1); m.metalnessNode = metal.mul(float(1).sub(dull)); return m;
}
const step01 = (prone: F) => smoothstep(0.02, 0.14, prone);
/** Its windows: you see the seats through them, under a film that is thickest at the foot and in the corners. */
export function windowMaterial(weather: Texture): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial({ metalness: 0, transparent: true, depthWrite: false, side: DoubleSide }); m.name = 'car glass';
  const at = varying(attribute('uv', 'vec2') as Node<'vec2'>), p = positionWorld, cloud = texture(weather, vec2(p.x.add(p.z), p.y.mul(0.7)).div(2.1)) as unknown as Node<'vec4'>, edge = min(min(at.x, float(1).sub(at.x)), min(at.y, float(1).sub(at.y))), see = normalize(p.sub(cameraPosition)), slant = abs(see.dot(normalWorldGeometry)), inside = normalWorldGeometry.dot(see).greaterThan(0);
  const film = clamp(smoothstep(0.5, 0.95, cloud.r).mul(0.2).add(smoothstep(0.11, 0, edge).mul(0.3)).add(smoothstep(0.3, 0, at.y).mul(0.14)).add(cloud.g.mul(0.05)).add(0.03), 0, 0.7), sheen = float(0.05).add(float(0.95).mul(float(1).sub(slant).pow(5))).mul(select(inside, 0.15, 1));
  m.colorNode = mix(vec3(0.012, 0.016, 0.015), vec3(0.1, 0.094, 0.078), smoothstep(0.08, 0.5, film)); m.roughnessNode = mix(float(0.12), float(0.85), smoothstep(0.1, 0.6, film)); m.opacityNode = clamp(film.mul(select(inside, 0.4, 1)).add(select(inside, 0.03, 0.14)).add(sheen), 0, 0.92); return m;
}

const made = new Map<string, Car>();
/** `lo`: as it looks from afar. */
export const carNamed = (m: ModelName, lo = false): Car => { const k = `${m} ${lo}`; return made.get(k) ?? made.set(k, carOf(MODELS[m], lo)).get(k)!; };
const SQUARE = 48, /** Nearer than this to a square (m) its cars are drawn whole, with all the fine work. Beyond it there is the plain one. */ NEAR = 34, FAR = 420;
/** How far it comes down when its wheels are gone. */ export const DOWN = 0.2;

type Mesh_ = 'low' | 'far' | 'near' | 'glass';
type Run = { mesh: Mesh_; from: number; to: number };
class Heap {
  pos: Float32Array; nor: Int8Array; col: Uint8Array; car: Uint8Array; uv: Float32Array; idx: Uint32Array; n = 0; m = 0;
  constructor(corners: number, thirds: number) { this.pos = new Float32Array(corners * 3); this.nor = new Int8Array(corners * 4); this.col = new Uint8Array(corners * 4); this.car = new Uint8Array(corners * 4); this.uv = new Float32Array(corners * 2); this.idx = new Uint32Array(thirds); }
  geometry(): BufferGeometry { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(this.pos, 3)); g.setAttribute('normal', new BufferAttribute(this.nor, 4, true)); g.setAttribute('color', new BufferAttribute(this.col, 4, true)); g.setAttribute('_car', new BufferAttribute(this.car, 4, true)); g.setAttribute('uv', new BufferAttribute(this.uv, 2)); g.setIndex(new BufferAttribute(this.n < 65535 ? new Uint16Array(this.idx) : this.idx, 1)); g.computeBoundingSphere(); return g; }
}
const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);

export type CarsView = { object: Group; update(at: { position: { x: number; y: number; z: number } }): void; /** Takes a part of one away, or all of it. */ gone(it: Item, part?: CarPart): void };
export function createCars(looks: ReadonlyMap<Item, Look>, groundAt: (x: number, z: number) => number, weather: Texture): CarsView {
  const object = new Group(), paint = paintMaterial(weather), window = windowMaterial(weather), squares = new Map<string, Item[]>(), all: Record<Mesh_, Mesh>[] = []; object.name = 'parked cars';
  const lies = new Map<Item, { low: Mesh; far: Mesh; near: Mesh; glass: Mesh; runs: Record<Piece, Run[]>; corners: Record<Mesh_, [number, number]>; down: boolean; /** Up, for this one. */ up: [number, number, number] }>(), hulls = { pos: [] as number[], idx: [] as number[] }, shadow = new Map<Item, { corners: [number, number]; thirds: [number, number] }>();
  for (const it of looks.keys()) { const k = `${Math.floor(it.x / SQUARE)},${Math.floor(it.z / SQUARE)}`; (squares.get(k) ?? squares.set(k, []).get(k)!).push(it); }
  for (const items of squares.values()) {
    const cars = items.map((it) => carNamed(looks.get(it)!.model)), sum = (f: (c: Car) => number) => cars.reduce((s, c) => s + f(c), 0), sizes = (k: 'far' | 'near') => [sum((c) => PIECES.reduce((s, p) => s + c[k][p].pos.length / 3, 0)), sum((c) => PIECES.reduce((s, p) => s + c[k][p].idx.length, 0))] as const;
    const plain = items.map((it) => carNamed(looks.get(it)!.model, true)), heaps = { low: new Heap(plain.reduce((s, c) => s + PIECES.reduce((q, p) => q + c.far[p].pos.length / 3, 0), 0), plain.reduce((s, c) => s + PIECES.reduce((q, p) => q + c.far[p].idx.length, 0), 0)), far: new Heap(...sizes('far')), near: new Heap(...sizes('near')), glass: new Heap(sum((c) => c.glass.pos.length / 3), sum((c) => c.glass.idx.length)) }, told: (() => void)[] = [], meshes = {} as Record<Mesh_, Mesh>;
    items.forEach((it, i) => {
      const car = cars[i], look = looks.get(it)!, color = COLORS[look.color], pose = parkedPose(it, groundAt), c = Math.cos(it.yaw), s = Math.sin(it.yaw), luck = (it.seed % 977) * 0.0137, /** Some stood drier than others. */ age = 0.7 + ((it.seed % 101) / 101) * 0.4, runs = { body: [], wheels: [], engine: [], doors: [] } as Record<Piece, Run[]>;
      const up = ((x: number, z: number): [number, number, number] => { const l = Math.hypot(x, 1, z); return [x / l, 1 / l, z / l]; })(-(pose.pitch * c + pose.roll * s), -(-pose.pitch * s + pose.roll * c));
      const lay = (h: Heap, from: Shape | Panes, painted: boolean) => {
        const base = h.n, n = from.pos.length / 3;
        for (let k = 0; k < n; k++) {
          const x = from.pos[k * 3], y = from.pos[k * 3 + 1], z = from.pos[k * 3 + 2], nx = from.nor[k * 3], ny = from.nor[k * 3 + 1], nz = from.nor[k * 3 + 2], a = h.n++;
          h.pos[a * 3] = it.x + x * c + z * s; h.pos[a * 3 + 1] = pose.y + y + x * pose.pitch + z * pose.roll; h.pos[a * 3 + 2] = it.z - x * s + z * c;
          const mx = nx - ny * pose.pitch, mz = nz - ny * pose.roll, l = Math.hypot(mx, ny, mz) || 1; h.nor[a * 4] = Math.round(((mx * c + mz * s) / l) * 127); h.nor[a * 4 + 1] = Math.round((ny / l) * 127); h.nor[a * 4 + 2] = Math.round(((mz * c - mx * s) / l) * 127);
          if (!painted) { h.uv[a * 2] = (from as Panes).uv[k * 2]; h.uv[a * 2 + 1] = (from as Panes).uv[k * 2 + 1]; continue; }
          const { what, rust } = from as Shape, [r, g, b, rough, metal, eats] = STUFF[what[k]], own = what[k] === 'paint' ? color : null;
          h.col[a * 4] = byte(own ? own[0] : r); h.col[a * 4 + 1] = byte(own ? own[1] : g); h.col[a * 4 + 2] = byte(own ? own[2] : b); h.col[a * 4 + 3] = byte(rough);
          h.car[a * 4] = byte(metal); h.car[a * 4 + 1] = byte(eats * rust[k] * age); h.car[a * 4 + 2] = own ? 255 : what[k] === 'cloth' || what[k] === 'dash' ? 128 : 0; h.car[a * 4 + 3] = byte(y / 2.55); { const over = Math.max(0, it.wide / 2 - Math.abs(z)), flat = ny > 0.6; h.uv[a * 2] = x + (flat ? 0 : Math.sign(x) * over) + luck; h.uv[a * 2 + 1] = y + (flat ? over : 0) + (z < 0 ? 5.3 : 0) + luck * 1.7; } // round the corners in one go, so nothing smears over the nose
        }
        const start = h.m; for (const k of from.idx) h.idx[h.m++] = base + k; return [start, h.m] as const;
      };
      const starts = { low: heaps.low.n, far: heaps.far.n, near: heaps.near.n, glass: heaps.glass.n };
      for (const k of ['low', 'far', 'near'] as const) for (const p of PIECES) { const [from, to] = lay(heaps[k], k === 'low' ? plain[i].far[p] : car[k][p], true); if (to > from) runs[p].push({ mesh: k, from, to }); }
      { const [from, to] = lay(heaps.glass, car.glass, false); runs.doors.push({ mesh: 'glass', from, to }); }
      const corners = { low: [starts.low, heaps.low.n], far: [starts.far, heaps.far.n], near: [starts.near, heaps.near.n], glass: [starts.glass, heaps.glass.n] } as Record<Mesh_, [number, number]>;
      { const o = hulls.pos.length / 3, t = hulls.idx.length, { pos, idx } = car.hull; for (let k = 0; k < pos.length; k += 3) { const [x, y, z] = [pos[k], pos[k + 1], pos[k + 2]]; hulls.pos.push(it.x + x * c + z * s, pose.y + y + x * pose.pitch + z * pose.roll, it.z - x * s + z * c); } for (const k of idx) hulls.idx.push(o + k); shadow.set(it, { corners: [o, hulls.pos.length / 3], thirds: [t, hulls.idx.length] }); }
      told.push(() => lies.set(it, { ...meshes, runs, corners, down: false, up }));
    });
    for (const k of ['low', 'far', 'near', 'glass'] as const) { const m = new Mesh(heaps[k].geometry(), k === 'glass' ? window : paint); m.name = `cars ${k}`; m.receiveShadow = k !== 'glass'; if (k === 'glass') m.renderOrder = 1; meshes[k] = m; object.add(m); }
    all.push(meshes);
    for (const f of told) f();
  }
  // all of them throw one shadow together
  const dark = new BufferGeometry(); dark.setAttribute('position', new BufferAttribute(new Float32Array(hulls.pos), 3)); dark.setIndex(hulls.idx); dark.computeBoundingSphere(); if (hulls.idx.length) object.add(shade(dark, 'cars shade'));
  return {
    object,
    update(at) { for (const m of all) { const q = m.far.geometry.boundingSphere!, d = Math.hypot(at.position.x - q.center.x, at.position.z - q.center.z) - q.radius, whole = d < NEAR; m.low.visible = !whole && d < FAR; m.far.visible = m.near.visible = m.glass.visible = whole; } },
    gone(it, part) {
      const l = lies.get(it); if (!l) return;
      const blank = (g: BufferGeometry, from: number, to: number) => { const i = g.index!; (i.array as Uint16Array).fill(0, from, to); i.needsUpdate = true; }, sink = (g: BufferGeometry, from: number, to: number) => { const a = g.getAttribute('position') as BufferAttribute, q = a.array as Float32Array; for (let i = from; i < to; i++) for (let j = 0; j < 3; j++) q[i * 3 + j] -= l.up[j] * DOWN; a.needsUpdate = true; }, own = shadow.get(it)!;
      for (const p of part ? [part] : PIECES) for (const r of l.runs[p]) blank(l[r.mesh].geometry, r.from, r.to); if (!part) blank(dark, ...own.thirds);
      if (part === 'wheels' && !l.down) { l.down = true; for (const k of ['low', 'far', 'near', 'glass'] as const) sink(l[k].geometry, ...l.corners[k]); sink(dark, ...own.corners); }
    },
  };
}
