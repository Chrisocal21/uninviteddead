/** Draws the rain round you, dry under every roof, with our ground, our roofs, our light and our limit on what it may cost. The drops close by, the splashes and the rings are AllWeatherJS (`src/vendor/allweather`), the many others are `shower.ts`. Loaded the first time it rains. */
import { Color, type Camera, type HemisphereLight, type Mesh, type MeshBasicMaterial, type Object3D } from 'three';
import { createPrecipitation, type Precipitation } from '../vendor/allweather/precipitation';
import type { Cover } from './cover';
import { Keeper, MORE, Rain, type Look } from './rain';
import { createShower } from './shower';

/** Where the library's drops are: close round you, where you see them one by one (m). */
const NEAR = { radius: 6, above: 5, below: 4 };
/** Chris (Dec 31, 2026): "so it's not like a long streak". Seen through an eye and not drawn as lines: sharp a few steps away, a faint smear right in front of your nose, and soft at both ends. Pixels where it says so, the rest in meters. */
const EYE = { focus: 5, aperture: 0.011, maxRadius: 7 };
/** Right in front of you a drop is drawn shorter than further away: there it would be a line across the picture. */
const CLOSE = 0.5;
/** The splash of a drop is drawn for a wide view: from eye height it looked like a little hand. */
const SOFT: Record<string, number> = { splash: 0.8, ring: 0.6 };
export type Quality = 'low' | 'medium' | 'high';

export function createRain(o: { scene: Object3D; tier: Quality; groundAt: (x: number, z: number) => number; cover: Cover; /** The light of the sky. */ sky: () => HemisphereLight | null; wind: () => { dirX: number; dirZ: number; strength: number } }) {
  const rain = new Rain(), keeper = new Keeper(); let look: Look | null = null, drawn: Precipitation | null = null, made: Look | null = null, time = 0, cost = 0, held: number | null = null; const shower = createShower(o.cover.roofAt), tint = new Color(); o.scene.add(shower.object);
  const drop = () => { drawn?.dispose(); drawn = made = null; };
  return {
    rain, keeper,
    /** Null: it stops. */
    set(to: Look | null) { look = to; },
    /** For pictures on a slow computer: this much of it, whatever it costs. Null: as usual. */
    hold(share: number | null) { held = share; },
    /** Milliseconds a frame that the rain takes, without what the graphics chip does. */
    get cost() { return cost; }, get drops() { return (drawn?.stats.rain ?? 0) + shower.drops; }, get kept() { return drawn?.stats.intercepted ?? 0; }, get draws() { return drawn?.stats.draws ?? 0; },
    update(camera: Camera, dt: number, real = dt) {
      rain.update(dt, look?.rain ?? 0); keeper.frame(real, rain.falls > 0);
      const { x, z } = camera.position; const busy = (!!look || rain.falls > 0) && o.cover.ready(x, z, 24);
      if (!rain.falls) { if (drawn) drop(); shower.object.visible = false; cost = 0; return; } if (busy && !drawn) return; // the roofs first, a piece of them a frame
      const t0 = performance.now();
      if (look && look !== made) { drop(); made = look; drawn = createPrecipitation({ scene: o.scene, quality: o.tier, seed: 1231, groundAt: o.groundAt, roofAt: o.cover.roofAt, rainDensity: Math.min(6, look.rain * MORE[o.tier]), exposure: look.long * CLOSE, volume: NEAR, dropDiameters: look.fine }); for (const m of drawn.group.children) { const s = SOFT[m.name.replace('Precipitation ', '')]; if (s) ((m as Mesh).material as MeshBasicMaterial).opacity = s; } }
      if (!drawn || !made) return;
      const l = o.sky(), k = l ? (l.intensity / Math.PI) * made.bright : 1; for (const m of drawn.group.children) { const c = ((m as Mesh).material as MeshBasicMaterial).color; if (l) c.copy(l.color).multiplyScalar(k); else c.setScalar(k); }
      const w = o.wind(), hard = made.wind * w.strength; time += dt;
      drawn.update(camera, { time, rain: rain.falls * (held ?? keeper.share), snow: 0, wetness: 0.25 + 0.75 * rain.wet, windX: w.dirX * hard, windZ: w.dirZ * hard, wind: w.strength, season: 'summer' }, dt, { ...EYE, height: innerHeight, exposure: made.long * CLOSE });
      shower.update(camera, look, rain.falls * (held ?? keeper.share), dt, { x: w.dirX * hard * 0.6, z: w.dirZ * hard * 0.6 }, l ? tint.copy(l.color).multiplyScalar(k) : tint.setScalar(k), innerHeight);
      cost += (performance.now() - t0 - cost) * 0.05;
    },
    dispose() { drop(); shower.dispose(); },
  };
}
export type RainView = ReturnType<typeof createRain>;
