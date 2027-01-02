/** Draws the parked cars (`models.ts` says which, `body.ts` their shape), square by square, with what eighteen years outdoors did to them: paint gone dull, rust along the foot and the arches, dirt, and moss where the wet stays. */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardNodeMaterial, Vector2, type Node, type Texture } from 'three/webgpu';
import { abs, attribute, cameraPosition, clamp, float, fract, luminance, max, min, mix, normalWorldGeometry, normalize, positionLocal, positionWorld, select, smoothstep, step, texture, uniform, varying, vec2, vec3 } from 'three/tsl';
import type { CarPart } from '../../build/strip';
import { shade } from '../../land/world/shade';
import { parkedPose, type Item } from '../clutter';
import { PIECES, STUFF, carOf, type Car, type Panes, type Piece, type Shape } from './body';
import { COLORS, MODELS, type Look } from './models';
import { RIGS, rigOf, type RigName } from './rigs';

type F = Node<'float'>; type V3 = Node<'vec3'>;
/** Nearer than this (m) a car is drawn whole, with all the fine work, and its windows are clear. */
export const NEAR = 40;
/** Where you are, for choosing between the whole car and the plain one. */
const eye = uniform(new Vector2(1e6, 1e6));
/** Every car is there twice: whole and plain. Which of the two you see is up to how far off it stands (`_at`: its middle); the other one is folded up into nothing. */
const shownWhere = (lo: boolean) => { const d = (attribute('_at', 'vec2') as Node<'vec2'>).sub(eye).length(); return select(lo ? d.lessThan(NEAR) : d.greaterThanEqual(NEAR), vec3(0, -900, 0), positionLocal); };
/** The body's material. `color`: paint, and how rough. `_car`: how metal, how likely it rusts, whether it is car paint (1), something outside (0) or something in the cabin (a half), how high over the road (2.55 m is 1). `uv`: metres along the car and round it, moved by its luck. */
export function paintMaterial(weather: Texture, lo = false, moves = false): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial(); m.name = lo ? 'parked cars afar' : 'parked cars'; if (!moves) m.positionNode = shownWhere(lo);
  const base = attribute('color', 'vec4') as Node<'vec4'>, car = attribute('_car', 'vec4') as Node<'vec4'>, at = varying(attribute('uv', 'vec2') as Node<'vec2'>), metal = car.x, prone = car.y, painted = smoothstep(0.7, 0.8, car.z) as unknown as F, outside = float(1).sub(smoothstep(0.3, 0.4, car.z).mul(float(1).sub(painted))) as unknown as F, high = car.w.mul(2.55), up = smoothstep(0.35, 0.85, normalWorldGeometry.y) as unknown as F;
  const wide = texture(weather, at.div(2.9)) as unknown as Node<'vec4'>, close = texture(weather, at.yx.div(0.83)) as unknown as Node<'vec4'>, tiny = texture(weather, at.div(0.31)) as unknown as Node<'vec4'>;
  // the sun takes the gloss, then the color: worst on what faces up
  const worn = clamp(smoothstep(0.38, 0.72, wide.r.mul(0.55).add(close.r.mul(0.3)).add(up.mul(0.22))).mul(up.mul(0.55).add(0.35)), 0, 1).mul(painted) as unknown as F, gray = vec3(luminance(base.rgb));
  let c = mix(base.rgb, mix(base.rgb, gray, 0.22).mul(0.86).add(0.045), worn.mul(0.85)) as unknown as V3; c = c.mul(wide.b.mul(0.14).add(0.9)) as unknown as V3;
  // rust: bubbles first, then whole patches, with a dark rim
  const eats = prone.mul(0.62).add(close.r.mul(0.42)).add(wide.r.mul(0.36)).add(tiny.r.mul(0.14)) as unknown as F, rust = smoothstep(0.86, 0.95, eats).mul(step01(prone)) as unknown as F, rim = smoothstep(0.8, 0.87, eats).mul(float(1).sub(rust)).mul(step01(prone)) as unknown as F, brown = mix(vec3(0.075, 0.026, 0.012), vec3(0.2, 0.078, 0.028), tiny.r.mul(0.6).add(close.b.mul(0.4)));
  c = mix(c, c.mul(vec3(0.55, 0.36, 0.24)), rim.mul(0.8)) as unknown as V3; c = mix(c, brown, rust) as unknown as V3;
  // streaks run down from it, dirt is thrown up from the road, dust lies on top, and moss sits in the wet corners
  const runs = smoothstep(0.55, 0.9, (texture(weather, vec2(at.x.div(0.9), at.y.div(5))) as unknown as Node<'vec4'>).g).mul(float(1).sub(up)).mul(painted), splash = smoothstep(0.62, 0.12, high.add(close.r.mul(0.35)).sub(0.12)).mul(float(1).sub(up)).mul(outside), dust = up.mul(wide.r.mul(0.5).add(close.g.mul(0.3)).add(0.08)), green = smoothstep(0.7, 0.86, wide.r.mul(0.5).add(close.r.mul(0.42)).add(up.mul(0.13))).mul(smoothstep(0.25, 0.8, normalWorldGeometry.y)).mul(outside);
  c = mix(c, c.mul(vec3(0.66, 0.56, 0.46)), runs.mul(0.24)) as unknown as V3; c = mix(c, vec3(0.085, 0.07, 0.05), splash.mul(0.62)) as unknown as V3; c = mix(c, vec3(0.15, 0.135, 0.105), dust.mul(0.42)) as unknown as V3; c = mix(c, mix(vec3(0.03, 0.045, 0.012), vec3(0.08, 0.1, 0.03), tiny.r), green.mul(0.85)) as unknown as V3;
  const dull = max(max(rust, green), max(splash.mul(0.8), dust.mul(0.75))) as unknown as F;
  m.colorNode = c; m.roughnessNode = clamp(mix(base.a.add(worn.mul(0.35)), 0.95, dull), 0.08, 1); m.metalnessNode = metal.mul(float(1).sub(dull)); return m;
}
const step01 = (prone: F) => smoothstep(0.02, 0.14, prone);
/** One in so many of the cars outside has had a window smashed in: through that one you see all the way in. */
const SMASHED = 4;
/** Which of its side windows is gone: 0 for none. Always the same one, for everybody. */
export const smashed = (it: Pick<Item, 'seed' | 'level'>, sides: number): number => { const n = Math.imul(it.seed ^ 0x5bd1e995, 2654435761) >>> 8; return !sides || it.level !== undefined || n % SMASHED ? 0 : 1 + (Math.floor(n / SMASHED) % sides); };
/** Its windows, after eighteen years of rain and pollen: you can tell that there are seats in there, not see the street through it. Thickest at the foot and in the corners. A smashed one (its `uv` moved by 4) only has teeth left in the rubber. */
export function windowMaterial(weather: Texture, moves = false): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial({ metalness: 0, transparent: true, depthWrite: false, side: DoubleSide }); m.name = 'car glass'; if (!moves) m.positionNode = shownWhere(false);
  const raw = varying(attribute('uv', 'vec2') as Node<'vec2'>), gone = raw.x.greaterThan(2.5), at = vec2(select(gone, raw.x.sub(4), raw.x), raw.y), p = positionWorld, cloud = texture(weather, vec2(p.x.add(p.z), p.y.mul(0.7)).div(2.1)) as unknown as Node<'vec4'>, edge = min(min(at.x, float(1).sub(at.x)), min(at.y, float(1).sub(at.y))), see = normalize(p.sub(cameraPosition)), slant = abs(see.dot(normalWorldGeometry)), inside = normalWorldGeometry.dot(see).greaterThan(0);
  const film = clamp(smoothstep(0.5, 0.95, cloud.r).mul(0.2).add(smoothstep(0.11, 0, edge).mul(0.3)).add(smoothstep(0.3, 0, at.y).mul(0.14)).add(cloud.g.mul(0.05)).add(0.03), 0, 0.7), sheen = float(0.05).add(float(0.95).mul(float(1).sub(slant).pow(5))).mul(select(inside, 0.15, 1));
  const fine = texture(weather, vec2(p.x.add(p.z), p.y).div(0.45)) as unknown as Node<'vec4'>, runs = texture(weather, vec2(p.x.add(p.z).div(0.3), p.y.div(2.6))) as unknown as Node<'vec4'>, dirt = clamp(film.mul(1.1).add(fine.r.mul(0.22)).add(smoothstep(0.45, 0.85, runs.g).mul(0.2)), 0, 1);
  const tooth = (along: F, many: number, luck: number) => abs(fract(along.mul(many).add(luck)).mul(2).sub(1)) as unknown as F, jag = (along: F, deep: number, luck: number) => tooth(along, 3, luck).mul(0.6).add(tooth(along, 7.3, luck * 2).mul(0.4)).mul(deep).add(0.02) as unknown as F;
  const left = max(max(step(at.y, jag(at.x, 0.3, 0.2)), step(float(1).sub(at.y), jag(at.x, 0.13, 0.6))), max(step(at.x, jag(at.y, 0.12, 0.4)), step(float(1).sub(at.x), jag(at.y, 0.1, 0.1)))) as unknown as F;
  m.colorNode = mix(vec3(0.02, 0.022, 0.02), vec3(0.15, 0.14, 0.112), smoothstep(0.08, 0.75, dirt)); m.roughnessNode = mix(float(0.18), float(0.85), smoothstep(0.1, 0.6, dirt));
  m.opacityNode = select(inside, clamp(dirt.mul(0.5).add(0.45), 0, 0.9), clamp(dirt.mul(0.3).add(0.8).add(sheen), 0, 0.97)).mul(select(gone, left, 1)); return m;
}

