/** Puts parts on a weapon: they hang on its `mount` places, and a finish goes over its steel, its frame and its wood. The rules are in `parts.ts`, the models in `partsModels.ts`. */
import * as THREE from 'three/webgpu';
import { gunWith, type ModId, type On } from './parts';
import { DOT_BACK, HIGHER, LONG, MODELS, WINDOW, done, loosePart, type On_ } from './partsModels';
import { bladePaint } from './partsBlades';
import { coat, even, plain, type CoatId } from './partsPaint';
import { HELD_IDS, isGun, type HeldId, type MeleeId } from './rules';
export { loosePart };

// ---- Only until the weapons bring their own places for parts (`mount` in `weaponGeometry.ts`): the same ones, made here. A weapon that has them is left as it is. ----
type V3 = [number, number, number];
const GROUPS: Record<string, [V3, number]> = { 'Pistol slide': [[0, 0, 0], 0], 'Pistol grip': [[0, 0, 0.05], -0.22], 'Pistol magazine': [[0, 0, 0.05], -0.22], 'Shotgun break action': [[0, 0.012, -0.026], 0] };
const PLACES: Record<HeldId, [string, string, V3][]> = {
  pistol: [['sight', 'Pistol slide', [0, 0.067, 0.033]], ['muzzle', '', [0, 0.0475, -0.138]], ['barrel', '', [0, 0.0475, -0.02]], ['under', '', [0, 0.006, -0.094]], ['grip', 'Pistol grip', [0, -0.036, 0]], ['magazine', 'Pistol magazine', [0, -0.0815, -0.002]]],
  shotgun: [['sight', '', [0, 0.064, 0.006]], ['stock', '', [0, 0.034, 0.078]], ['barrel', 'Shotgun break action', [0, 0.034, 0.026]], ['muzzle', 'Shotgun break action', [0, 0.034, -0.245]], ['under', 'Shotgun break action', [0, -0.021, -0.15]]],
  hunting: [['handle', 'lean', [0, 0, 0]], ['edge', 'lean', [0, 0.125, -0.02]]], stone: [['handle', 'lean', [0, 0, 0]], ['edge', 'lean', [0, 0.13, -0.053]]], hatchet: [['handle', 'lean', [0, 0, 0]], ['edge', 'lean', [0, 0.28, -0.073]]],
};
function places(o: THREE.Object3D, id: HeldId) {
  if (o.getObjectByName(`mount ${PLACES[id][0][0]}`)) return;
  for (const [what, on, at] of PLACES[id]) {
    const m = new THREE.Object3D(), group = on === 'lean' ? modelOf(o, id as MeleeId)?.parent : on ? o.getObjectByName(on) : o; m.name = `mount ${what}`; m.position.set(...at);
    if (group) group.add(m); else if (on !== 'lean') { const [p, turn] = GROUPS[on]; m.rotation.x = turn; m.position.applyEuler(m.rotation).add(new THREE.Vector3(...p)); o.add(m); } // joined into one piece: all of it hangs from the gun itself
  }
}
// ---- so far ----

/** Where a blade's own model hangs: the palm on it (as in `blades.ts`). */
const PALM: Record<MeleeId, [number, number]> = { hunting: [0.055, 0.025], stone: [0.06, 0.053], hatchet: [0.13, 0.073] };
function modelOf(o: THREE.Object3D, id: MeleeId): THREE.Object3D | undefined { let found: THREE.Object3D | undefined; o.traverse((m) => { if (!found && Math.abs(m.position.z + PALM[id][1]) < 1e-5 && m.position.y >= PALM[id][0] - 1e-5) found = m; }); return found; }

/** Which finish is which coat, and what it goes over. */
const COAT: Partial<Record<ModId, [CoatId, Role[]]>> = { gunBlue: ['blue', ['steel']], steelWool: ['steel', ['steel']], rustWater: ['rust', ['steel']], greenPaint: ['green', ['steel', 'frame', 'wood']], whitePaint: ['white', ['steel', 'frame', 'wood']] };
type Role = 'steel' | 'frame' | 'wood';
/** What a piece of a gun is, from its material. Small bright pins, sights, rubber and writing stay as they are. */
function role(m: THREE.Material): Role | null {
  if (!(m instanceof THREE.MeshStandardMaterial) || m.transparent || m.name.startsWith('part ')) return null; const { r, g, b } = m.color, grey = Math.max(r, g, b) - Math.min(r, g, b) < 0.03;
  return m.map ? (m.metalness > 0.25 ? 'steel' : 'wood') : !m.bumpMap && grey && m.metalness < 0.15 && m.roughness > 0.55 && m.roughness < 0.7 && m.emissive.getHex() === 0 ? 'frame' : null;
}
const laid = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const coated = (g: THREE.BufferGeometry, m: THREE.Material) => { let e = laid.get(g); if (!e) laid.set(g, (e = even(g, m.userData.lay))); return e; };

