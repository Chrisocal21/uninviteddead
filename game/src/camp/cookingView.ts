/** Draws what is over a fire: a pan on the grate or a pot under the tripod, the food in it as it goes from raw to burnt, and the steam. How it is coming along is worked out in `recipes.ts`. */
import { Color, CylinderGeometry, DataTexture, Group, LinearFilter, Mesh, MeshStandardNodeMaterial, RGBAFormat, Sprite, SpriteNodeMaterial, type Material, type MeshStandardMaterial, type Object3D } from 'three/webgpu';
import { diffuseColor, min, output, uniform, vec4 } from 'three/tsl';
import { BROTH, lumps } from '../hud/things';
import type { ItemId } from '../loot/loot';
import type { Prop } from '../world/camps';
import { lying } from '../world/campsite';
import { RECIPES, burnsAt, stageAt, type Dish, type RecipeId, type Where } from './recipes';

/** Where the fire under it is: a ring of stones on the ground, or a stove or a barrel with a top to stand on. `out`: from the middle of it, to its front. */
export type Hob = { top: number | null; grate: boolean; out: number; side?: number; yaw: number; /** A camp has its own pot or pan over the fire. */ has?: Where };
/** On a fire on the ground: how high the grate, the pan on it and the pot under the tripod stand (m). */
const GRATE = 0.2, PAN = 0.28, HANGS = 0.52;
/** The round of the pan is this far from the middle of its model, away from the handle (m). */
export const ROUND = -0.068;
/** The floor of the pan, and how full the pot is (m, from their own bottoms). */
const FLOOR = 0.02, FULL = 0.135, POT = 0.118;
const SEEN = 45, PUFFS = 5, BLACK = new Color('#0d0a08');

/** What lies in the pan, and how big (m). `then`: what it looks like when it has turned. */
const PANS: Partial<Record<RecipeId, { what: ItemId; then?: ItemId; long: number; each: number; most: number }>> = {
  steak: { what: 'raw', then: 'cooked', long: 0.13, each: 1, most: 3 }, venison: { what: 'raw', then: 'cooked', long: 0.13, each: 1, most: 3 }, plankFish: { what: 'fish', long: 0.23, each: 1, most: 2 }, trout: { what: 'fish', long: 0.24, each: 1, most: 2 }, potatoes: { what: 'potato', long: 0.07, each: 2, most: 6 }, corn: { what: 'corn', long: 0.17, each: 2, most: 4 },
};
/** From raw to done, and what a dish of lumps looks like either way. */
const MIXED: Partial<Record<RecipeId, { raw: Parameters<typeof lumps>[2]; done: string }>> = {
  skillet: { raw: [[8, '#d8ccb4', 0.022, 0.5], [6, '#c9bca4', 0.018, 0.5], [6, '#ece4cc', 0.01]], done: '#a8783e' }, cattailCakes: { raw: [[3, '#e2d6b4', 0.036, 0.42]], done: '#b98a48' },
  hash: { raw: [[9, '#d9c98f', 0.017, 0.8], [8, '#a4473c', 0.017, 0.8], [6, '#e6dfcc', 0.01]], done: '#b98448' }, fishCakes: { raw: [[3, '#d9c3a0', 0.036, 0.42]], done: '#b8763a' },
};

let puff: DataTexture | null = null;
/** One soft round cloud. */
function cloud(): DataTexture {
  if (puff) return puff; const n = 32, px = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), a = Math.max(0, 1 - d * d); px.set([255, 255, 255, Math.round(255 * a * a)], (y * n + x) * 4); }
  puff = new DataTexture(px, n, n, RGBAFormat); puff.magFilter = puff.minFilter = LinearFilter; puff.needsUpdate = true; return puff;
}