const made = new Map<string, Drawn>(); type Drawn = Omit<Car, 'spec' | 'seat'>;
/** `lo`: as it looks from afar. */
export const carNamed = (m: Look['model'], lo = false): Drawn => { const k = `${m} ${lo}`; return made.get(k) ?? made.set(k, m in RIGS ? rigOf(m as RigName, lo) : carOf(MODELS[m as keyof typeof MODELS], lo)).get(k)!; };
/** The whole cars are drawn in small squares, the plain ones in big ones (m). */
const SQUARE = 48, TILE = 400;
/** How far it comes down when its wheels are gone. */ export const DOWN = 0.2;

type Mesh_ = 'low' | 'far' | 'near' | 'glass';
class Heap {
  pos: Float32Array; nor: Int8Array; col: Uint8Array; car: Uint8Array; uv: Float32Array; at: Float32Array; idx: Uint32Array; n = 0; m = 0;
  constructor(corners: number, thirds: number) { this.pos = new Float32Array(corners * 3); this.nor = new Int8Array(corners * 4); this.col = new Uint8Array(corners * 4); this.car = new Uint8Array(corners * 4); this.uv = new Float32Array(corners * 2); this.at = new Float32Array(corners * 2); this.idx = new Uint32Array(thirds); }
  geometry(): BufferGeometry { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(this.pos, 3)); g.setAttribute('normal', new BufferAttribute(this.nor, 4, true)); g.setAttribute('color', new BufferAttribute(this.col, 4, true)); g.setAttribute('_car', new BufferAttribute(this.car, 4, true)); g.setAttribute('uv', new BufferAttribute(this.uv, 2)); g.setAttribute('_at', new BufferAttribute(this.at, 2)); g.setIndex(new BufferAttribute(this.n < 65535 ? new Uint16Array(this.idx) : this.idx, 1)); g.computeBoundingSphere(); return g; }
}
const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);

