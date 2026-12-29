/** Draws the bags you dropped: a full canvas backpack, lying on its back where you fell. Built here. */
import { BoxGeometry, CapsuleGeometry, Color, Group, Mesh, MeshStandardNodeMaterial, TorusGeometry, type BufferGeometry } from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Bag } from '../life/level';

export function createBags() {
  const object = new Group(), drawn = new Map<Bag, Group>(); object.name = 'bags';
  const cloth = (c: string, rough = 0.95) => new MeshStandardNodeMaterial({ color: new Color(c), roughness: rough }), canvas = cloth('#5d5a3c'), dark = cloth('#3b3a29'), leather = cloth('#5a3a22', 0.7), wool = cloth('#7a2f26'), brass = new MeshStandardNodeMaterial({ color: '#8f7a45', roughness: 0.45, metalness: 0.5 });
  const make = () => {
    const g = new Group(), put = (geo: BufferGeometry, m: MeshStandardNodeMaterial, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const k = new Mesh(geo, m); k.position.set(x, y, z); k.rotation.set(rx, ry, rz); k.castShadow = k.receiveShadow = true; g.add(k); };
    put(new RoundedBoxGeometry(0.36, 0.24, 0.5, 4, 0.1), canvas, 0, 0.12, 0); put(new RoundedBoxGeometry(0.38, 0.12, 0.24, 4, 0.055), dark, 0, 0.2, -0.17, 0.12);
    put(new RoundedBoxGeometry(0.24, 0.09, 0.2, 3, 0.04), canvas, 0, 0.245, 0.09); put(new RoundedBoxGeometry(0.25, 0.03, 0.1, 2, 0.014), dark, 0, 0.285, 0.03);
    for (const s of [-1, 1]) { put(new RoundedBoxGeometry(0.09, 0.14, 0.22, 3, 0.04), dark, s * 0.2, 0.1, 0.08); put(new BoxGeometry(0.03, 0.008, 0.26), leather, s * 0.09, 0.262, -0.06, 0.1); put(new BoxGeometry(0.036, 0.012, 0.03), brass, s * 0.09, 0.278, 0.0); put(new TorusGeometry(0.17, 0.014, 6, 18, Math.PI * 1.1), leather, s * 0.2, 0.04, 0.02, Math.PI / 2 - 0.2, 0, s * 1.5); }
    put(new CapsuleGeometry(0.065, 0.3, 6, 14), wool, 0, 0.16, -0.31, 0, 0, Math.PI / 2); for (const s of [-1, 1]) put(new TorusGeometry(0.067, 0.008, 6, 16), leather, s * 0.1, 0.16, -0.31, 0, Math.PI / 2);
    return g;
  };
  return {
    object,
    /** Draws these, and takes away the rest. */
    show(bags: Bag[]) {
      for (const [b, m] of drawn) if (!bags.includes(b)) { object.remove(m); drawn.delete(b); }
      for (const b of bags) if (!drawn.has(b)) { const m = make(); m.position.set(b.x, b.y, b.z); m.rotation.y = b.x * 3.7 + b.z; object.add(m); drawn.set(b, m); }
    },
    /** One in view while the shaders are made. */
    warm: (() => { let one: Group | null = null; return (at: { x: number; y: number; z: number } | null) => { if (one) object.remove(one); one = null; if (at) { one = make(); one.position.set(at.x, at.y, at.z); object.add(one); } }; })(),
  };
}
