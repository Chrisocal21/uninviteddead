/** Living eyes, for a body whose head has them: they blink, never stay quite still, and can rest on something. Numbers only: `Figure` turns the bones. */
export type Gaze = { /** To their own left, and up, out from the face (rad). */ yaw: number; pitch: number; /** 0 open, 1 shut. */ shut: number };
/** How far eyes turn in a head (rad), and how long a blink takes to close and to open again (s). */
export const EYES = { yaw: 0.48, pitch: 0.28, close: 0.07, open: 0.14 };
/** How much of the way to something the head goes; the eyes do the rest. */
export const HEAD = { yaw: 0.7, most: 0.95, pitch: 0.55, up: 0.35, /** Further round than this they do not look (rad). */ behind: 1.7 };
const within = (v: number, most: number) => Math.min(most, Math.max(-most, v));

export class Eyes {
  readonly gaze: Gaze = { yaw: 0, pitch: 0, shut: 0 };
  private wait: number; private blink: number | null = null; private hold = 0; private off = { yaw: 0, pitch: 0 };
  constructor(private random: () => number = Math.random) { this.wait = 1 + 3 * random(); }

  /** `at`: what they look at, out from the face, or null for nothing in particular. */
  update(dt: number, at: { yaw: number; pitch: number } | null, asleep = false): Gaze {
    const { gaze, random } = this;
    if (asleep) { gaze.shut = Math.min(1, gaze.shut + dt / 0.4); this.blink = EYES.close; return gaze; } // waking up ends like a blink
    if (this.blink === null) { this.wait -= dt; if (this.wait <= 0) this.blink = 0; }
    if (this.blink !== null) {
      this.blink += dt;
      const { close, open } = EYES, t = this.blink;
      if (t >= close + open) { this.blink = null; gaze.shut = 0; this.wait = random() < 0.14 ? 0.12 : 2.2 + 3.8 * random(); } else gaze.shut = t < close ? Math.max(gaze.shut, t / close) : 1 - (t - close) / open;
    }
    // small quick jumps, wider when there is nothing to look at
    this.hold -= dt;
    if (this.hold <= 0) { const far = at ? 0.025 : 0.13; this.hold = 0.4 + 1.9 * random(); this.off = { yaw: far * (2 * random() - 1), pitch: far * 0.45 * (2 * random() - 1) }; }
    const k = 1 - Math.exp(-dt * 32);
    gaze.yaw += (within((at?.yaw ?? 0) + this.off.yaw, EYES.yaw) - gaze.yaw) * k; gaze.pitch += (within((at?.pitch ?? 0) + this.off.pitch, EYES.pitch) - gaze.pitch) * k;
    return gaze;
  }
}

/** From the way a body faces to something: how far the head turns, or null if it is behind them. */
export function toward(yaw: number, from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }): { yaw: number; pitch: number } | null {
  const dx = to.x - from.x, dz = to.z - from.z, a = Math.atan2(-dx, -dz) - yaw, off = Math.atan2(Math.sin(a), Math.cos(a));
  return Math.abs(off) > HEAD.behind ? null : { yaw: off, pitch: Math.atan2(to.y - from.y, Math.max(0.2, Math.hypot(dx, dz))) };
}
