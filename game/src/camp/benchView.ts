/** What changes on a workbench: the tools on its board, each over the outline that is painted there for it, and the lumber beside the tool chest. The bench itself is furniture (`build/furnishView.ts`). */
import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, Quaternion, Vector3, type Object3D } from 'three/webgpu';
import { furn, type Placed } from '../build/furnish';
import type { ItemId } from '../loot/loot';
import { BOARD_AT, LONG, LUMBER, PEGS, hangAt, type Peg } from './bench';

/** From how far you see what hangs there (m). */
const FAR = 26, MANY = LUMBER.across * LUMBER.high;
type Tool = { object: Object3D; size: [number, number]; outline: number[] };
/** Stands it upright: its longest side up, its thinnest to the front, its wide end on top, as long as it really is. */
function upright(source: Object3D, long: number): { object: Group; points: Vector3[]; normals: Vector3[]; ix: number[] } {
  const inner = source.clone(true), points: Vector3[] = [], normals: Vector3[] = [], ix: number[] = []; inner.position.set(0, 0, 0); inner.rotation.set(0, 0, 0); inner.scale.copy(source.scale); inner.updateMatrixWorld(true);
  inner.traverse((o) => {
    if (!(o instanceof Mesh)) return; const g = o.geometry as BufferGeometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), at = points.length, q = new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(o.matrixWorld));
    for (let i = 0; i < p.count; i++) { points.push(new Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); normals.push(n ? new Vector3().fromBufferAttribute(n, i).applyQuaternion(q) : new Vector3()); }
    if (g.index) for (let i = 0; i < g.index.count; i++) ix.push(at + g.index.getX(i)); else for (let i = 0; i < p.count; i++) ix.push(at + i);
  });
  const lo = new Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate(); for (const p of points) { lo.min(p); hi.max(p); } const size = hi.clone().sub(lo), axes = [0, 1, 2].sort((a, b) => size.getComponent(b) - size.getComponent(a)), unit = (i: number) => new Vector3().setComponent(i, 1);
  const Y = unit(axes[0]), Z = unit(axes[2]), X = new Vector3().crossVectors(Y, Z), k = long / (size.getComponent(axes[0]) || 1), mid = lo.clone().add(hi).multiplyScalar(0.5), turn = new Matrix4().makeBasis(X, Y, Z).transpose(), m = new Matrix4().makeScale(k, k, k).multiply(turn).multiply(new Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z));
  for (const p of points) p.applyMatrix4(m); for (const n of normals) n.transformDirection(turn);
  const wide = (up: boolean) => { let a = Infinity, b = -Infinity; for (const p of points) if (up ? p.y > long * 0.2 : p.y < -long * 0.2) { a = Math.min(a, p.x); b = Math.max(b, p.x); } return b - a; };
  if (wide(false) > wide(true) * 1.05) { const over = new Matrix4().makeRotationZ(Math.PI); m.premultiply(over); for (const p of points) p.applyMatrix4(over); for (const n of normals) n.transformDirection(over); }
  const object = new Group(), held = new Group(); m.decompose(held.position, held.quaternion, held.scale); held.add(inner); object.add(held); return { object, points, normals, ix };
}

