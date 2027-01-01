/** Draws your campfires and the cans on a string, and moves the one lamp in the game to the nearest fire. */
import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, type PointLight, TubeGeometry, CatmullRomCurve3, Vector3, type Object3D } from 'three/webgpu';
import { sticks, type Fire } from './camping';
import type { Roll } from './bedroll';
import { stateOf } from './circle';
import { CIRCLE } from './numbers';
import { fireFlicker, fireSmoke } from '../world/flame';

/** How high the string hangs (m), and how bright the fire is. */
const HIGH = 0.42, BRIGHT = 5;
type V = { x: number; y: number; z: number };
/** `work`: an electric light, up here, steady and far brighter than a fire. */
type Glow = V & { work?: true; /** How much of a fire's light comes out of it: a stove is shut on three sides. */ out?: number };
const FLAME = new Color('#ff8a3c'), BULB = new Color('#ffe2b0'), WORK = 34, FAR_ = { fire: 15, work: 26 };
export function createCamping(lamp: PointLight, pit: () => Object3D, flames: () => Object3D, floorAt: (x: number, z: number, feet: number) => number) {
  const object = new Group(), fires = new Map<Fire, { g: Group; flame: Object3D; smoke: Object3D; ring: Mesh; r: number }>(), rings = new Map<Roll, { g: Group; cans: Group[]; shake: number }>(); object.name = 'camping';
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
  const strokes = (p: V, r: number) => {
    const at: number[] = [], ix: number[] = [], n = Math.round(r * 5); for (let i = 0; i < n; i++) { const k = at.length / 3; for (const [a, o] of [[i, -0.045], [i, 0.045], [i + 0.5, 0.045], [i + 0.5, -0.045]]) { const t = (a / n) * Math.PI * 2, x = Math.cos(t) * (r + o), z = Math.sin(t) * (r + o); at.push(x, floorAt(p.x + x, p.z + z, p.y + 1.5) - p.y + 0.06, z); } ix.push(k, k + 2, k + 1, k, k + 3, k + 2); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setIndex(ix); return g;
  };
  const fireAt = (p: V) => {
    const g = new Group(), flame = flames(), smoke = fireSmoke(), ring = new Mesh(strokes(p, CIRCLE.burns), edge);
    g.add(pit(), flame, smoke, ring); g.position.set(p.x, p.y, p.z);
    return { g, flame, smoke, ring, r: CIRCLE.burns as number };
  };
  let t = 0, warmed: Object3D[] = [];
  return {
    object,
    /** Draws these, and takes away the rest. */
    show(now: Fire[], rolls: Roll[]) {
      for (const [f, d] of fires) if (!now.includes(f)) { object.remove(d.g); d.ring.geometry.dispose(); fires.delete(f); }
      for (const f of now) if (!fires.has(f)) { const d = fireAt(f); object.add(d.g); fires.set(f, d); }
      for (const [r, d] of rings) if (!rolls.includes(r) || !r.cans) { object.remove(d.g); d.g.traverse((o) => { if (o instanceof Mesh && o.geometry instanceof TubeGeometry) o.geometry.dispose(); }); rings.delete(r); }
      for (const r of rolls) if (r.cans && !rings.has(r)) { const d = ringOf(r); object.add(d.g); rings.set(r, d); }
    },
    /** How far your eyes are open, and is it day: in daylight the ring would be lost in the grass, so it is stronger then. */
    see(exposure: number, day: boolean) { const c = Math.max(1, 0.95 / Math.max(exposure, 0.05)) * (day ? 1.8 : 1); edge.color.copy(warm).multiplyScalar(c); faint.color.copy(edge.color); edge.opacity = day ? 0.8 : 0.3; faint.opacity = day ? 0.22 : 0.14; },
    rattle(r: Roll) { const d = rings.get(r); if (d) d.shake = 1; },
    /** `burning`: every fire that is lit, the camps' too. */
    update(dt: number, hours: number, burning: Glow[], eye: V) {
      t += dt;
      for (const [f, d] of fires) {
        const state = stateOf(f, hours); d.flame.visible = state !== 'out'; d.flame.scale.setScalar(state === 'coals' ? 0.3 : 1);
        d.ring.visible = state !== 'out' && Math.hypot(f.x - eye.x, f.z - eye.z) < CIRCLE.burns + 4; if (state !== 'out' && d.r !== CIRCLE[state]) { d.r = CIRCLE[state]; d.ring.geometry.dispose(); d.ring.geometry = strokes(f, d.r); d.ring.material = state === 'coals' ? faint : edge; }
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
      if (at) { warmed = [fireAt(at).g, ringOf({ ...at, yaw: 0, cans: true }).g]; object.add(...warmed); }
    },
  };
}
