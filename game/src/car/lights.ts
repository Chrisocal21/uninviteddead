/** The El Cajon's lights. Pure rules, no drawing. It has two headlights, but one lamp in the middle does for both. */
import { softer } from '../player/torch';

/** In the truck's own space (m, +z is ahead). The lamp is just beyond the bumper, so it does not light the hood. */
export const NOSE = { x: 0, y: 0.85, z: 2.95 }, HEADS = { x: [-0.788, -0.586, 0.586, 0.788], y: 0.791, z: 2.7 }, TAILS = { x: [-0.84, 0.84], y: 0.74, z: -2.715 };
/** How bright, how far it reaches (m), half how wide (radians), and how far down it points (a slope: a little up, so the road at the bumper is not white). */
export const HEAD = { bright: 210, far: 120, wide: 0.6, dip: -0.03 };
/** How bright the back lamps are: just on, and with your foot on the brake. */
const REAR = 0.1, STOP = 0.35;

export class Lights {
  /** What you asked for, or null while they look after themselves. */
  private asked: boolean | null = null;
  /** On by themselves in the dark, until you say. Nothing without the engine. */
  lit(engine: boolean, dark: boolean) { return engine && (this.asked ?? dark); }
  flick(dark: boolean) { this.asked = !(this.asked ?? dark); return this.asked; }
  /** A new truck, or the same one again: they look after themselves. */
  reset() { this.asked = null; }
}
/** How bright the back lamps are. */
export const tailAt = (lit: boolean, braking: boolean) => (braking ? STOP : lit ? REAR : 0);
/** How bright the headlights are with something this far in front (m). A wall right ahead is still bright, but not white. */
export const headAt = (gap: number) => HEAD.bright * Math.max(0.05, softer(gap));
