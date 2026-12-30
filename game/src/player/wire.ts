/** Players as they travel between computers: small packets some of the time, turned back into smooth movement. Pure rules. */
import { HELD_IDS } from '../gun/rules';
import { ITEM_IDS } from '../loot/loot';
import type { PlayerState } from './state';
import { DEED_IDS } from './deeds';
import { USE_IDS } from './use';

/** How often a player is sent (s), and how far behind they are shown, so there is always a next packet to move towards. */
export const EVERY = 0.05, BEHIND = 0.11;
export type Packet = (number | null)[];
const cut = (v: number, k: number) => Math.round(v * k) / k, part = (v: number | null) => (v === null ? null : cut(v, 100));
/** What came later goes last, and only when there is any: whoever does not know it yet never looks there. */
const moreOf = (s: PlayerState) => Number(!!s.load) | (Number(!!s.hurt) << 1) | (Number(!!s.foes) << 2) | ((s.talk ? (s.talk === 'says' ? 1 : 2) : 0) << 3) | (Number(!!s.use?.standing) << 5) | (Number(s.off === 'shove') << 6) | (Number(s.off === 'kick') << 7) | (Number(!!s.guard) << 8) | (Number(!!s.wood) << 9);
export const pack = (s: PlayerState): Packet => [...core(s), ...(moreOf(s) || s.deed ? [moreOf(s)] : []), ...(s.deed ? [DEED_IDS.indexOf(s.deed.how) + cut(Math.min(0.99, s.deed.k), 100), s.deed.item ? ITEM_IDS.indexOf(s.deed.item) : null] : [])];
const core = (s: PlayerState): Packet => [
  cut(s.x, 100), cut(s.y, 100), cut(s.z, 100), cut(s.yaw, 1000), cut(s.pitch, 1000), cut(s.speed, 10), cut(s.crouched, 50), cut(s.prone, 50), cut(s.lean, 50), part(s.climbing), part(s.reload), part(s.bash),
  Number(s.grounded) | (Number(s.running) << 1) | (Number(s.aiming) << 2) | (Number(s.down) << 3) | (Number(!!s.light) << 4) | (HELD_IDS.indexOf(s.gun) << 5), s.ammo, s.shots, s.use ? USE_IDS.indexOf(s.use.what) + cut(Math.min(0.99, s.use.k), 100) : null, s.use?.item ? ITEM_IDS.indexOf(s.use.item) : null,
];
export function unpack(p: Packet): PlayerState {
  const n = (i: number) => p[i] ?? 0, bits = n(12), more = n(17), use = p[15] ?? null, deed = p[18] ?? null, how = deed === null ? undefined : DEED_IDS[Math.floor(deed)], what = use === null ? undefined : USE_IDS[Math.floor(use)];
  return { x: n(0), y: n(1), z: n(2), yaw: n(3), pitch: n(4), speed: n(5), crouched: n(6), prone: n(7), lean: n(8), climbing: p[9], reload: p[10], bash: p[11], grounded: !!(bits & 1), running: !!(bits & 2), aiming: !!(bits & 4), down: !!(bits & 8), gun: HELD_IDS[bits >> 5] ?? 'pistol', ammo: n(13), shots: n(14), ...(bits & 16 ? { light: true } : {}), ...(more & 1 ? { load: true } : {}), ...(more & 2 ? { hurt: true } : {}), ...(more & 4 ? { foes: true } : {}), ...(more & 192 ? { off: more & 64 ? 'shove' as const : 'kick' as const } : {}), ...(more & 256 ? { guard: true } : {}), ...(more & 512 ? { wood: true } : {}), ...(how ? { deed: { how, k: cut(deed! % 1, 100), ...(p[19] == null ? {} : { item: ITEM_IDS[p[19]] }) } } : {}), ...(more & 24 ? { talk: more & 8 ? 'says' as const : 'hears' as const } : {}), use: what ? { what, k: cut(use! % 1, 100), ...(p[16] == null ? {} : { item: ITEM_IDS[p[16]] }), ...(more & 32 ? { standing: true } : {}) } : null };
}
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export class Playback {
  private got: { t: number; s: PlayerState }[] = [];
  push(p: Packet, t: number) { if (t > (this.got.at(-1)?.t ?? -Infinity)) { this.got.push({ t, s: unpack(p) }); if (this.got.length > 30) this.got.shift(); } }
  /** The player as they were `BEHIND` ago. When packets stop, they stand where they last were. */
  at(now: number): PlayerState | null {
    const t = now - BEHIND, i = this.got.findIndex((g) => g.t > t);
    if (i <= 0) return (i === 0 ? this.got[0] : this.got.at(-1))?.s ?? null;
    const { t: t0, s: a } = this.got[i - 1], { t: t1, s: b } = this.got[i], k = (t - t0) / (t1 - t0), mix = (x: number, y: number) => x + (y - x) * k;
    if (Math.hypot(b.x - a.x, b.z - a.z) > 3) return a; // sent somewhere else: no gliding there
    const way = (x: number | null, y: number | null) => (x !== null && y !== null && y >= x ? mix(x, y) : x);
    return { ...a, x: mix(a.x, b.x), y: mix(a.y, b.y), z: mix(a.z, b.z), yaw: turn(a.yaw, b.yaw, k), pitch: mix(a.pitch, b.pitch), speed: mix(a.speed, b.speed), crouched: mix(a.crouched, b.crouched), prone: mix(a.prone, b.prone), lean: mix(a.lean, b.lean), climbing: way(a.climbing, b.climbing), reload: way(a.reload, b.reload), bash: way(a.bash, b.bash), use: a.use && b.use?.what === a.use.what && b.use.k >= a.use.k ? { ...a.use, k: mix(a.use.k, b.use.k) } : a.use, ...(a.deed && b.deed?.how === a.deed.how && b.deed.k >= a.deed.k ? { deed: { ...a.deed, k: mix(a.deed.k, b.deed.k) } } : {}) };
  }
}
