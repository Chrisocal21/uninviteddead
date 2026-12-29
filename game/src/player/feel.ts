/** Metres a step covers at a run. */
export const RUN_STEP = 2.1;
/** How moving feels: you get going and stop over a moment, your head moves with your steps, and running widens the view. */
export class Feel {
  forward = 0; strafe = 0;
  /** How far the eyes are moved (m), and how much wider the view is (degrees). */
  up = 0; side = 0; wide = 0;
  /** How far the view is turned and tipped off where you point it (radians): recoil, an unsteady aim, leaning, climbing. */
  pitch = 0; yaw = 0; roll = 0;
  /** 0 to 1: how much the last shots still shake the gun. */
  heat = 0;
  /** How far a swing turns the view with it: up, across, tipped (radians). */ readonly swing: [number, number, number] = [0, 0, 0];
  private kickUp = 0; private kickSide = 0; private kickRoll = 0; private rolled = 0; private time = 0;
  private stride = 0; private sway = 0; private dip = 0; private fall = 0;

  /** Ease towards what the keys ask for. */
  wish(dt: number, forward: number, strafe: number) {
    const n = Math.max(1, Math.hypot(forward, strafe)), ease = (v: number, to: number) => { const k = 1 - Math.exp(-dt * (to === 0 ? 14 : 9)), next = v + (to - v) * k; return Math.abs(next) < 0.02 && to === 0 ? 0 : next; };
    this.forward = ease(this.forward, forward / n);
    this.strafe = ease(this.strafe, strafe / n);
  }

  /** A shot: the part of its kick that settles again. */
  kick(up: number, side: number) { this.kickUp += up; this.kickSide += side; this.heat = Math.min(1, this.heat + 0.35); }
  /** What you swung met something, or something met you: a jolt that settles. It does not spoil your aim. */
  jolt(up: number, side: number, roll: number) { this.kickUp += up; this.kickSide += side; this.kickRoll += roll; }
  /** `steady`: 0 to 1, how still you can hold it. */
  aim(dt: number, aim: number, steady: number, speed: number, lean: number, strafe: number, climbing: number | null) {
    this.time += dt;
    const back = Math.exp(-dt * 7), t = this.time, loose = aim * 0.0026 * (1 - 0.8 * steady) * (1 + speed * 0.5);
    this.kickUp *= back; this.kickSide *= back; this.kickRoll *= back; this.heat = Math.max(0, this.heat - dt * 1.6);
    this.pitch = this.kickUp + this.swing[0] + loose * (Math.sin(t * 1.7) + 0.4 * Math.sin(t * 3.1)) - 0.14 * Math.sin((climbing ?? 0) * Math.PI);
    this.yaw = this.kickSide + this.swing[1] + loose * (Math.sin(t * 1.1 + 1) + 0.4 * Math.sin(t * 2.7));
    this.rolled += (-0.15 * lean - 0.012 * strafe * Math.min(1, speed / 4) + 0.05 * Math.sin((climbing ?? 0) * Math.PI) - this.rolled) * (1 - Math.exp(-dt * 12));
    this.roll = this.rolled + this.kickRoll + this.swing[2];
  }

  /** After the body has moved: `speed` in m/s, `y` the height of the feet. */
  update(dt: number, speed: number, grounded: boolean, running: boolean, y: number) {
    if (!grounded) this.fall = Math.max(this.fall, y);
    else if (this.fall) { this.dip = Math.min(0.28, Math.max(0, this.fall - y) * 0.09); this.fall = 0; }
    this.dip *= Math.exp(-dt * 9);
    const going = grounded ? Math.min(1, speed / 4) : 0;
    this.sway += (going - this.sway) * (1 - Math.exp(-dt * 8));
    this.stride += (speed * dt * Math.PI) / (running ? RUN_STEP : 0.85); // one step per that many metres
    this.up = Math.abs(Math.sin(this.stride)) * (running ? 0.055 : 0.032) * this.sway - this.dip;
    this.side = Math.sin(this.stride) * (running ? 0.03 : 0.018) * this.sway;
    this.wide += ((running && speed > 3 ? 7 : 0) - this.wide) * (1 - Math.exp(-dt * 6));
  }
}
