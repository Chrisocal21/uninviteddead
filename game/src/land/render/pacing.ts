import { ResolutionScaler } from '../world/resolution';

/** The part of the renderer pacing touches. */
export type PixelRatioTarget = { getPixelRatio(): number; setPixelRatio(ratio: number): void };

export type PacingOptions = {
  renderer: PixelRatioTarget;
  /** The dynamic resolution floor (the tier's `minScale`). */
  min: number;
  /** Resolves when the GPU has finished the work submitted so far, or null if there is no way to know. */
  done: (() => Promise<unknown>) | null;
  now?: () => number;
};

/** The renderer's "GPU finished" signal, or null when there is none. */
export function gpuDone(renderer: { backend: unknown }): (() => Promise<unknown>) | null {
  const { device, gl } = renderer.backend as { device?: GPUDevice; gl?: WebGL2RenderingContext };
  return device ? () => device.queue.onSubmittedWorkDone() : gl?.fenceSync ? () => fenced(gl) : null;
}
/** WebGL 2 tells nobody by itself: a fence goes in behind the frame's work, and we look every few ms whether it has been reached. */
function fenced(gl: WebGL2RenderingContext): Promise<void> {
  return new Promise((ok, no) => {
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) return no(new Error('no fence'));
    gl.flush();
    const look = () => {
      const is = gl.clientWaitSync(fence, 0, 0);
      if (is === gl.TIMEOUT_EXPIRED) return void setTimeout(look, 1);
      gl.deleteSync(fence);
      if (is === gl.WAIT_FAILED) no(new Error('the fence was lost')); else ok();
    };
    setTimeout(look, 1);
  });
}

/**
 * Dynamic resolution, fed by the live loop's real frames only. While somebody measures (`measure`, used by `src/tune`), the
 * picture is held at full resolution (a lowered one would flatter the frame rate) and the scaler sits out.
 * The scale only ever changes the pixel ratio, and `resize` only the CSS size, so the two never undo each other.
 *
 * What a frame cost: the shorter of its interval and its working time (from its start to the GPU finishing it).
 * The interval alone is capped by the screen (on a 60 Hz screen it never drops below 16.7 ms, so the scaler could never see
 * a light frame and come back to full resolution, and Auto could not tell a fast computer from a capped screen); the working
 * time alone counts the GPU's queue of earlier frames when frames overlap (it read 21 ms at 85 fps).
 */
export function pacing(o: PacingOptions) {
  const now = o.now ?? (() => performance.now());
  const base = o.renderer.getPixelRatio();
  let scaler = new ResolutionScaler(o.min), applied = 1;
  let taker: ((dt: number, cost: number) => void) | null = null; // who gets the frames while they are measured
  let generation = 0; // a reset drops the frames still waiting on the GPU
  const recent: number[] = []; // the last second or two of frame costs (for the dev hook)
  const apply = () => {
    if (scaler.scale === applied) return;
    applied = scaler.scale;
    o.renderer.setPixelRatio(base * applied);
  };
  /** One frame's interval `dt` (s), cost and wait on the graphics chip (ms): to whoever measures, then to the scaler. */
  const feed = (dt: number, costMs: number, waitMs = costMs) => {
    if (taker) return taker(dt, costMs / 1000);
    scaler.push(costMs, waitMs);
    apply();
    recent.push(costMs);
    if (recent.length > 120) recent.shift();
  };
  let warned = false, finished = 0; // when the chip was last done (ms)
  /** Back to full resolution with a fresh history. */
  const reset = () => {
    generation++;
    scaler = new ResolutionScaler(o.min);
    apply();
  };
  return {
    base,
    get scale() {
      return applied;
    },
    /** One live frame, just after its render: `dt` its interval (s), `t0` when its work began (ms, `now`'s clock). */
    frame(dt: number, t0: number) {
      if (!(dt > 0)) return;
      // without a GPU-done signal it feeds the raw interval: on a screen that caps the frame rate (16.7 ms at 60 Hz) the
      // frames never read as light, so once lowered the resolution only comes back on faster screens.
      if (!o.done) return feed(dt, dt * 1000);
      const g = generation, handed = now();
      void o.done().then(() => {
        const t = now(), wait = t - Math.max(handed, finished); // not the time it spent on the frame before
        finished = t;
        if (g === generation) feed(dt, Math.min(dt * 1000, t - t0), wait);
      }, (e) => {
        if (!warned) console.warn('pacing: the GPU-done signal failed; frames go unmeasured', e);
        warned = true;
      });
    },
    feed,
    reset,
    /** Hold full resolution and hand every frame's interval and cost (s) over, or go back to normal with null. */
    measure(to: ((dt: number, cost: number) => void) | null) {
      if (!!to !== !!taker) reset();
      taker = to;
    },
    /** Median cost (ms) of the last frames the scaler saw. */
    get workMs() {
      return recent.length ? [...recent].sort((a, b) => a - b)[recent.length >> 1] : NaN;
    },
  };
}
export type Pacing = ReturnType<typeof pacing>;
