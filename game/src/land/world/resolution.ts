/** Frames in the median window; above `SLOW` ms it steps down, below `FAST` ms for `RECOVER` frames in a row it steps up. */
const WINDOW = 60, SLOW = 17.5, FAST = 14, RECOVER = 120;
const DOWN = 0.92, UP = 1.04, HOLD_MS = 500;
/** Fewer pixels only help a frame that waits on the graphics chip: at least this long (ms) after the processor has finished. */
const WAITS = 5;

/**
 * Dynamic resolution: fed each frame's milliseconds, it lowers the render scale in heavy views to hold 60 fps and creeps back
 * to full resolution when frames are light again. It reads the median of the last 60 frames (so a hitch does not count),
 * steps down only while frames wait on the graphics chip (a busy processor is no quicker for a blurry picture), steps by ×0.92 down (to `min`) or ×1.04 up (to 1), and changes at most once every 0.5 s of frames.
 */
export class ResolutionScaler {
  /** The render scale now, `min`..1 (multiply the base pixel ratio by it). */
  scale = 1;
  private frames: number[] = [];
  private waits: number[] = [];
  private fastRun = 0; // frames in a row with a fast median
  private sinceChange = 0; // ms of frames since the last change

  constructor(readonly min: number) {}

  /** One frame's milliseconds in, and how many of them were spent waiting on the graphics chip alone; the scale to draw at out. */
  push(frameMs: number, waitMs = frameMs): number {
    this.frames.push(frameMs);
    this.waits.push(waitMs);
    if (this.frames.length > WINDOW) { this.frames.shift(); this.waits.shift(); }
    this.sinceChange += frameMs;
    const middle = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1], median = middle(this.frames);
    this.fastRun = median < FAST ? this.fastRun + 1 : 0;
    if (this.sinceChange < HOLD_MS) return this.scale;
    if (this.frames.length === WINDOW && median > SLOW && this.scale > this.min && middle(this.waits) > WAITS) this.set(Math.max(this.min, this.scale * DOWN));
    else if (this.fastRun >= RECOVER && this.scale < 1) this.set(Math.min(1, this.scale * UP));
    return this.scale;
  }

  private set(scale: number) {
    this.scale = scale;
    this.sinceChange = 0;
    this.fastRun = 0;
  }
}
