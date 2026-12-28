/** What each wild animal is like. Its look is in animalView.ts. */
export type Kind = 'deer' | 'rabbit' | 'boar' | 'bear';
export const KINDS: Kind[] = ['deer', 'rabbit', 'boar', 'bear'];
export type Nature = {
  name: string; /** Metres a second. */ walk: number; run: number; /** How far it sees and hears, against a deer. */ wary: number; /** Lies down when it rests. */ beds: boolean;
  /** Half its length, how high its middle is, and how thick it is (m). */ half: number; high: number; thick: number;
  /** How much it takes to bring one down (a pistol round is 25), and the pieces of meat on it. */ health: number; meat: number; /** Game hours until another comes, if it is not the usual. */ back?: number;
};
export const NATURE: Record<Kind, Nature> = {
  deer: { name: 'deer', walk: 1.15, run: 9, wary: 1, beds: true, half: 0.6, high: 0.85, thick: 0.34, health: 50, meat: 4 },
  rabbit: { name: 'rabbit', walk: 0.7, run: 7, wary: 0.6, beds: false, half: 0.14, high: 0.14, thick: 0.18, health: 10, meat: 1 },
  boar: { name: 'boar', walk: 1, run: 7.5, wary: 0.75, beds: false, half: 0.5, high: 0.42, thick: 0.32, health: 100, meat: 4 },
  bear: { name: 'bear', walk: 0.95, run: 8.2, wary: 1.3, beds: false, half: 0.7, high: 0.8, thick: 0.48, health: 400, meat: 8, back: 48 },
};
/**
 * Those that do not run from you: they face you first, and you have a moment to back away. How it goes is in herds.ts.
 * `waits`: how long they stand there (s); then they come if you are nearer than `near`, or at once if nearer than `close`. Past `backed` they settle (m).
 * `gives`: how long a charge lasts (s); `leash`: never this far from where they eat or sleep (m). `reach`, `lands`: where they hit out from, and how far it lands (m).
 * `swing`: when in it that is, and `swat` how long all of it takes (s). `bite`: what it does to you. `reels`: a hit slows them this long; `heals`: health back each second.
 * `sulks`, `done`: how long they let you be after giving up, and after hitting you (s). `heard`: how far off you hear one going about its day (m).
 */
export type Temper = { waits: number; near: number; close: number; backed: number; gives: number; leash: number; reach: number; lands: number; swing: number; swat: number; bite: number; reels: number; heals: number; sulks: number; done: number; heard: number };
export const TEMPER: Partial<Record<Kind, Temper>> = {
  bear: { waits: 4, near: 23, close: 9, backed: 32, gives: 8, leash: 100, reach: 2.1, lands: 2.9, swing: 0.5, swat: 1.2, bite: 45, reels: 0.8, heals: 3, sulks: 12, done: 25, heard: 95 },
  boar: { waits: 2, near: 11, close: 5, backed: 16, gives: 5, leash: 60, reach: 1.3, lands: 1.9, swing: 0.25, swat: 0.7, bite: 18, reels: 0.5, heals: 2, sulks: 10, done: 9, heard: 0 },
};
