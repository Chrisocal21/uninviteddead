/** Lets go of a body where it stands. The same for zombies and players. */
import type { Vec } from '../gun/cast';
import type { Ground } from '../player/walker';
import { Ragdoll } from './ragdoll';
import type { Rig } from './rig';

/** The bones must be up to date. `v`: how it was moving (m/s). `fade`: see `Fall`. */
export function letGo(rig: Rig, feet: Vec, v: Vec, ground: Ground, fade: number): Ragdoll {
  const walls = ground.wallPush?.(feet.x, feet.z, 2.4, feet.y) != null; // most falls are nowhere near one
  return new Ragdoll(rig.parts(), v, {
    heightAt: (x, z, y) => Math.max(ground.heightAt(x, z, y + 0.4), ground.topAt?.(x, z, y + 0.15) ?? -Infinity),
    ...(walls ? { push: (x: number, z: number, r: number, y: number) => ground.wallPush!(x, z, r, y) } : {}),
  }, { fade });
}
