/**
 * The plants, drawn. Every model of every kind, near and mid, lies in one set of corners, and three meshes (bark, leaves, rock) draw them all: each is one thing to the
 * renderer, however many kinds of tree stand in view, with a list of which models to draw where on the chip itself. The main processor used to spend more on the woods than
 * the chip did. Each shadow map has three meshes of its own, on a layer of its own, with the plants whose shadows it needs. Which plants those are: `stand.ts`. Far trees
 * are pictures: `impostor.ts`.
 */
import { BufferAttribute, Group, IndirectStorageBufferAttribute, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Mesh, Quaternion, Vector3, type PerspectiveCamera } from 'three/webgpu';
import type { ValleyData } from '../valley/types';
import type { WorldQuality } from '../world/quality';
import type { PlantMesh, PlantModelSet } from './generator';
import type { PlantMaterials } from './material';
import { GPU_STRIDE, Stands, type Look } from './stand';

/** The layer the camera sees the plants on, and the first of those the shadow maps do, one each. */
export const PLANT_LAYER = 1, CAST_LAYER = 10;
/** The list is made again when the camera has moved (m), turned (degrees) or the sun has (degrees); the view it is made for is this much wider on every side (degrees). */
const MOVE = 3, TURN = 9, SUN = 2, WIDER = 12;
/** How much further than `MOVE` a plant may be from a change of model and still be in both lists (m): a car goes on moving. */
const SLACK = MOVE + 1.5;
const STUFF = ['bark', 'leaf', 'rock'] as const;
const RAD = Math.PI / 180;

/** Every model in one set of corners. `spans[lod][model][stuff]`: where it starts in the index, and how long it is. */
export type Herd = { attributes: Record<'position' | 'normal' | 'uv' | 'info', BufferAttribute>; index: BufferAttribute; spans: (readonly [number, number] | undefined)[][][] };
export function herdOf(models: PlantModelSet): Herd {
  const all = models.flatMap((m) => m.lods), sum = (f: (m: PlantMesh) => number) => all.reduce((n, m) => n + f(m), 0), corners = sum((m) => m.positions.length / 3), index = new Uint32Array(sum((m) => m.indices.length));
  const p = new Float32Array(corners * 3), n = new Float32Array(corners * 3), t = new Float32Array(corners * 2), f = new Float32Array(corners * 4), spans: Herd['spans'] = [[], []]; let at = 0, i = 0;
  for (const m of models) m.lods.forEach((l, lod) => {
    p.set(l.positions, at * 3); n.set(l.normals, at * 3); t.set(l.uvs, at * 2); f.set(l.info, at * 4); for (let k = 0; k < l.indices.length; k++) index[i + k] = l.indices[k] + at;
    spans[lod].push(STUFF.map((s) => { const g = l.groups.find((q) => q.material === s); return g && ([i + g.start, g.count] as const); })); at += l.positions.length / 3; i += l.indices.length;
  });
  return { attributes: { position: new BufferAttribute(p, 3), normal: new BufferAttribute(n, 3), uv: new BufferAttribute(t, 2), info: new BufferAttribute(f, 4) }, index: new BufferAttribute(index, 1), spans };
}

/** Where each shadow map's share of the view starts and ends (m), as `CSMShadowNode` splits it (`practical`). */
export function slabsOf(cascades: number, far: number, near = 0.1): [number, number][] {
  const edge = Array.from({ length: cascades + 1 }, (_, i) => (i === 0 ? 0 : i === cascades ? far : ((near + ((far - near) * i) / cascades) + near * (far / near) ** (i / cascades)) / 2));
  return edge.slice(1).map((e, i) => [edge[i], e]);
}

/** A geometry over the herd's corners, whose plants come from `buf`. */
function over(herd: Herd, buf: InstancedInterleavedBuffer): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry(); for (const [name, a] of Object.entries(herd.attributes)) g.setAttribute(name, a);
  g.setIndex(herd.index); stock(g, buf); return g;
}
const stock = (g: InstancedBufferGeometry, buf: InstancedInterleavedBuffer) => [0, 1, 2].forEach((k) => g.setAttribute(`i${k}`, new InterleavedBufferAttribute(buf, 4, k * 4)));
/** One model by itself: `n` plants of it. */
function alone(herd: Herd, span: readonly [number, number], material: Mesh['material'], buf: InstancedInterleavedBuffer, n: number): Mesh<InstancedBufferGeometry> {
  const g = over(herd, buf); g.setDrawRange(...span); g.instanceCount = n; const m = new Mesh(g, material); m.receiveShadow = true; m.frustumCulled = false; return m;
}

