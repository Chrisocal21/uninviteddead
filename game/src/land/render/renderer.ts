import { NeutralToneMapping, PCFShadowMap, WebGPURenderer } from 'three/webgpu';
import { QUALITY, type Tier } from './quality';
import { once, watchThings, type GroupBuilder } from './refresh';
import { tellWhenSent } from './handed';
import { writeOnce } from './same';
import { shareShaders, type Builder } from './share';

export type Backend = 'webgpu' | 'webgl2';

/** Whether what this renderer draws into a picture lies with its bottom row first (WebGL 2) and not its top row (WebGPU). It matters when pictures are copied or read. */
export const bottomUp = (renderer: { backend: unknown }) => !(renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend;

/** WebGPU when the browser has it, WebGL 2 otherwise (three.js falls back by itself), or when it is asked for (`older`). */
export async function createRenderer(canvas: HTMLCanvasElement, tier: Tier, older = false): Promise<{ renderer: WebGPURenderer; backend: Backend }> {
  // An opaque canvas, so the page never shows through the frame. `antialias` stays on (harmless): the picture's MSAA comes
  // from the post pipeline's scene pass (post.ts), and direct renders (the shadow warm-up, impostor bakes) keep it.
  const renderer = new WebGPURenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', forceWebGL: older });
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
  writeOnce(renderer); tellWhenSent(renderer);
  return { renderer, backend: bottomUp(renderer) ? 'webgl2' : 'webgpu' };
}
