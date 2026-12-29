/** How hard a playthrough is. Picked at the start of each one, and kept in its save. Pure rules. */
import type { Stack } from '../loot/loot';
import { BITE } from '../zombie/mind';
export type LevelId = 'easy' | 'normal' | 'hard';
export type Level = {
  name: string; /** What it means, in a few words. */ told: string;
  /** Against normal: how hard they hit you, how many there are, how many run, how big a horde is, and how fast they get through a door or a board. */
  bite: number; dead: number; run: number; horde: number; break: number;
  /** The most of the dead about at night. Below the horde's ceiling on the easier levels, so a harder one always has more of them about, however late it gets. */
  most: number;
  /** How fast you get hungry and thirsty, how often there is something to find, and how likely you are to be woken. */
  needs: number; finds: number; wake: number;
  /** Dying: whether you drop your pack, how many dropped bags wait for you, and what you wake up with (health, and at least so much food and water). */
  drops: boolean; bags: number; health: number; fed: number;
};
export const LEVELS: Record<LevelId, Level> = {
  easy: { name: 'Easy', told: 'Fewer of the dead, and they hit softer. More to find. You keep your pack when you die.', bite: 0.6, dead: 0.65, most: 8, run: 0.5, horde: 0.7, break: 0.6, needs: 0.7, finds: 1.35, wake: 0.5, drops: false, bags: 0, health: 100, fed: 60 },
  normal: { name: 'Normal', told: 'The game as it is meant to be. Die, and your bag stays where you fell until you go and get it.', bite: 1, dead: 1, most: 11, run: 1, horde: 1, break: 1, needs: 1, finds: 1, wake: 1, drops: true, bags: 5, health: 100, fed: 50 },
  hard: { name: 'Hard', told: 'More of them, faster and stronger. Less to find. Die again before you reach your bag, and it is gone.', bite: 1.5, dead: 1.35, most: 12, run: 1.5, horde: 1.5, break: 1.5, needs: 1.25, finds: 0.7, wake: 1.4, drops: true, bags: 1, health: 60, fed: 30 },
};
/** One bite from one of the dead, on this level. The same for you and for your companion. */
export const biteFor = (l: Pick<Level, 'bite'>) => BITE * l.bite;
export const LEVEL_IDS = Object.keys(LEVELS) as LevelId[];
/** From a save. Those from before there was a choice are normal. */
export const levelOf = (v: unknown): LevelId => (LEVEL_IDS.includes(v as LevelId) ? (v as LevelId) : 'normal');

/** What you dropped when you died, lying where you fell. */
export type Bag = { x: number; y: number; z: number; stacks: Stack[]; /** Only what your pack had no room for. It never counts against the bags you died with. */ spare?: true };
/** The last one you died with: the one worth going back for. */
export const lastBag = (bags: Bag[]): Bag | null => bags.findLast((b) => !b.spare) ?? null;
/** Puts what your pack had no room for at your feet: in the bag that is there already, or in a new one. */
export function spill(bags: Bag[], stacks: Stack[], at: { x: number; y: number; z: number }) {
  if (!stacks.length) return;
  let b = bags.find((k) => Math.hypot(k.x - at.x, k.z - at.z) < 1.4 && Math.abs(k.y - at.y) < 1.2);
  if (!b) bags.push((b = { x: at.x, y: at.y, z: at.z, stacks: [], spare: true }));
  for (const { id, n } of stacks) { const s = b.stacks.find((k) => k.id === id); if (s) s.n += n; else b.stacks.push({ id, n }); }
}
/** Everything out of the pack and into a bag there. The oldest is gone when there are too many. */
export function dropBag(bags: Bag[], stacks: Stack[], at: { x: number; y: number; z: number }, most: number) {
  if (stacks.length) bags.push({ x: at.x, y: at.y, z: at.z, stacks: stacks.splice(0) });
  else if (most > 1) return; // on hard, dying empty-handed still costs you the one that was waiting
  else { bags.splice(0, bags.length, ...bags.filter((b) => b.spare)); return; }
  while (bags.filter((b) => !b.spare).length > most) bags.splice(bags.findIndex((b) => !b.spare), 1);
}
const WAYS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
/** "120 m northeast". */
export const whereTo = (from: { x: number; z: number }, to: { x: number; z: number }) => { const x = to.x - from.x, z = to.z - from.z, d = Math.hypot(x, z); return d < 5 ? 'Right here' : `${d < 50 ? Math.round(d) : Math.round(d / 10) * 10} m ${WAYS[Math.round(((Math.atan2(x, -z) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8]}`; };
