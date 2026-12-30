import { AdditiveBlending, BoxGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, Sprite, SpriteMaterial, SRGBColorSpace } from 'three/webgpu';
import type { Gate } from '../world/places';

/** A roadside marker at the exit, far enough off the pavement to leave both lanes open. */
export function roadBeacon(gate: Gate, ground: (x: number, z: number) => number) {
  const group = new Group();
  const dx = gate.arrive.x - gate.x, dz = gate.arrive.z - gate.z, length = Math.hypot(dx, dz);
  const x = gate.x + (dx * 27 - dz * 9) / length, z = gate.z + (dz * 27 + dx * 9) / length;
  group.position.set(x, ground(x, z), z);
  const post = new Mesh(new BoxGeometry(0.13, 2.5, 0.13), new MeshStandardMaterial({ color: 0x55584c, roughness: 0.85 }));
  post.position.y = 1.25;
  const housing = new Mesh(new BoxGeometry(0.34, 0.22, 0.34), new MeshStandardMaterial({ color: 0x654126, emissive: 0xd98628, emissiveIntensity: 1.15 }));
  housing.position.y = 2.5;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const ink = canvas.getContext('2d');
  if (ink) {
    const light = ink.createRadialGradient(64, 64, 0, 64, 64, 64);
    // Falls off like real glare: bright in the middle, then a long way down to nothing.
    for (const [at, a] of [[0, 1], [0.05, 0.8], [0.12, 0.36], [0.24, 0.13], [0.42, 0.045], [0.7, 0.012], [1, 0]]) light.addColorStop(at, `rgba(255, ${Math.round(150 + 80 * a)}, ${Math.round(60 + 110 * a)}, ${a})`);
    ink.fillStyle = light; ink.fillRect(0, 0, 128, 128);
  }
  const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace;
  const light = new Sprite(new SpriteMaterial({ map, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
  light.position.y = 2.58; light.scale.set(3.6, 3.6, 1);
  group.add(post, housing, light);
  return { object: group, /** The glow stays small, however far your eyes have opened for the dark. */ see(exposure: number) { light.material.opacity = Math.min(1, 1.6 / exposure); } };
}
