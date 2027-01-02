/** Draws what is over a fire: the grate, and on its places pans, pots and what lies straight on the iron, the food as it goes from raw to burnt, and the steam. How it is coming along is worked out in `recipes.ts`, and the places are in `hobs.ts`. */
import { BoxGeometry, Color, DataTexture, Group, InstancedMesh, LinearFilter, Matrix4, Mesh, MeshStandardNodeMaterial, RGBAFormat, SphereGeometry, Sprite, SpriteNodeMaterial, type Material, type MeshStandardMaterial, type Object3D } from 'three/webgpu';
import { diffuseColor, min, output, uniform, vec4 } from 'three/tsl';
import { BROTH, lumps } from '../hud/things';
import { LOOKS, insideOf } from './mix';
import type { ItemId } from '../loot/loot';
import { ROUND, type Prop } from '../world/camps';
import { lying } from '../world/campsite';
import { soup, swimming, type Bit } from './broth';
import { isJoint } from './joints';
import { laid } from './jointsView';
import { inPan, slotsOf, HOBS, HOOK, placeAt, type HobKind } from './hobs';
import { THICK, WIDE, flatbread, hardtack, onStick, patty, type Piece } from './patty';
import { POT, RECIPES, burnsAt, stageAt, type Dish, type RecipeId } from './recipes';

/** The fire under it: where its foot is, which way it looks, and what kind it is. */
export type Under = { kind: HobKind; x: number; y: number; z: number; yaw: number };
/** The floor of the pan (m, from its bottom). */
const FLOOR = 0.02;
const SEEN = 45, PUFFS = 5, BEADS = 11, BLACK = new Color('#0d0a08');

