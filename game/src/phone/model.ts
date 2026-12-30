/** The phone as a thing: glass in a worn rubber case, a camera on its back. Metres, standing up, the glass towards you. In your own hands the page with its screen lies over the glass. */
import { Color, ExtrudeGeometry, Group, Mesh, MeshStandardNodeMaterial, Shape, ShapeGeometry, CylinderGeometry, type BufferGeometry } from 'three/webgpu';
import { BODY } from './rules';

const plate = (w: number, h: number, r: number) => {
  const s = new Shape(), x = w / 2, y = h / 2, q = Math.PI / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -q, 0, false); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, q, false); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, q, 2 * q, false); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, 2 * q, 3 * q, false);
  return s;
};
const steel = (color: string, rough: number, metal = 0, glow = 0) => { const m = new MeshStandardNodeMaterial({ color: new Color(color).multiplyScalar(0.42), roughness: rough, metalness: metal }); if (glow) { m.emissive = new Color('#5f86a8'); m.emissiveIntensity = glow; } return m; };
export function phoneModel(): Group {
  const { tall, wide, deep, rim, round } = BODY, soft = 0.0022, g = new Group(), rubber = steel('#2b2e2a', 0.85), lens = steel('#0b0d10', 0.15);
  const add = (shape: BufferGeometry, m: MeshStandardNodeMaterial, x = 0, y = 0, z = 0) => { const o = new Mesh(shape, m); o.position.set(x, y, z); g.add(o); return o; };
  add(new ExtrudeGeometry(plate(wide - 2 * soft, tall - 2 * soft, round - soft), { depth: deep - 2 * soft, bevelThickness: soft, bevelSize: soft, bevelSegments: 4, curveSegments: 10 }), rubber, 0, 0, -deep / 2 + soft);
  add(new ShapeGeometry(plate(wide - 2 * rim, tall - 2 * rim, round - rim), 10), steel('#0a0c0e', 0.2, 0, 0.55), 0, 0, deep / 2 + 0.0002);
  add(new ExtrudeGeometry(plate(0.026, 0.028, 0.006), { depth: 0.0008, bevelThickness: 0.0004, bevelSize: 0.0004, bevelSegments: 2, curveSegments: 8 }), lens, 0.018, tall / 2 - 0.024, -deep / 2 - 0.0009);
  for (const y of [0.006, -0.006]) add(new CylinderGeometry(0.0046, 0.0046, 0.0008, 20).rotateX(Math.PI / 2), steel('#4a5058', 0.25, 0.5), 0.018, tall / 2 - 0.024 + y, -deep / 2 - 0.0016);
  return g;
}