const short_ = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** The hatchet without the end of its handle: the new wood is there. */
function shorter(g: THREE.BufferGeometry): THREE.BufferGeometry {
  let s = short_.get(g); if (s) return s; const p = g.getAttribute('position'), index = g.index!, keep: number[] = []; for (let i = 0; i < index.count; i += 3) { const t = [0, 1, 2].map((k) => index.getX(i + k)); if (Math.min(...t.map((k) => p.getX(k))) < 0.128) keep.push(...t); }
  s = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) s.setAttribute(k, a); s.setIndex(keep); short_.set(g, s); return s;
}
type Taken = { parts: THREE.Object3D[]; hidden: THREE.Object3D[]; coats: [THREE.Mesh, THREE.Material, THREE.BufferGeometry][]; moved: [THREE.Object3D, number][] };
const models = new Map<string, Map<string, THREE.Group>>();
/** One part for one weapon, built once: a piece for each place it hangs on. Some look different with others beside them. */
function model(part: ModId, id: HeldId, on: On, from: THREE.Object3D): Map<string, THREE.Group> {
  const beside = part === 'whiteSight' ? !!on.barrels : part === 'longBarrels' || part === 'slottedBarrels' ? on.sight === 'whiteSight' : part === 'burlap' ? !!(on.forend || on.handle) : false, cuff = on.shells === 'shellLoops' && ['clothWrap', 'rubberSleeve', 'burlap'].includes(part), key = `${id} ${part} ${beside} ${cuff}`; let m = models.get(key); if (m) return m;
  const to = new Map<string, THREE.Group>(), w: On_ = { id, on, weapon: from, place: (n) => from.getObjectByName(`mount ${n}`)!, lens: plain('lens') };
  MODELS[part]((n) => { let g = to.get(n); if (!g) to.set(n, (g = new THREE.Group())); return g; }, w);
  models.set(key, (m = new Map([...to].map(([n, g]) => { const d = done(g); d.name = `part ${part}`; for (const o of d.children) { o.receiveShadow = true; o.frustumCulled = false; } return [n, d]; })))); return m;
}
/** Takes off what was on it, and puts these on. `from`: the same weapon as it was made, to measure on. */
function dress(o: THREE.Object3D, id: HeldId, on: On, from: THREE.Object3D) {
  const was = o.userData.taken as Taken | undefined; if (was) { for (const p of was.parts) p.removeFromParent(); for (const h of was.hidden) h.visible = true; for (const [m, material, g] of was.coats) { m.material = material; m.geometry = g; } for (const [m, y] of was.moved) m.position.y = y; }
  const now: Taken = { parts: [], hidden: [], coats: [], moved: [] }; o.userData.taken = now;
  for (const part of Object.values(on) as ModId[]) for (const [n, g] of model(part, id, on, from)) { const at = o.getObjectByName(`mount ${n}`); if (at) { const p = g.clone(); at.add(p); now.parts.push(p); } }
  if (on.barrels) { const old = o.getObjectByName('Shotgun front bead'); if (old) { const all = old.parent!.children, post = all[all.indexOf(old) + 1]; for (const h of [old, post]) { h.visible = false; now.hidden.push(h); } } }
  if (on.handle === 'longHandle') for (const m of [modelOf(o, id as MeleeId), o.getObjectByName('mount edge')]) if (m) { now.moved.push([m, m.position.y]); m.position.y += HIGHER; }
  const mine = (m: THREE.Object3D) => { for (let p: THREE.Object3D | null = m; p && p !== o; p = p.parent) if (now.parts.includes(p)) return false; return true; };
  const paint = on.finish && COAT[on.finish];
  if (isGun(id) && paint) o.traverse((m) => { if (!(m instanceof THREE.Mesh) || !mine(m)) return; const r = role(m.material as THREE.Material); if (!r || !paint[1].includes(r)) return; const c = coat(paint[0]); now.coats.push([m, m.material as THREE.Material, m.geometry]); m.geometry = coated(m.geometry, c); m.material = c; });
  const longer = on.handle === 'longHandle'; if (!isGun(id) && (paint || on.edge === 'whetstone' || longer)) o.traverse((m) => { if (!(m instanceof THREE.Mesh) || !mine(m)) return; now.coats.push([m, m.material as THREE.Material, m.geometry]); if (paint || on.edge === 'whetstone') m.material = bladePaint(id, m, on.finish, on.edge === 'whetstone'); if (longer) m.geometry = shorter(m.geometry); });
}

