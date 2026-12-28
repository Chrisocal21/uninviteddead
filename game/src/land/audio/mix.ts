/** The soundscape's mix: how loud each ambient layer is for a listener, from place, time of day and wind (pure). */
import type { Vec3 } from '../util/vec';

export type Layer = 'birds' | 'night';
export const LAYERS: readonly Layer[] = ['birds', 'night'];

/**
 * Where the listener (the camera) is and what is around it: the hour and the sun's elevation (degrees), the wind's gust (0..1)
 * and strength (0..1) there, metres above the ground (or water), metres to the lake and the river, the river's slope there,
 * and the mean forest weight around (0..1).
 */
export type Listener = {
  pos: Vec3; hour: number; sunElevation: number; gust: number; strength: number;
  heightAboveGround: number; lakeDistance: number; riverDistance: number; riverSlope: number; forestAround: number;
};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** GLSL's smoothstep; works with the edges reversed (`e0 > e1` falls from 1 to 0). */
export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/** Each layer's gain, 0..1. Birds from sunrise to sunset, a little quieter through the heat of the day, and crickets once it is dark. */
export function mixAt(l: Listener): Record<Layer, number> {
  const { sunElevation: sun, forestAround: forest } = l;
  return { birds: smoothstep(-4, 6, sun) * (0.6 + 0.4 * forest) * (1 - 0.35 * smoothstep(25, 50, sun)), night: smoothstep(-2, -10, sun) };
}
/** An owl calls in the last of the dark and at first light (hours). */
export const OWLS = [4, 6.5] as const;
