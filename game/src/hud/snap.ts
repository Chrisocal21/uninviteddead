/** Takes a picture of a small scene with the game's own renderer, once, for the HUD to show as a plain image. */
import { RenderTarget, SRGBColorSpace, type Camera, type Scene, type WebGPURenderer } from 'three/webgpu';

/** `w` in steps of 64, so the rows come back without gaps. */
export async function snap(renderer: WebGPURenderer, scene: Scene, shots: Camera[], w: number, h: number): Promise<ImageData[]> {
  const target = new RenderTarget(w, h, { samples: 4, colorSpace: SRGBColorSpace }), out: ImageData[] = [];
  const was = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
  try {
    for (const camera of shots) {
      renderer.setClearAlpha(0);
      renderer.setRenderTarget(target);
      try { renderer.render(scene, camera); } finally { renderer.setRenderTarget(was); renderer.setClearAlpha(alpha); }
      const px = await renderer.readRenderTargetPixelsAsync(target, 0, 0, w, h) as Uint8Array;
      out.push(new ImageData(new Uint8ClampedArray(px.buffer as ArrayBuffer, 0, w * h * 4), w, h));
    }
  } finally { target.dispose(); }
  return out;
}