export function createBenchView(things: ReadonlyMap<ItemId, Object3D>) {
  const object = new Group(); object.name = 'workbenches';
  const tools = new Map<Peg, Tool>(), paint = new MeshBasicNodeMaterial({ color: new Color('#c9c2ac').multiplyScalar(0.34), side: 2 });
  for (const id of PEGS) {
    const from = things.get(id); if (!from) continue; const { object: o, points, normals, ix } = upright(from, LONG[id]), lies = id === 'fireaxe', x = points.map((p) => p.x), y = points.map((p) => p.y), w = Math.max(...x) - Math.min(...x), h = Math.max(...y) - Math.min(...y), z = Math.min(...points.map((p) => p.z));
    const c = new Vector3((Math.max(...x) + Math.min(...x)) / 2, (Math.max(...y) + Math.min(...y)) / 2, z), g = new Group(); o.position.copy(c).negate(); g.add(o); const t = new Group(); t.add(g); if (lies) g.rotation.z = Math.PI / 2;
    // its shadow on the board: the tool itself, pressed flat and a little fatter all round
    const flat = (i: number): [number, number] => { const p = points[i], n = normals[i], l = Math.hypot(n.x, n.y) || 1, a = p.x - c.x + (n.x / l) * 0.008, b = p.y - c.y + (n.y / l) * 0.008; return lies ? [-b, a] : [a, b]; }, outline: number[] = [];
    for (let i = 0; i < ix.length; i += 3) for (const v of [ix[i], ix[i + 1], ix[i + 2]]) outline.push(...flat(v), 0); tools.set(id, { object: t, size: lies ? [h, w] : [w, h], outline });
  }
  const spots = hangAt(Object.fromEntries([...tools].map(([id, t]) => [id, t.size]))), all: number[] = [];
  for (const [id, t] of tools) { const s = spots[id]; if (!s) continue; for (let i = 0; i < t.outline.length; i += 3) all.push(t.outline[i] + s.x, t.outline[i + 1] + s.y, 0); t.outline = []; }
  const outlines = new BufferGeometry(); outlines.setAttribute('position', new Float32BufferAttribute(all, 3));
  const board = new BoxGeometry(LUMBER.long, LUMBER.thick - 0.002, LUMBER.wide - 0.004), pine = new MeshStandardNodeMaterial({ color: new Color('#b98f5d').multiplyScalar(0.5), roughness: 0.9 });
  type Drawn = { g: Group; hung: Map<Peg, Object3D>; wood: InstancedMesh };
  const benches = new Map<Placed, Drawn>();
  const make = (p: Placed): Drawn => {
    const q = furn(p.id), g = new Group(), on = new Group(), wood = new InstancedMesh(board, pine, MANY), m = new Matrix4(); on.position.set(0, 0, q.z0 + (p.id === 'big_bench' ? 0.0315 : 0.0355)); on.position.x = q.x0; const o = new Mesh(outlines, paint); on.add(o); g.add(on);
    for (let i = 0; i < MANY; i++) { const a = i % LUMBER.across, b = Math.floor(i / LUMBER.across); m.makeTranslation(q.x0 + LUMBER.x + LUMBER.long / 2 + (((i * 7) % 5) - 2) * 0.006, LUMBER.y + (b + 0.5) * LUMBER.thick, q.z0 + LUMBER.z + (a + 0.5) * LUMBER.wide); wood.setMatrixAt(i, m); wood.setColorAt(i, new Color().setScalar([1, 0.86, 1.08, 0.94, 0.8][(i * 3) % 5])); }
    wood.castShadow = wood.receiveShadow = true; wood.frustumCulled = false; wood.count = 0; g.add(wood);
    const hung = new Map([...tools].flatMap(([id, t]) => { const s = spots[id]; if (!s) return []; const c = t.object.clone(true); c.position.set(s.x, s.y, 0.004); c.traverse((k) => { if (k instanceof Mesh) k.castShadow = true; }); c.visible = false; on.add(c); return [[id, c] as const]; }));
    g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; object.add(g); return { g, hung, wood };
  };
  return {
    object,
    /** The benches there are, and how many boards lie at each. */
    show(all: readonly Placed[], boards: (p: Placed) => number) {
      for (const [p, d] of benches) if (!all.includes(p)) { object.remove(d.g); d.wood.dispose(); benches.delete(p); }
      for (const p of all) { const d = benches.get(p) ?? make(p); benches.set(p, d); d.g.position.set(p.x, p.y, p.z); d.g.rotation.y = p.yaw; for (const [id, o] of d.hung) o.visible = (p.more?.tools.count(id) ?? 0) > 0; d.wood.count = Math.min(MANY, boards(p)); d.wood.visible = d.wood.count > 0; }
    },
    update(eye: { x: number; z: number }) { for (const [p, d] of benches) d.g.visible = Math.hypot(p.x - eye.x, p.z - eye.z) < FAR; },
    /** One in view with all that can hang there, while the shaders are made. */
    warm(at: { x: number; y: number; z: number } | null) {
      const was = [...benches.keys()].find((p) => p.name === 'warm'); if (was) { const d = benches.get(was)!; object.remove(d.g); d.wood.dispose(); benches.delete(was); }
      if (at) { const p: Placed = { id: 'big_bench', ...at, yaw: 0, name: 'warm' }, d = make(p); for (const o of d.hung.values()) o.visible = true; d.wood.count = MANY; benches.set(p, d); }
    },
    /** For a check: where each hangs, how big it is, and its corners. */ get tools() { return { spots, sizes: new Map([...tools].map(([id, t]) => [id, t.size])), corners: all.length / 3, top: BOARD_AT }; },
  };
}
