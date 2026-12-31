/** Draws the generator with its work light on a pole, and the can of gas beside it, and makes its noise. Its light is the fire's lamp (`campingView.ts`): the game has only two. */
import { Box3, BoxGeometry, Color, CylinderGeometry, Group, Mesh, MeshStandardNodeMaterial, TorusGeometry, Vector3, type Object3D } from 'three/webgpu';
import { speakers } from '../land/audio/device';
import type { Stage, Voice } from '../sound/stage';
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
/** `body`, `can`, `tank`: the models, standing on 0 at their real size. `stage`: lets its noise come from where it stands. */
export function createPower(body: Object3D, can: Object3D, tank: Object3D, stage?: Stage) {
  const object = new Group(), set = new Group(), steel = new MeshStandardNodeMaterial({ color: '#4a4a46', roughness: 0.6, metalness: 0.5 }), glow = new MeshStandardNodeMaterial({ color: '#8d8a7c', roughness: 0.3 });
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number, m = steel) => { const b = new Mesh(new BoxGeometry(w, h, d), m); b.position.set(x, y, z); set.add(b); return b; };
  const pole = new Mesh(new CylinderGeometry(0.013, 0.016, LAMP_HIGH, 8), steel); pole.position.set(0.24, LAMP_HIGH / 2, -0.24); set.add(pole);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2, leg = new Mesh(new CylinderGeometry(0.009, 0.009, 0.5, 6), steel); leg.position.set(0.24 + Math.cos(a) * 0.15, 0.17, -0.24 + Math.sin(a) * 0.15); leg.rotation.set(-Math.sin(a) * 0.75, 0, Math.cos(a) * 0.75); leg.rotation.order = 'YXZ'; set.add(leg); }
  bar(0.24, 0.17, 0.07, 0.24, LAMP_HIGH, -0.24); bar(0.2, 0.13, 0.012, 0.24, LAMP_HIGH, -0.2, glow);
  tank.position.set(-0.52, 0, 0.04); const line = new Mesh(new TorusGeometry(0.17, 0.008, 6, 20, Math.PI), new MeshStandardNodeMaterial({ color: '#1c1c1d', roughness: 0.8 })); line.position.set(-0.36, 0.36, 0.04); set.add(body, tank, line); object.add(set, can); object.name = 'generator'; object.traverse((o) => { if (o instanceof Mesh) o.castShadow = o.receiveShadow = true; }); set.visible = can.visible = false;
  const lit = new Color('#ffe9bd'), dark = new Color('#000000'); let t = 0, tug = 0, shaded = true, hum: { c: AudioContext; out: GainNode } | null = null, from: Voice | null = null;
  /** A small one-cylinder engine: a rough low note, chopped up. */
  const start = (at: V) => {
    const c = speakers(); if (!c) return null; from = stage?.voice(at, c.destination) ?? null; const out = c.createGain(), soft = c.createBiquadFilter(), chop = c.createGain(), low = c.createOscillator(), beat = c.createOscillator(), deep = c.createGain(); out.gain.value = 0; chop.gain.value = 0.6; deep.gain.value = 0.4;
    low.type = 'sawtooth'; low.frequency.value = 58; beat.type = 'square'; beat.frequency.value = 29; soft.type = 'lowpass'; soft.frequency.value = 520; low.connect(soft).connect(chop).connect(out).connect(from?.in ?? c.destination); beat.connect(deep).connect(chop.gain); low.start(); beat.start(); return { c, out };
  };
  return {
    object,
    /** Somebody pulls the cord: it rocks. */
    tug() { tug = 1; },
    /** `can`: where the can stands, or null once it is taken. `hear`: 0 to 1. `far`: how far off it is (m). */
    update(dt: number, g: Generator | null, gas: (V & { yaw: number }) | null, hear: number, far: number) {
      if (far < SHADED !== shaded) { shaded = far < SHADED; object.traverse((o) => { if (o instanceof Mesh) o.castShadow = shaded; }); }
      set.visible = !!g && !g.held; tank.visible = line.visible = !!g?.propane && g.left > 0; can.visible = gas !== null; if (gas) { can.position.set(gas.x, gas.y, gas.z); can.rotation.y = gas.yaw; }
      t += dt; tug = Math.max(0, tug - dt * 2.5); if (g && set.visible) { set.position.set(g.x, g.y, g.z); set.rotation.set(0, g.yaw, 0); body.rotation.z = 0.05 * tug * Math.sin(tug * 9) + (g.on ? 0.0035 * Math.sin(t * 88) : 0); }
      const on = !!g?.on && set.visible; glow.emissive.copy(on ? lit : dark); glow.emissiveIntensity = on ? 4 : 0;
      if (on && !hum && navigator.userActivation?.hasBeenActive) hum = start({ ...g! }); if (hum && on) from?.move({ x: g!.x, y: g!.y + 0.3, z: g!.z }); if (hum) hum.out.gain.setTargetAtTime(on ? 0.16 * hear : 0, hum.c.currentTime, 0.08);
    },
    /** In view while the shaders are made. */
    warm(at: V | null) { set.visible = can.visible = !!at; if (at) tank.visible = line.visible = true; if (at) { set.position.set(at.x, at.y, at.z); can.position.set(at.x + 0.6, at.y, at.z); } },
  };
}