export type CarsView = { object: Group; update(at: { position: { x: number; y: number; z: number } }): void; /** Takes a part of one away, or all of it. */ gone(it: Item, part?: CarPart): void };
type Lies = { mesh: Mesh; runs: Record<Piece, [number, number][]>; corners: [number, number] };
export function createCars(looks: ReadonlyMap<Item, Look>, groundAt: (x: number, z: number) => number, weather: Texture, moves = false): CarsView & { lies: ReadonlyMap<Item, Lies[]> } {
  const object = new Group(), whole = paintMaterial(weather, false, moves), plain = paintMaterial(weather, true, moves), window = windowMaterial(weather, moves), hulls = { pos: [] as number[], idx: [] as number[] }, shadow = new Map<Item, { corners: [number, number]; thirds: [number, number] }>(), parts = new Map<Item, Lies[]>(), ups = new Map<Item, [number, number, number]>(), down = new Set<Item>(), near: { meshes: Mesh[]; items: Item[] }[] = []; object.name = 'parked cars';
  const by = (size: number) => { const m = new Map<string, Item[]>(); for (const it of looks.keys()) { const k = `${Math.floor(it.x / size)},${Math.floor(it.z / size)}`; (m.get(k) ?? m.set(k, []).get(k)!).push(it); } return [...m.values()]; };
  /** One mesh with these cars in it. */
  const heap = (items: Item[], what: Mesh_): Mesh => {
    const shapes = items.map((it) => { const car = carNamed(looks.get(it)!.model, what === 'low'); return what === 'glass' ? [['doors', car.glass], ...(car.still ? [['body', car.still]] : [])] as [Piece, Panes][] : PIECES.map((p): [Piece, Shape] => [p, what === 'near' ? car.near[p] : car.far[p]]); }), all = shapes.flat(), h = new Heap(all.reduce((s, [, q]) => s + q.pos.length / 3, 0), all.reduce((s, [, q]) => s + q.idx.length, 0)), told: ((m: Mesh) => void)[] = [];
    items.forEach((it, i) => {
      const paint = COLORS[looks.get(it)!.color], /** Indoors nothing rains on it: it is only dull and dusty, with no moss and no mud. */ dry = it.level !== undefined, gray = paint[0] * 0.3 + paint[1] * 0.6 + paint[2] * 0.1, color = dry ? paint.map((v) => v * 0.68 + gray * 0.22 + 0.012) : /** It stood under the trees with nobody to wash it. */ it.kind === 'ambulance' ? [paint[0] * 0.6, paint[1] * 0.6, paint[2] * 0.5] : paint, pose = parkedPose(it, groundAt), c = Math.cos(it.yaw), s = Math.sin(it.yaw), luck = (it.seed % 977) * 0.0137, /** Some stood drier than others. */ age = 0.7 + ((it.seed % 101) / 101) * 0.4, first = h.n, runs = { body: [], wheels: [], engine: [], doors: [] } as Record<Piece, [number, number][]>;
      const hole = what === 'glass' ? smashed(it, carNamed(looks.get(it)!.model).glass.sides) : 0;
      for (const [p, from] of shapes[i]) {
        const base = h.n, n = from.pos.length / 3, start = h.m;
        for (let k = 0; k < n; k++) {
          const x = from.pos[k * 3], y = from.pos[k * 3 + 1], z = from.pos[k * 3 + 2], nx = from.nor[k * 3], ny = from.nor[k * 3 + 1], nz = from.nor[k * 3 + 2], a = h.n++;
          h.pos[a * 3] = it.x + x * c + z * s; h.pos[a * 3 + 1] = pose.y + y + x * pose.pitch + z * pose.roll; h.pos[a * 3 + 2] = it.z - x * s + z * c; h.at[a * 2] = it.x; h.at[a * 2 + 1] = it.z;
          const mx = nx - ny * pose.pitch, mz = nz - ny * pose.roll, l = Math.hypot(mx, ny, mz) || 1; h.nor[a * 4] = Math.round(((mx * c + mz * s) / l) * 127); h.nor[a * 4 + 1] = Math.round((ny / l) * 127); h.nor[a * 4 + 2] = Math.round(((mz * c - mx * s) / l) * 127);
          if (what === 'glass') { h.uv[a * 2] = (from as Panes).uv[k * 2] + (hole && p === 'doors' && (from as Panes).side[k] === hole ? 4 : 0); h.uv[a * 2 + 1] = (from as Panes).uv[k * 2 + 1]; continue; }
          const made_ = (from as Shape).what[k], [r, g, b, rough, metal, eats] = STUFF[made_], own = made_ === 'paint' ? color : null;
          h.col[a * 4] = byte(own ? own[0] : r); h.col[a * 4 + 1] = byte(own ? own[1] : g); h.col[a * 4 + 2] = byte(own ? own[2] : b); h.col[a * 4 + 3] = byte(rough);
          h.car[a * 4] = byte(metal); h.car[a * 4 + 1] = byte(eats * (from as Shape).rust[k] * age); h.car[a * 4 + 2] = dry ? 128 : own ? 255 : made_ === 'cloth' || made_ === 'dash' ? 128 : 0; h.car[a * 4 + 3] = byte(y / 2.55);
          const over = Math.max(0, it.wide / 2 - Math.abs(z)), flat = ny > 0.6, end = Math.min(1, Math.max(0, (Math.abs(x) / (it.long / 2) - 0.6) / 0.3)); h.uv[a * 2] = x + (flat ? 0 : Math.sign(x) * over * end) + luck; h.uv[a * 2 + 1] = y + (flat ? over : 0) + ((from as Shape).twin[k] ? 5.3 : 0) + luck * 1.7; // round the corners in one go, so nothing smears over the nose
        }
        for (const k of from.idx) h.idx[h.m++] = base + k; if (h.m > start) runs[p].push([start, h.m]);
      }
      const corners: [number, number] = [first, h.n]; told.push((mesh) => (parts.get(it) ?? parts.set(it, []).get(it)!).push({ mesh, runs, corners }));
      if (what !== 'low') return; // once for each car
      const l = Math.hypot(pose.pitch, 1, pose.roll); ups.set(it, [-(pose.pitch * c + pose.roll * s) / l, 1 / l, (pose.pitch * s - pose.roll * c) / l]);
      const o = hulls.pos.length / 3, t = hulls.idx.length, { pos, idx } = carNamed(looks.get(it)!.model, true).hull; for (let k = 0; k < pos.length; k += 3) { const [x, y, z] = [pos[k], pos[k + 1], pos[k + 2]]; hulls.pos.push(it.x + x * c + z * s, pose.y + y + x * pose.pitch + z * pose.roll, it.z - x * s + z * c); } for (const k of idx) hulls.idx.push(o + k); shadow.set(it, { corners: [o, hulls.pos.length / 3], thirds: [t, hulls.idx.length] });
    });
    const m = new Mesh(h.geometry(), what === 'glass' ? window : what === 'low' ? plain : whole); m.name = `cars ${what}`; m.receiveShadow = what !== 'glass'; if (what === 'glass') m.renderOrder = 1; object.add(m); for (const f of told) f(m); return m;
  };
  for (const items of by(TILE)) heap(items, 'low');
  for (const items of by(SQUARE)) near.push({ items, meshes: (['far', 'near', 'glass'] as const).map((w) => heap(items, w)) });
  // all of them throw one shadow together
  const dark = new BufferGeometry(); dark.setAttribute('position', new BufferAttribute(new Float32Array(hulls.pos), 3)); dark.setIndex(hulls.idx); dark.computeBoundingSphere(); if (hulls.idx.length) object.add(shade(dark, 'cars shade'));
  return {
    object, lies: parts,
    update({ position: p }) { eye.value.set(p.x, p.z); for (const { meshes, items } of near) { const on = items.some((it) => Math.hypot(it.x - p.x, it.z - p.z) < NEAR); for (const m of meshes) m.visible = on; } },
    gone(it, part) {
      const l = parts.get(it), own = shadow.get(it); if (!l || !own) return;
      const blank = (g: BufferGeometry, from: number, to: number) => { const i = g.index!; (i.array as Uint16Array).fill(0, from, to); i.needsUpdate = true; }, up = ups.get(it)!, sink = (g: BufferGeometry, from: number, to: number) => { const a = g.getAttribute('position') as BufferAttribute, q = a.array as Float32Array; for (let i = from; i < to; i++) for (let j = 0; j < 3; j++) q[i * 3 + j] -= up[j] * DOWN; a.needsUpdate = true; };
      for (const { mesh, runs } of l) for (const p of part ? [part] : PIECES) for (const [from, to] of runs[p]) blank(mesh.geometry, from, to); if (!part) blank(dark, ...own.thirds);
      if (part === 'wheels' && !down.has(it)) { down.add(it); for (const { mesh, corners } of l) sink(mesh.geometry, ...corners); sink(dark, ...own.corners); }
    },
  };
}