/** What lies in the pan, and how big (m). `then`: what it looks like when it has turned. */
const PANS: Partial<Record<RecipeId, { what: ItemId; then?: ItemId; long: number; each: number; most: number; /** The color it turns, if not plain brown. */ done?: string; /** What lies over it. */ over?: Parameters<typeof lumps>[2]; /** It lies on a board. */ board?: true }>> = {
  steak: { what: 'raw', then: 'cooked', long: 0.13, each: 1, most: 3 }, venison: { what: 'raw', then: 'cooked', long: 0.13, each: 1, most: 3, over: [[16, '#c43a24', 0.0062, 0.85]] }, plankFish: { what: 'fish', long: 0.23, each: 1, most: 2, board: true }, trout: { what: 'fish', long: 0.24, each: 1, most: 2 }, friedTrout: { what: 'fish', long: 0.24, each: 1, most: 2, done: '#c98a34' }, potatoes: { what: 'potato', long: 0.07, each: 2, most: 6 }, corn: { what: 'corn', long: 0.17, each: 2, most: 4 },
};
/** The big pieces that lie there whole, and how long one may be in a pan (m). */
const JOINT: Partial<Record<RecipeId, 'leg' | 'ribs' | 'rabbit'>> = { roastLeg: 'leg', ribs: 'ribs', rabbit: 'rabbit' }, IN_PAN = 0.34;
/** The middle between two places, and far enough out that two racks of ribs lie side by side. */
const between = (a: ReturnType<typeof placeAt>, b: ReturnType<typeof placeAt>): ReturnType<typeof placeAt> => { const u = (a.u + b.u) / 2, v = (a.v + b.v) / 2, k = Math.max(1, 0.16 / Math.hypot(u, v)); return { u: u * k, v: v * k, y: a.y, turn: -Math.atan2(v, u) }; };
/** From raw to done, and what a dish of lumps looks like either way. */
const MIXED: Partial<Record<RecipeId, { raw: Parameters<typeof lumps>[2]; done: string }>> = {
  skillet: { raw: [[8, '#d8ccb4', 0.022, 0.5], [6, '#c9bca4', 0.018, 0.5], [6, '#ece4cc', 0.01]], done: '#a8783e' }, cattailCakes: { raw: [[3, '#e2d6b4', 0.036, 0.42]], done: '#b98a48' },
  hash: { raw: [[9, '#d9c98f', 0.017, 0.8], [8, '#a4473c', 0.017, 0.8], [6, '#e6dfcc', 0.01]], done: '#b98448' }, fishCakes: { raw: [[3, '#d9c3a0', 0.036, 0.42]], done: '#b8763a' },
  sausage: { raw: [[4, '#a4584c', 0.02, 0.9]], done: '#6e3c20' }, tallow: { raw: [[7, '#ead6c0', 0.022, 0.6], [4, '#dcae9c', 0.016, 0.6]], done: '#e8c878' },
  parched: { raw: [[26, '#c98a4a', 0.0062, 0.8], [18, '#d9a24a', 0.0058, 0.8]], done: '#8a5424' },
  cornCakes: { raw: [[3, '#e6c25c', 0.036, 0.4]], done: '#bd822c' }, panBread: { raw: [[1, '#ddd0ac', 0.06, 0.3]], done: '#b57a38' }, sausagePotatoes: { raw: [[5, '#a4584c', 0.019, 0.9], [8, '#d9c98f', 0.017, 0.8], [6, '#e6dfcc', 0.01]], done: '#96622e' },
};
/** What swims in this one: what went in, if it is a dish where you see that, and else the same as always. */
const swimsIn = (d: Dish): readonly Bit[] => { const all = insideOf(d.mix).map((i) => LOOKS[i]!); return all.length ? all : SWIMS[d.id] ?? []; };
/** What swims in each pot, cut the way you would cut it. */
const SWIMS: Partial<Record<RecipeId, readonly Bit[]>> = {
  stew: [{ n: 7, color: '#6a3b26', size: 0.0145, is: 'cut' }, { n: 7, color: '#c9682a', size: 0.0135, is: 'slice' }, { n: 5, color: '#cdb377', size: 0.0145, is: 'cut' }, { n: 9, color: '#5d7434', size: 0.0125, is: 'leaf' }],
  chowder: [{ n: 6, color: '#e2cfae', size: 0.015, is: 'cut' }, { n: 7, color: '#d8c083', size: 0.0135, is: 'cut' }, { n: 16, color: '#dba62f', size: 0.0052, is: 'round' }, { n: 8, color: '#71853f', size: 0.0095, is: 'leaf' }],
  chili: [{ n: 20, color: '#5a2319', size: 0.0078, is: 'round' }, { n: 9, color: '#62361f', size: 0.0105, is: 'cut' }, { n: 7, color: '#ad3a26', size: 0.0115, is: 'cut' }],
  hunterStew: [{ n: 11, color: '#5b2f1e', size: 0.0155, is: 'cut' }, { n: 7, color: '#c9682a', size: 0.0135, is: 'slice' }, { n: 7, color: '#cdb377', size: 0.0145, is: 'cut' }, { n: 7, color: '#4c6230', size: 0.0085, is: 'leaf' }],
  mushroomSoup: [{ n: 13, color: '#d9c6a0', size: 0.0125, is: 'slice' }, { n: 6, color: '#d8c083', size: 0.013, is: 'cut' }, { n: 9, color: '#6f7f45', size: 0.008, is: 'leaf' }],
  tomatoSoup: [{ n: 8, color: '#b53a22', size: 0.013, is: 'cut' }, { n: 12, color: '#e8d9b4', size: 0.0068, is: 'cut' }, { n: 9, color: '#4f6b2c', size: 0.009, is: 'leaf' }],
  beanSoup: [{ n: 24, color: '#8a5030', size: 0.0078, is: 'round' }, { n: 8, color: '#c9682a', size: 0.012, is: 'slice' }, { n: 5, color: '#5d7434', size: 0.01, is: 'leaf' }],
  nettleSoup: [{ n: 18, color: '#2f5426', size: 0.0145, is: 'leaf' }, { n: 8, color: '#d8c78a', size: 0.0135, is: 'cut' }],
  broth: [{ n: 8, color: '#6a3b26', size: 0.012, is: 'cut' }, { n: 7, color: '#d9b066', size: 0.0055, is: 'round' }],
  vegBroth: [{ n: 7, color: '#c9682a', size: 0.012, is: 'slice' }, { n: 6, color: '#cdb377', size: 0.012, is: 'cut' }, { n: 10, color: '#5d7434', size: 0.011, is: 'leaf' }],
  rabbitStew: [{ n: 9, color: '#a87a58', size: 0.016, is: 'cut' }, { n: 8, color: '#d9701f', size: 0.0135, is: 'slice' }, { n: 7, color: '#e0cd92', size: 0.0145, is: 'cut' }], firTea: [{ n: 11, color: '#4f6b2c', size: 0.009, is: 'leaf' }],
  coffee: [], berryTea: [{ n: 9, color: '#3c2f63', size: 0.007, is: 'round' }, { n: 6, color: '#a12a26', size: 0.0062, is: 'round' }], cobbler: [{ n: 9, color: '#c4924e', size: 0.028, is: 'round' }, { n: 7, color: '#3f3365', size: 0.0075, is: 'round' }],
};

