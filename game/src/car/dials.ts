/** The three dials on the dash, from the driver's left: how fast, how hard the engine turns, and how warm it is. Pure rules. */

/** Where a needle points at nothing and at full (radians, up from the driver's left). The marks on the dash go from one to the other. */
export const SWEEP = { from: -0.65, to: 3.19 };
/** What each shows at full: speed (m/s, 80 mph) and revs. The engine settles at half warm. How quickly each needle follows (per second). */
const FULL = { speed: 35.8, rpm: 6000 }, WARM = 0.5, QUICK = [9, 12, 0.12] as const, /** Without word for this long the engine is off (s). */ QUIET = 0.25;
const share = (v: number) => (v > 0 ? Math.min(1, v) : 0);

export class Dials {
  /** 0 to 1 round each. */ readonly at = [0, 0, 0]; private to = [0, 0, 0]; private quiet = 0;
  /** Each frame with somebody at the wheel. `on`: the engine runs. */
  tell(speed: number, rpm: number, on: boolean): void { this.to = [share(Math.abs(speed) / FULL.speed), on ? share(rpm / FULL.rpm) : 0, on ? WARM : 0]; this.quiet = 0; }
  /** They swing after it, and sink back once nobody drives. */
  update(dt: number): readonly number[] {
    if ((this.quiet += dt) > QUIET) this.to = [0, 0, 0];
    for (let i = 0; i < 3; i++) this.at[i] += (this.to[i] - this.at[i]) * (1 - Math.exp(-dt * QUICK[i]));
    return this.at;
  }
}
export const pointsAt = (k: number) => SWEEP.from + (SWEEP.to - SWEEP.from) * share(k);
