/** Draws the generator with its work light on a pole, and the can of gas beside it, and makes its noise. Its light is the fire's lamp (`campingView.ts`): the game has only two. */
import { Box3, BoxGeometry, type BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardNodeMaterial, Quaternion, TorusGeometry, TubeGeometry, Vector3, type Object3D } from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { speakers } from '../land/audio/device';
import type { Generator } from './power';

/** How high the work light hangs (m). */
export const LAMP_HIGH = 1.75;
/** It is small: nobody sees its shadow from further than this (m). */
const SHADED = 45;
/** A copy of a model, stood on 0 in the middle and made exactly this big (m). */
export function sized(o: Object3D, [w, h, d]: [number, number, number]): Object3D {
  const g = new Group(), it = o.clone(), box = new Box3().setFromObject(it), size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3()), k = new Group(); it.position.sub(new Vector3(mid.x, box.min.y, mid.z)); k.add(it); k.scale.set(w / size.x, h / size.y, d / size.z); g.add(k); return g;
}
type V = { x: number; y: number; z: number };
/** The same thing in one piece, each part in its own colour. For models made of plain colours only: what has a picture on it stays as it is. */
export function inOne(o: Object3D): Object3D {
  const all: BufferGeometry[] = [], parts: Mesh[] = []; o.updateMatrixWorld(true); o.traverse((m) => { if (m instanceof Mesh) parts.push(m); }); const plain = (m: Mesh): m is Mesh<BufferGeometry, MeshStandardNodeMaterial> => !Array.isArray(m.material) && 'color' in m.material && !(m.material as MeshStandardNodeMaterial).map && !m.material.transparent; if (parts.length < 2 || !parts.every(plain)) return o;
  const home = o.matrixWorld.clone().invert(); for (const m of parts as Mesh<BufferGeometry, MeshStandardNodeMaterial>[]) { const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld).applyMatrix4(home), { r, g: gr, b } = m.material.color; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [r, gr, b]).flat(), 3)); all.push(g); }
  const { roughness, metalness } = parts[0].material as MeshStandardNodeMaterial, one = new Group(); one.add(new Mesh(mergeGeometries(all)!, new MeshStandardNodeMaterial({ vertexColors: true, roughness, metalness }))); for (const g of all) g.dispose(); return one;
}
/** Where the stand of the work light is, from the middle of the generator (m). */
const AT = { x: 0.34, z: -0.3 }, HUB = 0.62, FOOT = 0.36, PAINT = '#c08a1e', STEEL = '#4a4a46', RUBBER = '#1c1c1d';
/** The work light: a stand with three legs that reach the floor, a thick tube with a thinner one drawn out of it, yellow, so that nobody takes it for a cable. On it the lamp with a handle, and its cable hangs down to the generator. All of it is one piece, drawn in one go; only the glass that shines is not in it. */
export function workLight(): BufferGeometry {
  const all: BufferGeometry[] = [], put = (g: BufferGeometry, color: string) => { const c = new Color(color), n = g.attributes.position.count; g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); all.push(g); };
  const p = (x: number, y: number, z: number) => new Vector3(AT.x + x, y, AT.z + z), rod = (a: Vector3, b: Vector3, r: number, color: string) => put(new CylinderGeometry(r, r, a.distanceTo(b), 8).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), color);
  rod(p(0, 0.2, 0), p(0, 1.15, 0), 0.02, PAINT); rod(p(0, 1.15, 0), p(0, LAMP_HIGH, 0), 0.013, STEEL); rod(p(0, 1.12, 0), p(0, 1.18, 0), 0.029, RUBBER); rod(p(0, HUB - 0.03, 0), p(0, HUB + 0.03, 0), 0.032, RUBBER);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5, x = Math.cos(a), z = Math.sin(a); rod(p(x * 0.025, HUB, z * 0.025), p(x * FOOT, 0.02, z * FOOT), 0.013, PAINT); rod(p(0, 0.24, 0), p(x * FOOT * 0.6, HUB * 0.41, z * FOOT * 0.6), 0.007, STEEL); rod(p(x * (FOOT - 0.02), 0.045, z * (FOOT - 0.02)), p(x * (FOOT + 0.008), 0.004, z * (FOOT + 0.008)), 0.019, RUBBER); }
  put(new BoxGeometry(0.24, 0.17, 0.07).translate(AT.x, LAMP_HIGH, AT.z), STEEL); put(new BoxGeometry(0.28, 0.02, 0.02).translate(AT.x, LAMP_HIGH - 0.1, AT.z), STEEL);
  put(new TubeGeometry(new CatmullRomCurve3([p(0, LAMP_HIGH - 0.06, -0.04), p(0.05, 1.3, -0.05), p(-0.04, 0.85, 0.05), p(-0.02, 0.42, 0.16), new Vector3(0.2, 0.3, 0.12), new Vector3(0.16, 0.27, 0.16)]), 24, 0.005, 5), RUBBER);
  const one = mergeGeometries(all)!; for (const g of all) g.dispose(); return one;
}
/** `body`, `can`, `tank`: the models, standing on 0 at their real size. */
export function createPower(body: Object3D, can: Object3D, tank: Object3D) {
  const object = new Group(), set = new Group(), glow = new MeshStandardNodeMaterial({ color: '#8d8a7c', roughness: 0.3 }), rubber = new MeshStandardNodeMaterial({ color: RUBBER, roughness: 0.8 });
  const glass = new Mesh(new BoxGeometry(0.2, 0.13, 0.012), glow); glass.position.set(AT.x, LAMP_HIGH, AT.z + 0.04); set.add(new Mesh(workLight(), new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 })), glass);
  tank.position.set(-0.52, 0, 0.04); /** Its hose. */ const line = new Mesh(new TorusGeometry(0.17, 0.011, 6, 20, Math.PI), rubber); line.position.set(-0.36, 0.36, 0.04); set.add(body, tank, line); object.add(set, can); object.name = 'generator'; object.traverse((o) => { if (o instanceof Mesh) o.castShadow = o.receiveShadow = true; }); set.visible = can.visible = false;
  const lit = new Color('#ffe9bd'), dark = new Color('#000000'); let t = 0, tug = 0, shaded = true, hum: { c: AudioContext; out: GainNode } | null = null;
  /** A small one-cylinder engine: a rough low note, chopped up. */
  const start = () => {
    const c = speakers(); if (!c) return null; const out = c.createGain(), soft = c.createBiquadFilter(), chop = c.createGain(), low = c.createOscillator(), beat = c.createOscillator(), deep = c.createGain(); out.gain.value = 0; chop.gain.value = 0.6; deep.gain.value = 0.4;
    low.type = 'sawtooth'; low.frequency.value = 58; beat.type = 'square'; beat.frequency.value = 29; soft.type = 'lowpass'; soft.frequency.value = 520; low.connect(soft).connect(chop).connect(out).connect(c.destination); beat.connect(deep).connect(chop.gain); low.start(); beat.start(); return { c, out };
  };
  return {
    object,
    /** Somebody pulls the cord: it rocks. */
    tug() { tug = 1; },
    /** `can`: where the can stands, or null once it is taken. `hear`: 0 to 1. `far`: how far off it is (m). */
    update(dt: number, g: Generator | null, gas: (V & { yaw: number }) | null, hear: number, far: number) {
      if (far < SHADED !== shaded) { shaded = far < SHADED; object.traverse((o) => { if (o instanceof Mesh) o.castShadow = shaded; }); }
      set.visible = !!g && !g.held; tank.visible = line.visible = !!g?.propane; /* an empty tank stays on it until you hook up a full one */ can.visible = gas !== null; if (gas) { can.position.set(gas.x, gas.y, gas.z); can.rotation.y = gas.yaw; }
      t += dt; tug = Math.max(0, tug - dt * 2.5); if (g && set.visible) { set.position.set(g.x, g.y, g.z); set.rotation.set(0, g.yaw, 0); body.rotation.z = 0.05 * tug * Math.sin(tug * 9) + (g.on ? 0.0035 * Math.sin(t * 88) : 0); }
      const on = !!g?.on && set.visible; glow.emissive.copy(on ? lit : dark); glow.emissiveIntensity = on ? 4 : 0;
      if (on && !hum && navigator.userActivation?.hasBeenActive) hum = start(); if (hum) hum.out.gain.setTargetAtTime(on ? 0.16 * hear : 0, hum.c.currentTime, 0.08);
    },
    /** In view while the shaders are made. */
    warm(at: V | null) { set.visible = can.visible = !!at; if (at) tank.visible = line.visible = true; if (at) { set.position.set(at.x, at.y, at.z); can.position.set(at.x + 0.6, at.y, at.z); } },
  };
}
