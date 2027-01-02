/** Draws your campfires and the cans on a string, and moves the one lamp in the game to the nearest fire. */
import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, RingGeometry, type PointLight, TubeGeometry, CatmullRomCurve3, Vector3, type Object3D } from 'three/webgpu';
import { sticks, type Fire } from './camping';
import type { Roll } from './bedroll';
import { stateOf, type Ring } from './circle';
import { fireFlicker, fireSmoke } from '../world/flame';

/** How high the string hangs (m), and how bright the fire is. */
const HIGH = 0.42, BRIGHT = 5;
type V = { x: number; y: number; z: number };
/** `work`: an electric light, up here, steady and far brighter than a fire. */
type Glow = V & { work?: true; /** How much of a fire's light comes out of it: a stove is shut on three sides. */ out?: number };
const FLAME = new Color('#ff8a3c'), BULB = new Color('#ffe2b0'), WORK = 34, FAR_ = { fire: 15, work: 26 };
export function createCamping(lamp: PointLight, pit: () => Object3D, flames: () => Object3D, floorAt: (x: number, z: number, feet: number) => number) {
  const object = new Group(), fires = new Map<Fire, { g: Group; flame: Object3D; smoke: Object3D }>(), edges = new Map<string, { m: Mesh; c: Ring }>(), rings = new Map<Roll, { g: Group; cans: Group[]; shake: number }>(); object.name = 'camping';
  const stick = new MeshStandardNodeMaterial({ color: '#4d3a28', roughness: 0.95 }), cord = new MeshStandardNodeMaterial({ color: '#8c7f63', roughness: 1 }), tin = new MeshStandardNodeMaterial({ color: '#8d8b86', roughness: 0.45, metalness: 0.5 }), label = new MeshStandardNodeMaterial({ color: '#7b3a2c', roughness: 0.85 });
  const solid = <T extends Mesh>(m: T) => { m.castShadow = m.receiveShadow = true; return m; };
  const pole = new CylinderGeometry(0.014, 0.02, 0.75, 6), body = new CylinderGeometry(0.036, 0.036, 0.1, 12), paper = new CylinderGeometry(0.0368, 0.0368, 0.066, 12, 1, true);
  const ringOf = (r: Roll) => {
    const g = new Group(), cans: Group[] = [], tops = sticks(r).map((p, i) => { const y = floorAt(p.x, p.z, r.y + 0.6), s = solid(new Mesh(pole, stick)); s.position.set(p.x, y + 0.2, p.z); s.rotation.set(0.1 * Math.sin(i * 2.4), i, 0.1 * Math.cos(i * 1.7)); g.add(s); return new Vector3(p.x, y + HIGH, p.z); });
    tops.forEach((a, i) => {
      const b = tops[(i + 1) % tops.length], mid = a.clone().lerp(b, 0.5); mid.y -= 0.07;
      g.add(new Mesh(new TubeGeometry(new CatmullRomCurve3([a, mid, b]), 8, 0.005, 4), cord));
      for (const k of i % 2 ? [0.5] : [0.45, 0.53]) { const c = new Group(), can = solid(new Mesh(body, tin)); can.position.y = -0.09; const l = new Mesh(paper, label); l.position.y = -0.09; c.add(can, l); c.position.copy(a).lerp(b, k); c.position.y -= 0.065; c.rotation.y = i * 1.9 + k * 9; g.add(c); cans.push(c); }
    });
    return { g, cans, shake: 0 };
  };
  // the edge of your camp: short strokes on the ground, as far as the circle goes. You see them only from near by
  const edge = new MeshBasicNodeMaterial({ color: '#ffb36b', transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), faint = edge.clone(), warm = edge.color.clone(); faint.opacity = 0.14;
  const strokes = (p: V, r: number, feet: number, others: readonly Ring[] = []) => {
    const at: number[] = [], ix: number[] = [], n = Math.round(r * 5); for (let i = 0; i < n; i++) { const mid = ((i + 0.25) / n) * Math.PI * 2, mx = p.x + Math.cos(mid) * r, mz = p.z + Math.sin(mid) * r; if (others.some((o) => Math.hypot(o.x - mx, o.z - mz) < o.r - 0.01)) continue; /* rings that overlap are one camp */ const k = at.length / 3; for (const [a, o] of [[i, -0.045], [i, 0.045], [i + 0.5, 0.045], [i + 0.5, -0.045]]) { const t = (a / n) * Math.PI * 2, x = Math.cos(t) * (r + o), z = Math.sin(t) * (r + o); at.push(x, floorAt(p.x + x, p.z + z, feet) - p.y + 0.06, z); } ix.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setIndex(ix); return g;
  };
  const fireAt = (p: V) => {
    const g = new Group(), flame = flames(), smoke = fireSmoke();
    g.add(pit(), flame, smoke); g.position.set(p.x, p.y, p.z);
    return { g, flame, smoke };
  };
  // where you could sit round a fire: a thin ring on the ground for each
  const sits = Array.from({ length: 4 }, () => { const m = new Mesh(new RingGeometry(0.185, 0.205, 28).rotateX(-Math.PI / 2), edge); m.visible = false; object.add(m); return m; }), chosen = edge.clone(); chosen.opacity = 0.75;
  let t = 0, warmed: Object3D[] = [];
  return {
    object,
    /** Draws these, and takes away the rest. */
    show(now: Fire[], rolls: Roll[]) {
      for (const [f, d] of fires) if (!now.includes(f)) { object.remove(d.g); fires.delete(f); }
      for (const f of now) if (!fires.has(f)) { const d = fireAt(f); object.add(d.g); fires.set(f, d); }
      for (const [r, d] of rings) if (!rolls.includes(r) || !r.cans) { object.remove(d.g); d.g.traverse((o) => { if (o instanceof Mesh && o.geometry instanceof TubeGeometry) o.geometry.dispose(); }); rings.delete(r); }
      for (const r of rolls) if (r.cans && !rings.has(r)) { const d = ringOf(r); object.add(d.g); rings.set(r, d); }
    },
    /** The edges of your camps, each only where it is not inside of another. */
    seats(all: readonly V[], seen: V | null) { sits.forEach((m, i) => { const s = all[i]; m.visible = !!s; if (s) { m.position.set(s.x, s.y + 0.025, s.z); m.material = s === seen ? chosen : edge; } }); },
    rings(all: readonly Ring[]) {
      const named = new Map(all.map((c) => [`${[c, ...all.filter((o) => o !== c && Math.hypot(o.x - c.x, o.z - c.z) < o.r + c.r)].map((o) => `${o.x.toFixed(2)},${o.z.toFixed(2)},${o.r.toFixed(2)}`).join(' ')}${c.coals ? ' coals' : ''}`, c] as const));
      for (const [k, d] of edges) if (!named.has(k)) { object.remove(d.m); d.m.geometry.dispose(); edges.delete(k); }
      for (const [k, c] of named) if (!edges.has(k)) { const feet = c.y === undefined ? -1e4 : c.y + 1.5, p = { x: c.x, y: floorAt(c.x, c.z, feet), z: c.z }, m = new Mesh(strokes(p, c.r, feet, all.filter((o) => o !== c)), c.coals ? faint : edge); m.position.set(p.x, p.y, p.z); object.add(m); edges.set(k, { m, c }); }
    },
    /** How far your eyes are open, and is it day: in daylight the ring would be lost in the grass, so it is stronger then. */
    see(exposure: number, day: boolean) { const c = Math.max(1, 0.95 / Math.max(exposure, 0.05)) * (day ? 1.8 : 1); edge.color.copy(warm).multiplyScalar(c); faint.color.copy(edge.color); chosen.color.copy(edge.color); edge.opacity = day ? 0.8 : 0.3; chosen.opacity = day ? 1 : 0.75; faint.opacity = day ? 0.22 : 0.14; },
    rattle(r: Roll) { const d = rings.get(r); if (d) d.shake = 1; },
    /** `burning`: every fire that is lit, the camps' too. */
    update(dt: number, hours: number, burning: Glow[], eye: V) {
      t += dt;
      for (const { m, c } of edges.values()) m.visible = Math.hypot(c.x - eye.x, c.z - eye.z) < c.r + 4;
      for (const [f, d] of fires) {
        const state = stateOf(f, hours); d.flame.visible = state !== 'out'; d.flame.scale.setScalar(state === 'coals' ? 0.3 : 1);
        // A floor or roof low enough to meet this plume counts as cover.
        d.smoke.visible = state === 'burns' && floorAt(f.x, f.z, f.y + 1.65) < f.y + 0.25;
      }
      let best: Glow | null = null, near = 70; for (const f of burning) { const d = Math.hypot(f.x - eye.x, f.z - eye.z); if (d < near) { near = d; best = f; } }
      if (best?.work) { lamp.position.set(best.x, best.y, best.z); lamp.color.copy(BULB); lamp.distance = FAR_.work; lamp.intensity = WORK * (1 + 0.03 * Math.sin(t * 31)); }
      else if (best) { lamp.color.copy(FLAME); lamp.distance = FAR_.fire; }
      if (best && !best.work) lamp.position.set(best.x + 0.04 * Math.sin(t * 7), best.y + 0.75 + 0.04 * Math.sin(t * 11), best.z + 0.04 * Math.sin(t * 9));
      if (!best?.work) lamp.intensity = best ? BRIGHT * (best.out ?? 1) * fireFlicker(t) : 0;
      for (const d of rings.values()) if (d.shake > 0) { d.shake = Math.max(0, d.shake - dt * 0.7); d.cans.forEach((c, i) => { c.rotation.z = 0.8 * d.shake * Math.sin(t * 24 + i * 2); c.rotation.x = 0.5 * d.shake * Math.sin(t * 19 + i); }); }
    },
    /** One of each in view while the shaders are made. */
    warm(at: V | null) {
      for (const o of warmed) object.remove(o); warmed = [];
      if (at) { const r = new Mesh(strokes(at, 1, at.y + 1.5), edge); r.position.set(at.x, at.y, at.z); warmed = [fireAt(at).g, r, ringOf({ ...at, yaw: 0, cans: true }).g]; object.add(...warmed); }
    },
  };
}