/** What the view of your own gun has to know. `out`: how much further out the muzzle is (m). `flash` and `slow`: its flash and the time it takes to your eye, as factors. `pair`: two magazines taped together, turned over and never dropped. `line`: how high its own sight line runs over the gun's origin (m), or null for the sights it was made with. */
export type Worn = { on: On; out: number; flash: number; slow: number; pair: boolean; line: number | null };
const OUT: Partial<Record<ModId, number>> = { muffler: 0.1035, brake: 0.0315, longBarrels: LONG.out, slottedBarrels: LONG.slotted };
const NONE: On = {}, SIGHT_TOP: Partial<Record<HeldId, number>> = { pistol: 0.067, shotgun: 0.064 };
function wornOf(id: HeldId, on: On): Worn {
  const g = isGun(id) ? gunWith(id, on) : null; return { on, out: (Object.values(on) as ModId[]).reduce((s, p) => s + (OUT[p] ?? 0), 0), flash: g?.flash ?? 1, slow: g?.aim ?? 1, pair: on.magazine === 'tapedMags', line: on.sight === 'dotSight' ? SIGHT_TOP[id]! + WINDOW.y : null };
}
/** `own`: the weapons in your hands, more than one object where a weapon has more. */
export function createDresser(own: Record<HeldId, THREE.Object3D[]>) {
  const made = {} as Record<HeldId, THREE.Object3D>, worn = {} as Record<HeldId, Worn>;
  for (const id of HELD_IDS) { for (const o of own[id]) places(o, id); made[id] = own[id][own[id].length - 1].clone(); made[id].visible = true; worn[id] = wornOf(id, NONE); }
  // the light under the pistol has a lens of its own, and the dot of the sight is drawn where shots go
  const lens = (plain('lens') as THREE.MeshStandardMaterial).clone(), dot = new THREE.Mesh(new THREE.CircleGeometry(0.00105, 20).toNonIndexed(), plain('dot')), inverse = new THREE.Matrix4(), eye = new THREE.Vector3(), way = new THREE.Vector3(); dot.name = 'dot'; dot.receiveShadow = true; dot.frustumCulled = false; let light: THREE.Object3D | undefined;
  /** One of each kind, for the loading screen to draw once. */
  const warm = new THREE.Group(); warm.name = 'weapon parts'; warm.visible = false;
  { const on: On = { sight: 'dotSight', under: 'gunLight' }; for (const part of Object.values(on) as ModId[]) for (const g of model(part, 'pistol', on, made.pistol).values()) warm.add(g.clone()); for (const g of model('shellCard', 'shotgun', { shells: 'shellCard' }, made.shotgun).values()) warm.add(g.clone()); warm.add(dot.clone()); }
  return {
    warm, /** More of the same weapon: the magazine that falls. */ also(id: HeldId, o: THREE.Object3D) { own[id].push(o); },
    /** Puts on what you have on this weapon now. Costs nothing while it stays the same. */
    wear(id: HeldId, on: On = NONE): Worn {
      if (worn[id].on === on) return worn[id];
      worn[id] = wornOf(id, on); for (const o of own[id]) dress(o, id, on, made[id]);
      if (id === 'pistol') { light = own.pistol[0].getObjectByName('part gunLight'); light?.traverse((m) => { if (m instanceof THREE.Mesh && m.material === plain('lens')) m.material = lens; }); }
      dot.removeFromParent(); return worn[id];
    },
    /** After everything has moved: the dot goes where the middle of your view crosses the window, and the lens glows while the light is on. */
    see(id: HeldId, camera: THREE.Camera, lit: boolean) {
      lens.emissiveIntensity = lit ? 6 : 0.02; if (worn[id].line === null) return;
      const at = own[id][0].getObjectByName('mount sight'); if (!at) return; if (dot.parent !== at) at.add(dot);
      inverse.copy(at.matrixWorld).invert(); eye.copy(camera.position).applyMatrix4(inverse); way.set(0, 0, -1).applyQuaternion(camera.quaternion).transformDirection(inverse); const z = DOT_BACK[id]! + WINDOW.z + 0.0022, t = (z - eye.z) / way.z, x = eye.x + way.x * t, y = eye.y + way.y * t;
      dot.visible = t > 0 && Math.abs(x) < WINDOW.wide && Math.abs(y - WINDOW.y) < WINDOW.high; dot.position.set(x, y, z); dot.updateMatrixWorld();
    },
  };
}
export type Dresser = ReturnType<typeof createDresser>;
