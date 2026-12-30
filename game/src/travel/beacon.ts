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
    light.addColorStop(0, '#ffedb8'); light.addColorStop(0.09, '#ffd180e8');
    light.addColorStop(0.27, '#ff9e4077'); light.addColorStop(1, '#ff862500');
    ink.fillStyle = light; ink.fillRect(0, 0, 128, 128);
  }
  const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace;
  const light = new Sprite(new SpriteMaterial({ map, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
  light.position.y = 2.58; light.scale.set(5.5, 5.5, 1);
  group.add(post, housing, light);
  return group;
}
