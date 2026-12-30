/** Puts a companion's mood and their words together: what the two of you go through goes in, and now and then something to say comes out. Pure rules, no page. */
import type { Who } from './duo';
import { LINES, type Topic } from './lines';
import { Mood } from './mood';

/** How much they talk, for whoever wants it quiet. Seconds between two things said for no reason. */
export const TALKS = { lots: { say: 'A lot', told: 'talks as much as they like', every: [60, 120] }, some: { say: 'Now and then', told: 'talks now and then', every: [140, 300] }, little: { say: 'Only when it matters', told: 'only talks when it matters', every: null } } as const;
export type Talks = keyof typeof TALKS;
export const TALK_IDS = Object.keys(TALKS) as Talks[];
export type Now = {
  who: Who; talks: Talks; hour: number; night: boolean; indoors: boolean; fire: boolean; danger: boolean; /** The horde comes tonight. */ horde: boolean; /** Hordes you two got through. */ stood: number;
  health: number; down: boolean; theirs: number; theirsDown: boolean; /** Speed at the wheel, or null on foot (m/s). */ drives: number | null;
  /** How far off they are (m), and whether they could walk up to you to say it. */ gap: number; comes: boolean;
  /** Nobody is in the middle of something, and nothing else is on the screen. */ free: boolean;
};
/** `say`: words, or null when they first want to walk up to you. `last`: that was all of it. */
export type Said = { say: string | null; last: boolean };
/** Quiet for this long first (s), nothing twice within this long, how near is near enough to talk (m), how long the pause before the last part is, and how long something that happened is worth a word. */
const HUSH = 3, APART = 22, NEAR = 4.6, BEAT = 0.9, FRESH = 45;
/** How likely a joke is when all is well, and which things that happened get a word, how often at most (s) and how likely. */
const JOKES: Record<Who, number> = { him: 0.62, her: 0.42 }, OFTEN: Partial<Record<Topic, readonly [number, number]>> = { after: [150, 0.6], youHurt: [120, 1], hurt: [150, 0.7], horde: [0, 1], morning: [0, 1], dusk: [0, 0.7] };
/** These are said however little they talk. */
const MATTERS: readonly Topic[] = ['youHurt', 'after', 'horde', 'scared'];
/** How long a line stays up (s). */
export const reads = (text: string) => Math.max(3, text.length * 0.06);

export class Heart {
  readonly mood = new Mood();
  private was: Pick<Now, 'health' | 'theirs' | 'down' | 'theirsDown' | 'stood' | 'hour'> | null = null;
  private fought = 0; private hush = 0; private since = APART; private until = 90; private t = 0; private went = new Map<Topic, number>();
  private wants: { topic: Topic; age: number }[] = []; private parts: string[] = []; private pause = 0; private bag = new Map<Topic, number[]>(); private last = new Map<Topic, number>(); private joked = false; private waits = 0;
  constructor(private rnd: () => number = Math.random) {}

  /** Something they would have a word about. */
  private met(topic: Topic) { const [gap, luck] = OFTEN[topic] ?? [0, 1]; if (this.t - (this.went.get(topic) ?? -1e9) < gap || this.rnd() > luck || this.wants.some((w) => w.topic === topic)) return; this.wants.unshift({ topic, age: 0 }); }
  /** One they have not said for longest: all of them once, in any order, before any comes back. */
  private pick(who: Who, topic: Topic): readonly string[] {
    const all = LINES[who][topic]; let left = this.bag.get(topic) ?? []; if (!left.length) { left = all.map((_, i) => i); if (left.length > 1) left = left.filter((i) => i !== this.last.get(topic)); }
    const i = left.splice(Math.min(left.length - 1, Math.floor(this.rnd() * left.length)), 1)[0]; this.bag.set(topic, left); this.last.set(topic, i); return all[i];
  }
  /** What they would talk about for no reason, as they feel. */
  private idle(n: Now): Topic {
    const f = this.mood.is; if (f === 'scared' || f === 'uneasy' || (f === 'low' && this.rnd() < 0.7)) return f as Topic;
    if (n.drives !== null && this.rnd() < 0.6) return 'drive'; if (n.fire && this.rnd() < 0.6) return 'fire';
    this.joked = !this.joked && this.rnd() < JOKES[n.who] + (f === 'good' ? 0.15 : 0); return this.joked ? 'joke' : 'calm';
  }

  update(dt: number, n: Now): Said | null {
    const w = this.was; this.t += dt; this.since += dt; for (const k of this.wants) k.age += dt; this.wants = this.wants.filter((k) => k.age < FRESH);
    if (w) {
      if (n.theirs < w.theirs - 4) { this.mood.feel('bitten'); this.met('hurt'); } if (n.health < w.health - 4) { this.mood.feel('youBitten'); if (n.health < 60) this.met('youHurt'); }
      if (n.down && !w.down) this.mood.feel('youDown'); if (n.theirsDown && !w.theirsDown) this.mood.feel('down'); if (!n.theirsDown && w.theirsDown) this.mood.feel('helped');
      if (n.stood > w.stood) { this.mood.feel('horde'); this.met('horde'); }
      if (w.hour < 6 && n.hour >= 6 && n.hour < 9) { this.mood.feel('morning'); this.met('morning'); } if (w.hour < 18.6 && n.hour >= 18.6 && n.hour < 20 && !n.indoors) this.met('dusk');
    }
    this.was = { health: n.health, theirs: n.theirs, down: n.down, theirsDown: n.theirsDown, stood: n.stood, hour: n.hour }; this.mood.update(dt, { ...n, health: n.theirs });
    if (n.danger) { this.fought += dt; this.hush = 0; this.parts = []; this.waits = 0; return null; } // not a word of it in a fight
    if (this.fought > 0 && (this.hush += dt) > HUSH) { if (this.fought > 4) { this.mood.feel('fight'); this.met('after'); } this.fought = 0; } else if (this.fought <= 0) this.hush += dt;
    if (n.down || n.theirsDown || !n.free || this.hush < HUSH) return null;
    if (this.parts.length) { // the rest of it
      if ((this.pause -= dt) > 0) return null; if (n.gap > NEAR * 2.5) { this.parts = []; return null; }
      const say = this.parts.shift()!; this.pause = reads(say) + BEAT; this.since = 0; if (!this.parts.length && this.joked) this.mood.feel('laugh'); return { say, last: !this.parts.length };
    }
    if (this.since < APART) return null;
    const every = TALKS[n.talks].every; if (every && (this.until -= dt) <= 0) { this.until = every[0] + this.rnd() * (every[1] - every[0]); if (!this.wants.length) this.wants.push({ topic: this.idle(n), age: 0 }); }
    const next = this.wants.find((k) => n.talks !== 'little' || MATTERS.includes(k.topic)); if (!next) return null;
    if (n.gap > NEAR) { if (n.comes && this.waits <= 0) { this.waits = 14; return { say: null, last: false }; } this.waits -= dt; return null; } // first they walk up to you
    this.waits = 0; this.wants.splice(this.wants.indexOf(next), 1); this.went.set(next.topic, this.t); if (next.topic !== 'joke') this.joked = false; this.parts = [...this.pick(n.who, next.topic)]; this.pause = 0; return null;
  }
}
