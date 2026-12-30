/** Which house somebody is in. The dead ask for themselves and for you on every frame, so it is worked out again only once somebody has moved, or after a moment: a wall may have come down. */
export const MOVED = 0.25, MOMENT = 0.2;
type Spot = { x: number; y: number; z: number };
export function remembered<H>(house: (p: Spot) => H) {
  const known = new WeakMap<object, Spot & { till: number; house: H }>(); let now = 0;
  return {
    tick(dt: number) { now += dt; },
    /** `who`: whose place this is. `up`: how far over their feet to ask (m). */
    of(who: object & Spot, up = 0.5): H {
      const k = known.get(who); if (k && now < k.till && Math.abs(k.x - who.x) < MOVED && Math.abs(k.z - who.z) < MOVED && Math.abs(k.y - who.y) < MOVED) return k.house;
      const got = house({ x: who.x, y: who.y + up, z: who.z }); known.set(who, { x: who.x, y: who.y, z: who.z, till: now + MOMENT, house: got }); return got;
    },
  };
}