export class Woods {
  readonly object = new Group();
  private readonly herd: Herd; private readonly stands: Stands; private readonly slabs: [number, number][];
  private buf: InstancedInterleavedBuffer;
  /** What to draw, on the chip: per lot and stuff how many corners, how many plants, where they start, 0, and the first plant. */
  private readonly args: IndirectStorageBufferAttribute | null;
  /** With `args`: per view, a mesh for each stuff. Without (WebGL 2 cannot take such a list): a mesh for each model of each view, by number. */
  private readonly all: (Mesh<InstancedBufferGeometry> | null)[] = [];
  private readonly pos = new Vector3(Infinity, 0, 0); private readonly turn = new Quaternion(); private readonly q = new Quaternion(); private readonly v = new Vector3(); private readonly sun = new Vector3(0, 1, 0); private lens = 0; private stale = true;
  private readonly look: Look & { sides: Float64Array };

  /** `lists`: the chip can be told what to draw by a list that lies on it. */
  constructor(data: ValleyData, private readonly models: PlantModelSet, private readonly materials: PlantMaterials, q: WorldQuality, lists: boolean) {
    this.object.name = 'plants'; this.herd = herdOf(models); this.slabs = slabsOf(q.cascades, q.shadowFar).filter(([from]) => from < q.midTree); const views = this.slabs.length;
    this.stands = new Stands(data.tiles, models, { near: [q.nearTree, q.nearShrub, q.nearProp], far: [q.midTree, q.shrubCull, q.propCull], cast: q.midTree, slack: SLACK }, { tree: q.treeDensity, shrub: q.shrubDensity, prop: 1 }, views, lists);
    this.look = { x: 0, y: 0, z: 0, sides: new Float64Array(16), dir: { x: 0, y: 0, z: -1 }, sun: this.sun, slabs: this.slabs };
    this.buf = new InstancedInterleavedBuffer(this.stands.data, GPU_STRIDE, 1); this.args = lists ? new IndirectStorageBufferAttribute(new Uint32Array(4096 * 5), 5) : null;
    const add = (m: Mesh<InstancedBufferGeometry>, view: number, name: string) => {
      m.name = name; m.castShadow = view > 0; m.receiveShadow = !view; m.frustumCulled = false; m.renderOrder = -2; m.layers.set(view ? CAST_LAYER + view - 1 : PLANT_LAYER); // drawn first: what is behind a tree is never worked out
      this.object.add(m); this.all.push(m);
    };
    for (let view = 0; view <= views; view++) for (const [k, stuff] of STUFF.entries()) {
      const what = `plants-${view ? `shadow${view}-` : ''}${stuff}`;
      if (this.args) { const g = over(this.herd, this.buf); g.instanceCount = 1; g.setIndirect(this.args, []); add(new Mesh(g, materials[stuff]), view, what); } else for (const lod of [0, 1]) for (let m = 0; m < models.length; m++) {
        const span = this.herd.spans[lod][m][k]; if (!span || (view && !lod)) { this.all.push(null); continue; }
        const one = alone(this.herd, span, materials[stuff], new InstancedInterleavedBuffer(new Float32Array(4 * GPU_STRIDE), GPU_STRIDE, 1), 0); one.visible = false; add(one, view, `${what}-${models[m].kind}${models[m].variant}-${lod}`);
      }
    }
  }

  /** Bring the list up to date with where the camera is and where the light comes from. True when it was made again. */
  update(camera: PerspectiveCamera, sun: { x: number; y: number; z: number }): boolean {
    const p = camera.position, lens = camera.fov * 1000 + camera.aspect, q = camera.getWorldQuaternion(this.q), s = this.sun;
    if (!this.stale && lens === this.lens && p.distanceToSquared(this.pos) < MOVE * MOVE && q.angleTo(this.turn) < TURN * RAD && s.x * sun.x + s.y * sun.y + s.z * sun.z > Math.cos(SUN * RAD)) return false;
    this.stale = false; this.lens = lens; this.pos.copy(p); this.turn.copy(q); s.set(sun.x, sun.y, sun.z);
    const o = this.look, v = Math.min(89 * RAD, (camera.fov / 2 + WIDER) * RAD), h = Math.min(89 * RAD, Math.atan(Math.tan((camera.fov * RAD) / 2) * camera.aspect) + WIDER * RAD);
    o.x = p.x; o.y = p.y; o.z = p.z; this.v.set(0, 0, -1).applyQuaternion(q); o.dir.x = this.v.x; o.dir.y = this.v.y; o.dir.z = this.v.z;
    [[Math.cos(h), 0, Math.sin(h)], [-Math.cos(h), 0, Math.sin(h)], [0, Math.cos(v), Math.sin(v)], [0, -Math.cos(v), Math.sin(v)]].forEach(([x, y, z], i) => { this.v.set(x, y, -z).applyQuaternion(q); o.sides.set([this.v.x, this.v.y, this.v.z, -this.v.dot(p)], i * 4); });
    this.stands.gather(o); this.show(); return true;
  }