let puff: DataTexture | null = null;
/** One soft round cloud. */
function cloud(): DataTexture {
  if (puff) return puff; const n = 32, px = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), a = Math.max(0, 1 - d * d); px.set([255, 255, 255, Math.round(255 * a * a)], (y * n + x) * 4); }
  puff = new DataTexture(px, n, n, RGBAFormat); puff.magFilter = puff.minFilter = LinearFilter; puff.needsUpdate = true; return puff;
}

/** You see the bottom of the pot through these. */
const CLEAR = new Set<RecipeId>(['berryTea', 'coffee', 'firTea', 'broth', 'vegBroth', 'boneBroth']);
type Drawn = {
  /** How it was made when it was drawn: with more in the pot it is drawn again. */ mix: string | undefined;
  g: Group; raw: Object3D | null; turned: Object3D | null; skins: { m: MeshStandardMaterial; from: Color; to: Color }[]; steam: { s: Sprite; at: number; m: SpriteNodeMaterial }[]; /** Where the steam comes off (m, in its own frame). */ from: { u: number; v: number; y: number }; swims: Object3D | null;
  soup: ReturnType<typeof soup> | null; /** The pot's food goes down as you eat from it. */ level: Group | null; pieces: { p: Piece; beads: InstancedMesh | null }[]; drops: Material[];
};
/** How far a dish is: 0 to 1 until it is done, and then 0 to 1 until it is black. */
const farOn = (d: Dish) => { const k = d.secs / RECIPES[d.id].secs, end = burnsAt(d.id); return { done: Math.min(1, k), char: Math.min(1, Math.max(0, (2 * k - 1 - end) / (end - 1))) }; };
export function createCooking(o: { copy(what: Prop): Object3D; things: ReadonlyMap<ItemId, Object3D>; /** It hisses, by how near it is. */ sizzle(gain: number): void }) {
  const object = new Group(), drawn = new Map<Dish, Drawn>(), grates = new Map<string, Object3D>(); object.name = 'cooking'; let seen = 1, hiss = 0, t = 0, warmed: Drawn[] = [];
  /** A lamp a hand away makes anything glare. Food is never brighter than in good daylight. */
  const most = uniform(1.6), calm = <T extends Material>(m: T): T => Object.assign(m, { outputNode: vec4(min(output.rgb, diffuseColor.rgb.mul(most).add(most.mul(0.02))), output.a) });
  /** The same for what is wet: it may shine, but not glare. */
  const shiny = <T extends Material>(m: T): T => Object.assign(m, { outputNode: vec4(min(output.rgb, diffuseColor.rgb.mul(most.mul(1.1)).add(most.mul(0.018))), output.a) });
  /** Black iron stays black iron, however near the flames are. */
  const irons = new Map<Material, Material>(), iron = (what: Prop) => { const it = o.copy(what); it.traverse((m) => { if (!(m instanceof Mesh)) return; const was = m.material as Material; let is = irons.get(was); if (!is) irons.set(was, (is = shiny(was.clone()))); m.material = is; }); return it; };
  const bead = new SphereGeometry(1, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.62), fat = calm(new MeshStandardNodeMaterial({ color: new Color('#c79a6a').multiplyScalar(0.42), roughness: 0.12, transparent: true, opacity: 0.55 })), M = new Matrix4();
  /** Its own colors, so this one can turn brown and the one in your pack does not. `to`: what it becomes; none: what it is. */
  const own = (of: Object3D, skins: Drawn['skins'], to?: string) => { const mine = new Map<Material, MeshStandardMaterial>(); of.traverse((m) => { if (!(m instanceof Mesh)) return; m.castShadow = false; m.receiveShadow = true; const was = m.material as MeshStandardMaterial; let is = mine.get(was); if (!is) { mine.set(was, (is = calm(was.clone()))); skins.push({ m: is, from: is.color.clone(), to: to ? new Color(to).multiplyScalar(is.map ? 1 : 0.42) : is.color.clone() }); } m.material = is; }); return of; };
  const make = (d: Dish, f: Under): Drawn => {
    const g = new Group(), stand = new Group(), food = new Group(), skins: Drawn['skins'] = [], { where } = RECIPES[d.id], slot = d.slot ?? 0, pot = where === 'pot', hung = slot === HOOK, wide = slotsOf(d, f.kind).length > 1, at = wide ? between(placeAt(f.kind, slot), placeAt(f.kind, slot + 1)) : placeAt(f.kind, slot), size = hung ? 1 : HOBS[f.kind].size * (pot ? 0.86 : 1), bare = where === 'grate' && !inPan(f.kind), r: Drawn = { mix: d.mix, g, raw: null, turned: null, skins, steam: [], from: { u: at.u, v: at.v, y: at.y + (pot ? 0.17 : 0.03) }, swims: null, soup: null, level: null, pieces: [], drops: [] };
    stand.position.set(at.u, at.y, at.v); stand.rotation.y = at.turn; stand.scale.setScalar(bare ? 1 : size); stand.add(food); g.add(stand);
    if (!bare && !(f.kind === 'camp' && slot === 0) && !hung) { const m = iron(pot ? 'cooking_pot' : 'frying_pan'); m.position.set(pot ? 0 : -ROUND, 0, 0); m.rotation.set(0, pot ? 0.4 : 0, 0); stand.add(m); }
    if (f.kind === 'camp' && slot === 0) stand.scale.setScalar(1);
    const bits = PANS[d.id], mixed = MIXED[d.id];
    if (pot) {
      const water = d.id === 'boiled', wet = water ? '#4f625f' : BROTH[RECIPES[d.id].makes as keyof typeof BROTH].wet; r.soup = soup(wet, water || CLEAR.has(d.id), water); shiny(r.soup.material); r.drops.push(r.soup.material); r.level = food; food.add(r.soup.mesh);
      r.swims = swimming(swimsIn(d), d.id.length); r.swims.traverse((m) => { if (m instanceof Mesh) { shiny(m.material as Material); r.drops.push(m.material as Material); } }); food.add(r.swims);
    } else if (isJoint(JOINT[d.id] ?? '')) { // one big piece, flat on the iron, its long way round the fire
      const id = JOINT[d.id]!, it = laid(o.things.get(id)!, id, bare ? Infinity : IN_PAN); own(it, skins, '#a06a3c'); it.position.y = bare ? 0 : FLOOR; it.rotation.y = bare ? Math.PI / 2 : 0.3; food.add(it);
    } else if (where === 'grate') {
      for (let i = 0; i < d.n; i++) {
        const meat = d.id === 'patties', flat = d.id === 'bread' || d.id === 'hardtack', q = slot * 3 + i, p = meat ? patty(0, 0, q, bare) : d.id === 'bread' ? flatbread(0, 0, q) : d.id === 'hardtack' ? hardtack(0, 0, q) : onStick(0, 0, q), beads = meat ? new InstancedMesh(bead, fat, BEADS) : null, x = d.n > 1 ? (i ? 0.061 : -0.061) : 0; for (const m of p.materials) shiny(m);
        if (d.id === 'skewers') p.mesh.position.set(0, bare ? 0 : FLOOR, d.n > 1 ? (i ? 0.03 : -0.03) : 0); else { p.mesh.position.set(flat ? x * 0.35 : x, (bare ? 0 : FLOOR) + (flat ? i * 0.014 : 0), 0); p.mesh.rotation.y = bare ? -at.turn + slot * 0.13 : i * 1.1; } if (beads) { beads.frustumCulled = false; p.mesh.add(beads); } food.add(p.mesh); r.pieces.push({ p, beads });
      }
    } else if (bits) {
      const n = Math.min(bits.most, bits.each * d.n), all = (id: ItemId) => { const it = new Group(); for (let i = 0; i < n; i++) { const { object: one, size } = lying(o.things.get(id)!, id), a = (i / n) * Math.PI * 2 + 0.5, w = n < 2 ? 0 : bits.long > 0.12 ? 0.045 : 0.062; one.scale.setScalar(bits.long / Math.max(size.x, size.y, size.z)); one.position.set(w * Math.cos(a), FLOOR + (bits.long > 0.12 && i ? 0.006 * i : 0), w * Math.sin(a) * 0.9); one.rotation.y = bits.long > 0.12 ? 0.35 * i : a; it.add(one); } food.add(it); return it; };
      r.raw = own(all(bits.what), skins, bits.then ? undefined : bits.done ?? '#8a5a2c'); if (bits.then) { r.turned = own(all(bits.then), skins); r.turned.visible = false; }
      if (bits.board) { const b = new Mesh(new BoxGeometry(0.25, 0.01, 0.13), new MeshStandardNodeMaterial({ color: new Color('#8a5a32').multiplyScalar(0.42), roughness: 0.9 })); b.position.y = FLOOR - 0.006; own(b, skins, '#5a381e'); food.add(b); } if (bits.over) for (const m of lumps(0.07, FLOOR + 0.022, bits.over, 5)) { own(m, skins, '#7a1f16'); food.add(m); }
    } else if (mixed) for (const m of lumps(0.08, FLOOR + 0.008, mixed.raw.map(([n, c, s, f]) => [n * (d.id === 'fishCakes' || d.id === 'cattailCakes' || d.id === 'cornCakes' || d.id === 'panBread' ? Math.min(2, d.n) : 1), c, s, f] as [number, string, number, number?]), 5)) { own(m, skins, mixed.done); food.add(m); }
    r.steam = Array.from({ length: PUFFS }, (_, i) => { const m = new SpriteNodeMaterial({ map: cloud(), transparent: true, depthWrite: false, opacity: 0 }), s = new Sprite(m); g.add(s); return { s, m, at: i / PUFFS }; });
    g.position.set(f.x, f.y, f.z); g.rotation.y = f.yaw; return r;
  };
  const away = (r: Drawn) => { object.remove(r.g); for (const s of r.skins) s.m.dispose(); for (const s of r.steam) s.m.dispose(); for (const m of r.drops) m.dispose(); for (const { p, beads } of r.pieces) { p.drop(); beads?.dispose(); } r.soup?.mesh.geometry.dispose(); r.swims?.traverse((m) => { if (m instanceof Mesh) m.geometry.dispose(); }); };
  const paint = (r: Drawn, d: Dish, on: boolean) => {
    const { done, char } = farOn(d);
    if (r.turned && r.raw) { r.raw.visible = done < 0.5; r.turned.visible = !r.raw.visible; }
    for (const s of r.skins) s.m.color.copy(s.from).lerp(s.to, done).lerp(BLACK, char * 0.93);
    r.soup?.set(done, on ? Math.min(1, d.secs / 5) * (1 - 0.35 * done) : 0, char);
    if (r.level) r.level.position.y = -0.072 * (1 - Math.min(1, d.n / POT));
    r.pieces.forEach(({ p, beads }, k) => {
      p.set(done, char); if (!beads) return; const much = on ? Math.min(1, Math.max(0, (done - 0.16) * 3)) * (1 - char) : 0; beads.visible = much > 0.01; if (!beads.visible) return;
      for (let i = 0; i < BEADS; i++) { // each comes up, swells and is gone, again and again
        const rate = 0.7 + ((i * 37) % 10) * 0.09, life = (t * rate + i * 0.37 + k * 0.21) % 1, turn = Math.floor(t * rate + i * 0.37 + k * 0.21), a = i * 2.39996 + turn * 1.7 + k, out = (i % 3 ? 0.99 : 0.55 + 0.3 * ((i * 13) % 7) / 7) * WIDE, s = much * (0.0016 + 0.0022 * (((i * 29) % 11) / 11)) * Math.sin(Math.PI * Math.min(1, life * 1.15)) ** 0.6;
        beads.setMatrixAt(i, M.makeScale(s || 1e-6, (s || 1e-6) * 0.8, s || 1e-6).setPosition(out * Math.cos(a), i % 3 ? 0.0015 : THICK * 0.985, out * Math.sin(a)));
      }
      beads.instanceMatrix.needsUpdate = true;
    });
  };
  return {
    object,
    /** Draws these, and takes away the rest. `under`: the fire each is on. */
    show(all: readonly Dish[], under: (d: Dish) => Under, /** Fires with a grate of their own: it lies there with nothing on it too. */ grated: readonly Under[] = []) {
      for (const [d, r] of drawn) if (!all.includes(d) || r.mix !== d.mix) { away(r); drawn.delete(d); }
      const fires = new Map<string, Under>(grated.map((f) => [`${f.x.toFixed(2)} ${f.z.toFixed(2)}`, f]));
      for (const d of all) { const f = under(d); if (!drawn.has(d)) { const r = make(d, f); paint(r, d, false); object.add(r.g); drawn.set(d, r); } if (HOBS[f.kind].grate && d.slot !== HOOK) fires.set(`${f.x.toFixed(2)} ${f.z.toFixed(2)}`, f); }
      for (const [k, m] of grates) if (!fires.has(k)) { object.remove(m); grates.delete(k); }
      for (const [k, f] of fires) if (!grates.has(k)) { const { at, size } = HOBS[f.kind].grate!, m = iron('campfire_grate'); m.position.set(f.x, f.y + at, f.z); m.rotation.set(0, f.yaw, 0); m.scale.set(size, 1, size); object.add(m); grates.set(k, m); }
    },
    /** `hot`: the fire under it burns. */
    update(dt: number, eye: { x: number; z: number }, hot: (d: Dish) => boolean) {
      t += dt; let near = 99;
      for (const [d, r] of drawn) {
        const far = Math.hypot(d.x - eye.x, d.z - eye.z), on = hot(d); r.g.visible = far < SEEN; if (!r.g.visible) continue; paint(r, d, on); const { char } = farOn(d), stage = stageAt(d.id, d.secs); if (on && stage !== 'burnt') near = Math.min(near, far);
        if (r.swims) { r.swims.position.y = on ? 0.0012 * Math.sin(t * 3.1) : 0; r.swims.rotation.y += on ? dt * 0.05 : 0; }
        // a little steam while it cooks, and smoke only from what is burning, thicker and darker the blacker it is
        const smoke = Math.min(1, char * 1.3), warm = on ? Math.min(1, d.secs / 4) : 0, pot = RECIPES[d.id].where === 'pot';
        for (const s of r.steam) { s.at = (s.at + dt * (0.27 + 0.16 * smoke)) % 1; const up = s.at; s.s.position.set(r.from.u + 0.03 * Math.sin(t * 0.8 + s.at * 9) + up * 0.05, r.from.y + up * (0.4 + 0.45 * smoke), r.from.v + 0.03 * Math.cos(t * 0.7 + s.at * 7)); s.s.scale.setScalar(0.07 + up * (0.2 + 0.36 * smoke)); s.m.opacity = warm * ((pot ? 0.15 : 0.07) * (1 - smoke) + 0.55 * smoke) * Math.min(1, up * 6) * (1 - up); s.m.color.setScalar((0.5 - 0.462 * smoke) / seen); }
      }
      if (near < 14 && (hiss -= dt) <= 0) { hiss = 0.07 + Math.random() * 0.16; o.sizzle(Math.max(0, 1 - near / 14) ** 1.5); }
    },
    /** It is not lit by the flames, so it says how far your eyes have opened for the dark. */
    see(exposure: number) { seen = Math.max(0.4, exposure); most.value = 1.5 / seen; },
    /** One of each kind here while the shaders are made; null puts them out of sight. They are kept: what nobody uses any more is thrown away, and would have to be made again in play. Two soups: the very first one is written down in another order than all that follow, so it is not enough. */
    warm(at: { x: number; y: number; z: number } | null) { if (!at) for (const r of warmed) object.remove(r.g); else (['skewers', 'stew', 'berryTea', 'hash', 'patties', 'bread', 'steak', 'ribs'] as const).forEach((id, i) => { const slot = i % 4; const r = make({ ...at, id, n: 1, secs: 1, used: [], slot }, { kind: 'ring', ...at, yaw: 0 }); if (r.turned) r.turned.visible = true; for (const s of r.steam) s.m.opacity = 0.1; warmed.push(r); object.add(r.g); }); },
  };
}
