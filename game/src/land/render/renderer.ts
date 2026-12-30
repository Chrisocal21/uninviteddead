import { NeutralToneMapping, PCFShadowMap, WebGPURenderer } from 'three/webgpu';
import { QUALITY, type Tier } from './quality';
import { once, watchThings, type GroupBuilder } from './refresh';
import { shareShaders, type Builder } from './share';

export type Backend = 'webgpu' | 'webgl2';

/** WebGPU when the browser has it, WebGL 2 otherwise (three.js falls back by itself). */
export async function createRenderer(canvas: HTMLCanvasElement, tier: Tier): Promise<{ renderer: WebGPURenderer; backend: Backend }> {
  // An opaque canvas, so the page never shows through the frame. `antialias` stays on (harmless): the picture's MSAA comes
  // from the post pipeline's scene pass (post.ts), and direct renders (the shadow warm-up, impostor bakes) keep it.
  const renderer = new WebGPURenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY[tier].pixelRatio));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  // Neutral, not AgX: AgX greyed the valley's greens and blues and, with the haze on top, washed the middle distance out to
  // a pale blue-grey. The lighting table's exposures are tuned for Neutral (the sky sets the exposure each frame).
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap; // what three r186 draws when asked for the soft one, without its warning
  watchThings();
  renderer.debug.onNodeBuilderCreated = (builder, of) => { shareShaders(builder as unknown as Builder, of as Parameters<typeof shareShaders>[1]); once(builder as unknown as GroupBuilder, of as Parameters<typeof once>[1]); };
  await renderer.init();
  const backend: Backend = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'webgpu' : 'webgl2';
  return { renderer, backend };
}
