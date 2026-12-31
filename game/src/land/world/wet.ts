/** Rain on the ground and on the town: how wet it is, and how much of it stands in puddles (0 to 1). One value for every material, so all of it gets wet and dries together. At 0 nothing is worked out. */
import { Color } from 'three/webgpu';
import { float, mix, pow, uniform } from 'three/tsl';
import type { Node } from 'three/webgpu';
export const rained = uniform(0), pooled = uniform(0);
/** The sky that wet ground mirrors, low over the land and straight up. The game's own reflections are kept to a quarter of the real sky by day, too little for a puddle. */
export const skyLow = uniform(new Color(0)), skyHigh = uniform(new Color(0));
/** What a wet place throws back. `face`: how straight you look at it (0 along it, 1 down on it). Along the street you see the sky in it, at your feet hardly anything. */
export const mirror = (face: Node<'float'>, how: Node<'float'>): Node<'vec3'> => mix(skyLow as unknown as Node<'vec3'>, skyHigh as unknown as Node<'vec3'>, face.clamp(0, 1)).mul(pow(float(1).sub(face.clamp(0, 1)), float(5)).mul(0.98).add(0.02)).mul(how) as Node<'vec3'>;