  /** Hand the list to the chip. */
  private show() {
    const { data, lots, count } = this.stands, { spans } = this.herd, M = this.models.length;
    if (!this.args) {
      for (const m of this.all) if (m) m.visible = false;
      for (const l of lots) STUFF.forEach((_, k) => {
        const m = this.all[(l.view * STUFF.length + k) * 2 * M + l.lod * M + l.model]; if (!m) return;
        const part = data.subarray(l.first * GPU_STRIDE, (l.first + l.count) * GPU_STRIDE); let b = (m.geometry.getAttribute('i0') as InterleavedBufferAttribute).data as InstancedInterleavedBuffer;
        if (b.array.length < part.length) stock(m.geometry, (b = new InstancedInterleavedBuffer(new Float32Array(part.length * 2), GPU_STRIDE, 1)));
        (b.array as Float32Array).set(part); b.needsUpdate = true; m.geometry.instanceCount = l.count; m.visible = true;
      });
      return;
    }
    if (this.buf.array !== data) { this.buf = new InstancedInterleavedBuffer(data, GPU_STRIDE, 1); for (const m of this.all) stock(m!.geometry, this.buf); }
    this.buf.clearUpdateRanges(); if (count) this.buf.addUpdateRange(0, count * GPU_STRIDE); this.buf.needsUpdate = true;
    const a = this.args.array as Uint32Array, lists = this.all.map((m) => { const l = m!.geometry.indirectOffset as number[]; l.length = 0; return l; }); let n = 0;
    for (const l of lots) STUFF.forEach((_, k) => {
      const span = spans[l.lod][l.model][k]; if (!span || (n + 1) * 5 > a.length) return;
      a[n * 5] = span[1]; a[n * 5 + 1] = l.count; a[n * 5 + 2] = span[0]; a[n * 5 + 3] = 0; a[n * 5 + 4] = l.first; lists[l.view * STUFF.length + k].push(n++ * 20);
    });
    this.args.clearUpdateRanges(); if (n) this.args.addUpdateRange(0, n * 5); this.args.needsUpdate = true;
  }

  /**
   * The tree standing at (x, z) is no longer drawn here. `keep`: hand back that one tree on its own, just as it stood, to be moved by whoever has it. It shares
   * the model and the materials, so nothing new has to be compiled.
   */
  fell(x: number, z: number, keep: boolean): { object: Group | null; height: number } | null {
    const it = this.stands.find(x, z); if (!it) return null;
    const height = this.stands.tall(it.tile, it.at, it.model); let object: Group | null = null;
    if (keep) {
      object = new Group(); const buf = new InstancedInterleavedBuffer(this.stands.one(it.tile, it.at, it.model), GPU_STRIDE, 1);
      STUFF.forEach((stuff, k) => { const span = this.herd.spans[0][it.model][k]; if (span) { const m = alone(this.herd, span, this.materials[stuff], buf, 1); m.castShadow = true; object!.add(m); } });
    }
    it.tile.plants.data[it.at + 1] -= 300; this.stale = true; return { object, height };
  }
  /** Something was put under the ground or brought back up. */
  changed() { this.stale = true; }

  /** Run `fn`, which starts a compile, with every mesh drawable: nothing is compiled the first time a kind of plant comes into view. */
  compile<T>(fn: () => T): T {
    if (this.args) return fn(); // they always are
    const some = this.all.flatMap((m) => (m ? [[m, m.visible] as const] : [])); for (const [m] of some) m.visible = true;
    try { return fn(); } finally { for (const [m, was] of some) m.visible = was; }
  }
  dispose() { for (const m of this.all) m?.geometry.dispose(); this.object.clear(); }
  /** For checking: how many plants are in the list, by view, and how many triangles they come to. */
  stats() {
    const out = Array.from({ length: this.slabs.length + 1 }, () => ({ plants: 0, lots: 0, tris: 0 }));
    for (const l of this.stands.lots) { const o = out[l.view]; o.plants += l.count; o.lots++; for (const s of this.herd.spans[l.lod][l.model]) if (s) o.tris += (s[1] / 3) * l.count; }
    return out;
  }
}