/** One that drives: its wheels turn. Put it where it is with `place`: its middle between the wheels, `rolled` how far they have turned (radians). */
export function createMovingCar(look: Look, weather: Texture): { object: Group; place(p: { x: number; z: number; yaw: number }, rolled: number, groundAt: (x: number, z: number) => number, far: number): void } {
  const { long, wide, high, axles } = MODELS[look.model as keyof typeof MODELS], it: Item = { kind: 'wagon', x: 0, z: 0, yaw: 0, long, wide, high, seed: 4, points: [], look }, all = createCars(new Map([[it, look]]), () => 0, weather, true), object = new Group(), wheels: Group[] = [], fine: Mesh[] = [], rough: Mesh[] = []; object.name = 'moving car'; object.rotation.order = 'YZX'; object.add(all.object);
  for (const { mesh, runs } of all.lies.get(it)!) {
    const g = mesh.geometry, p = g.getAttribute('position'), idx = g.index!, four: number[][] = [[], [], [], []]; (mesh.name === 'cars low' ? rough : fine).push(mesh); if (mesh.name === 'cars low') continue;
    for (const [from, to] of runs.wheels) for (let i = from; i < to; i += 3) { const a = idx.getX(i); four[(p.getX(a) > (axles[0] + axles[1]) / 2 ? 1 : 0) + (p.getZ(a) > 0 ? 2 : 0)].push(a, idx.getX(i + 1), idx.getX(i + 2)); }
    for (const [from, to] of runs.wheels) (idx.array as Uint16Array).fill(0, from, to);
    for (const [k, tris] of four.entries()) { if (!tris.length) continue; const own = new BufferGeometry(), hub = new Group(), y = MODELS[look.model as keyof typeof MODELS].wheel, x = axles[k & 1]; for (const n of Object.keys(g.attributes)) own.setAttribute(n, g.getAttribute(n)); own.setIndex(tris); own.boundingSphere = g.boundingSphere!.clone(); const m = new Mesh(own, mesh.material); m.receiveShadow = mesh.receiveShadow; m.position.set(-x, -y, 0); hub.position.set(x, y, 0); hub.add(m); object.add(hub); wheels.push(hub); fine.push(m); }
  }
  const a = (axles[1] - axles[0]) / 2, mid = (axles[0] + axles[1]) / 2; return { object, place(p, rolled, groundAt, far) {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), at = (u: number, v: number) => groundAt(p.x + u * c + v * s, p.z - u * s + v * c), f = (at(a, -0.75) + at(a, 0.75)) / 2, b = (at(-a, -0.75) + at(-a, 0.75)) / 2, side = (at(a, 0.75) + at(-a, 0.75) - at(a, -0.75) - at(-a, -0.75)) / 2;
    object.position.set(p.x - mid * c, (f + b) / 2, p.z + mid * s); object.rotation.set(-Math.atan2(side, 1.5), p.yaw, Math.atan2(f - b, 2 * a)); for (const w of wheels) w.rotation.z = -rolled; for (const m of fine) m.visible = far < 90; for (const m of rough) m.visible = far >= 90;
  } };
}
