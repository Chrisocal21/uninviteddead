/** Textures painted on a canvas while loading, so there are no picture files. From Zombie Siege (`materials.ts` and `gearTextures.ts`). */
import { CanvasTexture, ClampToEdgeWrapping, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector2 } from 'three/webgpu';
import { mulberry32 } from '../land/util/rng';

type Painter = (context: CanvasRenderingContext2D, size: number, random: () => number) => void;
export function paintTexture(size: number, seed: number, paint: Painter): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d')!, size, mulberry32(seed));
  const t = new CanvasTexture(canvas);
  t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; t.colorSpace = SRGBColorSpace;
  return t;
}

let glove: Promise<MeshStandardMaterial> | null = null;
/** The leather of the work gloves, painted for the hand model by `tools/assets/glove.py`. Every hand wears the same one. */
export const gloveSkin = () => (glove ??= Promise.all(['color', 'bumps', 'shine'].map((n) => new TextureLoader().loadAsync(`${import.meta.env.BASE_URL}assets/hands/glove_${n}.webp`))).then(([map, normalMap, roughnessMap]) => {
  for (const t of [map, normalMap, roughnessMap]) { t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; } map.colorSpace = SRGBColorSpace;
  return new MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, metalness: 0, normalScale: new Vector2(1, 1) });
}));
export const gloveTexture = () => paintTexture(256, 1007, (g, size, random) => {
  g.fillStyle = '#d2d4d0'; g.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 3) for (let x = 0; x < size; x += 3) { g.fillStyle = `rgba(20,28,27,${0.04 + random() * 0.14})`; g.fillRect(x, y, 1.5, 2); }
});

/** A red and black checked wool sleeve: this is logging country. */
export const sleeveTexture = () => {
  const t = paintTexture(256, 912, (g, size, random) => {
    g.fillStyle = '#6d231d'; g.fillRect(0, 0, size, size);
    g.fillStyle = 'rgba(12,12,12,0.62)';
    for (const k of [0, 0.5]) { g.fillRect(k * size, 0, size / 4, size); g.fillRect(0, k * size, size, size / 4); }
    for (let i = 0; i < size; i += 3) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(i, 0, 1, size); g.fillRect(0, i, size, 1); }
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(230,210,190,${random() * 0.09})`; g.fillRect(random() * size, random() * size, 2, 1); }
  });
  t.repeat.set(2, 3);
  return t;
};

/** A soft round spot, for smoke. */
export const glowTexture = () => {
  const t = paintTexture(128, 1, (g, size) => {
    const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, size, size);
  });
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  return t;
};
