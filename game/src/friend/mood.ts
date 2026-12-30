/** How a companion feels, from what the two of you go through. It shows in how they move and in what they say. Pure rules, no drawing. */
export const FEELINGS = ['steady', 'good', 'low', 'worn', 'uneasy', 'scared'] as const;
export type Feeling = (typeof FEELINGS)[number];
/** On their page. */
export const FEELS: Record<Feeling, string> = { steady: 'All right', good: 'In a good mood', low: 'A bit down', worn: 'Tired', uneasy: 'On edge', scared: 'Badly shaken' };
/** What it does to them, against usual: how far they stray, how long between two strolls, how long they look at one thing, and how long before they look at you again. */
export const SHOWS: Record<Feeling, { stray: number; pause: number; look: number; shy: number; /** They keep checking every side. */ round?: true }> = {
  steady: { stray: 1, pause: 1, look: 1, shy: 1 }, good: { stray: 1, pause: 0.75, look: 1, shy: 0.7 }, low: { stray: 0.8, pause: 1.7, look: 1.5, shy: 1.8 }, worn: { stray: 0.7, pause: 2, look: 1.4, shy: 1.3 },
  uneasy: { stray: 0.65, pause: 1.6, look: 0.65, shy: 1, round: true }, scared: { stray: 0.5, pause: 2.2, look: 0.45, shy: 0.6, round: true },
};
/** What happens to you two: how much it does to their nerves and to their spirits. */
export const HAPPENS = {
  bitten: [0.4, -0.12], youBitten: [0.22, -0.06], youDown: [0.55, -0.3], down: [0.5, -0.3], fight: [0.1, 0.02], horde: [-0.5, 0.4], helped: [-0.15, 0.3], meal: [-0.15, 0.2], laugh: [-0.08, 0.06], morning: [-0.4, 0.12],
} as const satisfies Record<string, readonly [number, number]>;
export type Happening = keyof typeof HAPPENS;
const hold = (v: number) => Math.min(1, Math.max(0, v));

export type Around = { night: boolean; indoors: boolean; /** The dead are after one of you. */ danger: boolean; /** By a fire that burns. */ fire: boolean; /** The horde comes tonight. */ horde: boolean; hour: number; health: number };
export class Mood {
  nerves = 0.15; spirits = 0.55;
  feel(h: Happening) { this.nerves = hold(this.nerves + HAPPENS[h][0]); this.spirits = hold(this.spirits + HAPPENS[h][1]); }
  /** Slowly back to how anybody would feel here and now. */
  update(dt: number, a: Around) {
    const nerves = Math.min(0.75, 0.1 + (a.night ? (a.indoors ? 0.15 : 0.4) : 0) + (a.horde ? 0.2 : 0) + (a.danger ? 0.3 : 0) - (a.fire ? 0.12 : 0)), spirits = 0.55 + (a.fire ? 0.2 : 0) - (a.health < 45 ? 0.25 : 0) - (a.horde ? 0.08 : 0);
    this.nerves += (nerves - this.nerves) * (1 - Math.exp(-dt / (nerves > this.nerves ? 12 : 55))); this.spirits += (spirits - this.spirits) * (1 - Math.exp(-dt / 150)); this.late = a.hour >= 22.5 || a.hour < 5;
  }
  private late = false;
  get is(): Feeling { return this.nerves > 0.68 ? 'scared' : this.nerves > 0.42 ? 'uneasy' : this.spirits < 0.34 ? 'low' : this.late ? 'worn' : this.spirits > 0.7 ? 'good' : 'steady'; }
}
