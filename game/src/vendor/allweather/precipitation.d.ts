import type { Camera, Group, Object3D } from 'three';
export type Falling = { time: number; rain: number; snow: number; wetness: number; windX: number; windZ: number; wind: number; season: 'summer' | 'spring' | 'autumn' | 'winter' };
/** How a camera sees the drops: sharp at `focus` (m), softer closer up and further off, the more the wider `aperture` (m). `height` and `maxRadius` in pixels, `exposure` in seconds. */
export type Optics = { height: number; focus: number; aperture: number; maxRadius: number; exposure: number };
export type Precipitation = {
  group: Group; stats: { rain: number; rings: number; splashes: number; draws: number; intercepted: number };
  update(camera: Camera, weather: Falling, dt: number, optics?: Optics): unknown; dispose(): void;
};
export function createPrecipitation(o: {
  scene: Object3D; quality?: 'low' | 'medium' | 'high'; seed?: number; groundAt?: (x: number, z: number) => number; roofAt?: (x: number, z: number) => number | null;
  volume?: { radius?: number; above?: number; below?: number }; exposure?: number; rainDensity?: number; snowDensity?: number; dropDiameters?: [number, number];
}): Precipitation;