type Drawn = { g: Group; food: Group; raw: Object3D | null; turned: Object3D | null; skins: { m: MeshStandardMaterial; from: Color; to: Color }[]; steam: { s: Sprite; at: number; m: SpriteNodeMaterial }[]; high: number; hop: Object3D[] };
export function createCooking(o: { copy(what: Prop): Object3D; things: ReadonlyMap<ItemId, Object3D>; /** It hisses, by how near it is. */ sizzle(gain: number): void }) {
  const object = new Group(), drawn = new Map<Dish, Drawn>(); object.name = 'cooking'; let seen = 1, hiss = 0, t = 0, warmed: Drawn[] = [];
  /** A lamp a hand away makes anything glare. Food is never brighter than in good daylight. */
  const most = uniform(1.6), calm = <T extends Material>(m: T): T => Object.assign(m, { outputNode: vec4(min(output.rgb, diffuseColor.rgb.mul(most).add(most.mul(0.02))), output.a) });
  /** Its own colors, so this one can turn brown and the one in your pack does not. `to`: what it becomes; none: what it is. */
  const own = (of: Object3D, skins: Drawn['skins'], to?: string) => { const mine = new Map<Material, MeshStandardMaterial>(); of.traverse((m) => { if (!(m instanceof Mesh)) return; m.castShadow = false; m.receiveShadow = true; const was = m.material as MeshStandardMaterial; let is = mine.get(was); if (!is) { mine.set(was, (is = calm(was.clone()))); skins.push({ m: is, from: is.color.clone(), to: to ? new Color(to).multiplyScalar(is.map ? 1 : 0.42) : is.color.clone() }); } m.material = is; }); return of; };
  const make = (d: Dish, hob: Hob): Drawn => {
    const g = new Group(), food = new Group(), skins: Drawn['skins'] = [], hop: Object3D[] = [], { where } = RECIPES[d.id], pot = where === 'pot', high = hob.top !== null ? hob.top + (hob.grate ? 0.08 : 0) : pot ? HANGS : PAN; let raw: Object3D | null = null, turned: Object3D | null = null;
    const put = (what: Prop, y: number, turn = 0, size = 1, back = 0) => { const m = o.copy(what); m.position.set(-back * Math.cos(turn), y, back * Math.sin(turn)); m.rotation.y = turn; m.scale.setScalar(size); g.add(m); };
    if (hob.has === where) { /* it is there already */ } else if (hob.top === null) put(pot ? 'cooking_tripod' : 'campfire_grate', pot ? 0 : GRATE, 0.7); else if (hob.grate) put('campfire_grate', hob.top, 0, 0.85);
    if (hob.has !== where) put(pot ? 'cooking_pot' : 'frying_pan', high, 0.4, 1, pot ? 0 : ROUND); food.position.y = high; g.add(food);
    const bits = PANS[d.id], mixed = MIXED[d.id];
    if (pot) {
      const { wet, bits: swim } = BROTH[RECIPES[d.id].makes as keyof typeof BROTH], top = new Mesh(new CylinderGeometry(POT, POT * 0.96, 0.012, 24), calm(new MeshStandardNodeMaterial({ color: new Color(wet).multiplyScalar(0.42), roughness: 0.35 }))); top.position.y = FULL;
      skins.push({ m: top.material as unknown as MeshStandardMaterial, from: new Color(wet).lerp(new Color('#8a8468'), 0.45).multiplyScalar(0.42), to: new Color(wet).multiplyScalar(0.42) }); top.receiveShadow = true; food.add(top);
      for (const m of lumps(POT * 0.8, FULL + 0.004, swim.map(([n, c, s, f]) => [n, c, s * 0.2, f] as [number, string, number, number?]), d.id.length)) { own(m, skins); hop.push(m); food.add(m); }
    } else if (bits) {
      const n = Math.min(bits.most, bits.each * d.n), all = (id: ItemId) => { const it = new Group(); for (let i = 0; i < n; i++) { const { object: one, size } = lying(o.things.get(id)!, id), a = (i / n) * Math.PI * 2 + 0.5, r = n < 2 ? 0 : bits.long > 0.12 ? 0.045 : 0.062; one.scale.setScalar(bits.long / Math.max(size.x, size.y, size.z)); one.position.set(r * Math.cos(a), FLOOR + (bits.long > 0.12 && i ? 0.006 * i : 0), r * Math.sin(a) * 0.9); one.rotation.y = bits.long > 0.12 ? 0.35 * i : a; it.add(one); } food.add(it); return it; };
      raw = own(all(bits.what), skins, bits.then ? undefined : '#8a5a2c'); if (bits.then) { turned = own(all(bits.then), skins); turned.visible = false; }
    } else if (mixed) for (const m of lumps(0.08, FLOOR + 0.008, mixed.raw.map(([n, c, s, f]) => [n * (d.id === 'fishCakes' || d.id === 'cattailCakes' ? Math.min(2, d.n) : 1), c, s, f] as [number, string, number, number?]), 5)) { own(m, skins, mixed.done); food.add(m); }
    const steam = Array.from({ length: PUFFS }, (_, i) => { const m = new SpriteNodeMaterial({ map: cloud(), transparent: true, depthWrite: false, opacity: 0 }), s = new Sprite(m); g.add(s); return { s, m, at: i / PUFFS }; });
    const { side = 0 } = hob, s = Math.sin(hob.yaw), c = Math.cos(hob.yaw); g.position.set(d.x + s * hob.out + c * side, d.y, d.z + c * hob.out - s * side); g.rotation.y = hob.yaw; return { g, food, raw, turned, skins, steam, high: high + (pot ? 0.18 : 0.05), hop };
  };
  const away = (r: Drawn) => { object.remove(r.g); for (const s of r.skins) s.m.dispose(); for (const s of r.steam) s.m.dispose(); };
  const paint = (r: Drawn, d: Dish) => {
    const k = d.secs / RECIPES[d.id].secs, end = burnsAt(d.id), brown = Math.min(1, k), char = Math.min(1, Math.max(0, (2 * k - 1 - end) / (end - 1)));
    if (r.turned && r.raw) { r.raw.visible = k < 0.5; r.turned.visible = !r.raw.visible; }
    for (const s of r.skins) s.m.color.copy(s.from).lerp(s.to, brown).lerp(BLACK, char * 0.93);
  };
  return {
    object,
    /** Draws these, and takes away the rest. `hob`: what the fire under one is. */
    show(all: readonly Dish[], hob: (d: Dish) => Hob) { for (const [d, r] of drawn) if (!all.includes(d)) { away(r); drawn.delete(d); } for (const d of all) if (!drawn.has(d)) { const r = make(d, hob(d)); paint(r, d); object.add(r.g); drawn.set(d, r); } },
    /** `hot`: the fire under it burns. */
    update(dt: number, eye: { x: number; z: number }, hot: (d: Dish) => boolean) {
      t += dt; let near = 99;
      for (const [d, r] of drawn) {
        const far = Math.hypot(d.x - eye.x, d.z - eye.z), on = hot(d); r.g.visible = far < SEEN; if (!r.g.visible) continue; paint(r, d); if (on) near = Math.min(near, far);
        const black = stageAt(d.id, d.secs) === 'charred' || stageAt(d.id, d.secs) === 'burnt', warm = on ? Math.min(1, d.secs / 3) : 0;
        r.hop.forEach((m, i) => { m.position.y += ((on ? 0.004 * Math.sin(t * 5 + i * 1.9) : 0) - m.position.y) * Math.min(1, dt * 12); m.rotation.y += on ? dt * 0.12 * (i % 2 ? 1 : -0.6) : 0; });
        for (const s of r.steam) { s.at = (s.at + dt * (black ? 0.42 : 0.3)) % 1; const up = s.at; s.s.position.set(0.05 * Math.sin(t * 0.8 + s.at * 9) + up * 0.05, r.high + up * (black ? 0.75 : 0.5), 0.05 * Math.cos(t * 0.7 + s.at * 7)); s.s.scale.setScalar(0.09 + up * (black ? 0.42 : 0.28)); s.m.opacity = warm * (black ? 0.42 : 0.2) * Math.min(1, up * 6) * (1 - up); s.m.color.setScalar((black ? 0.05 : 0.5) / seen); }
      }
      if (near < 14 && (hiss -= dt) <= 0) { hiss = 0.07 + Math.random() * 0.16; o.sizzle(Math.max(0, 1 - near / 14) ** 1.5); }
    },
    /** It is not lit by the flames, so it says how far your eyes have opened for the dark. */
    see(exposure: number) { seen = Math.max(0.4, exposure); most.value = 1.5 / seen; },
    /** One of each kind here while the shaders are made; null puts them away. */
    warm(at: { x: number; y: number; z: number } | null) { for (const r of warmed) away(r); warmed = []; if (at) for (const id of ['steak', 'stew', 'hash'] as const) { const r = make({ ...at, id, n: 1, secs: 1, used: [] }, { top: null, grate: false, out: 0, yaw: 0 }); if (r.turned) r.turned.visible = true; for (const s of r.steam) s.m.opacity = 0.1; warmed.push(r); object.add(r.g); } },
  };
}
