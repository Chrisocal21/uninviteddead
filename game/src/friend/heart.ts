/** Puts a companion's mood and their words together: what the two of you go through goes in, and now and then something to say comes out. Pure rules, no page. */
import type { Who } from './duo';
import { LINES, type Topic } from './lines';
import { CLEAR, Fight, MOMENTS, REAL, kinFor, wordsFor, type Facts, type How, type Moment, type Used } from './moments';
import { Mood } from './mood';

/** How much they talk, for whoever wants it quiet. Seconds between two things said for no reason, and at least so many between two jokes about what just happened. Quiet is the usual state. */
export const TALKS = { lots: { say: 'A lot', told: 'talks as much as they like', every: [150, 280], jokes: 100 }, some: { say: 'Now and then', told: 'talks now and then', every: [320, 560], jokes: 240 }, little: { say: 'Only when it matters', told: 'only talks when it matters', every: null, jokes: null } } as const;
export type Talks = keyof typeof TALKS;
export const TALK_IDS = Object.keys(TALKS) as Talks[];
export type Now = {
  who: Who; talks: Talks; hour: number; night: boolean; indoors: boolean; fire: boolean; danger: boolean; /** The horde comes tonight. */ horde: boolean; /** Hordes you two got through. */ stood: number;
  health: number; down: boolean; theirs: number; theirsDown: boolean; /** Speed at the wheel, or null on foot (m/s). */ drives: number | null;
  /** How far off they are (m), and whether they could walk up to you to say it. */ gap: number; comes: boolean;
  /** Nobody is in the middle of something, and nothing else is on the screen. */ free: boolean; /** The nearest of the dead that still stands (m), and the rounds you have left, null without a gun. */ clear?: number; rounds?: number | null;
};
/** `say`: words, or null when they first want to walk up to you. `last`: that was all of it. */
export type Said = { say: string | null; last: boolean };
/** Quiet for this long first (s), nothing twice within this long, how near is near enough to talk (m), how long the pause before the last part is, and how long something that happened is worth a word. */
const HUSH = 3, APART = 22, NEAR = 4.6, BEAT = 0.9, FRESH = 45;
/** Which things that happened get a word, how often at most (s) and how likely. */
const OFTEN: Partial<Record<Topic, readonly [number, number]>> = { after: [150, 0.6], youHurt: [120, 1], hurt: [150, 0.7], horde: [0, 1], morning: [0, 1], dusk: [0, 0.7] };
/** These are said however little they talk. */
const MATTERS: readonly Topic[] = ['youHurt', 'after', 'horde', 'scared'];
/** Nora jokes less often than Wes. No joke for so long after a line of any kind, but sooner after a fight (s). None for so long after one of you was down (s), none when either is hurt this badly, and from how near they say it (m). */
const SELDOM: Record<Who, number> = { him: 1, her: 1.5 }, HUSHED = 40, SOONER = 7, LOST = 180, BAD = 35, SAYS_IT = 10, KIN_AGAIN = 2400, AFTER_FIGHT: readonly Moment[] = ['over', 'blood', 'bloodYou'];
/** How long a line stays up (s). */
export const reads = (text: string) => Math.max(3, text.length * 0.06);

export class Heart {
  readonly mood = new Mood();
  private was: Pick<Now, 'health' | 'theirs' | 'down' | 'theirsDown' | 'stood' | 'hour'> | null = null;
  private fought = 0; private hush = 0; private since = APART; private until = 90; private t = 0; private went = new Map<Topic, number>();
  private wants: { topic: Topic; age: number }[] = []; private parts: string[] = []; private pause = 0; private bag = new Map<Topic, number[]>(); private last = new Map<Topic, number>(); private waits = 0;
  /** What just happened, and when each kind last got a word. */
  private saws: { m: Moment; facts: Facts; age: number }[] = []; private told = new Map<Moment, number>(); private joked = -1e9; private lost = -1e9; private light = false; readonly fight = new Fight();
  constructor(private rnd: () => number = Math.random, /** Lines said before. */ readonly used: Used = {}) {}

  /** Something just happened that they could have a remark about. */
  saw(m: Moment, facts: Facts = {}) { const { gap, luck } = MOMENTS[m], lots = this.lots; if (this.t - (this.told.get(m) ?? -1e9) < gap * (lots ? 0.5 : 1) || this.rnd() > luck * (lots ? 1.4 : 1)) return; this.saws = [{ m, facts, age: 0 }, ...this.saws.filter((k) => k.m !== m)].slice(0, 6); }
  /** Somebody said something else out loud, so they wait a while with theirs. */
  heard() { this.since = 0; }
  private lots = false;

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
    return 'calm';
  }
  /** A remark about what just happened, if one fits now. */
  private remark(n: Now): string[] | null {
    const jokes = TALKS[n.talks].jokes; if (jokes === null || !this.saws.length || n.gap > SAYS_IT) return null; const clear = n.clear ?? 1e3;
    const bad = clear < CLEAR || this.mood.is === 'scared' || n.health < BAD || n.theirs < BAD || this.t - this.lost < LOST;
    for (const k of [...this.saws].sort((a, b) => Number('kind' in MOMENTS[b.m]) - Number('kind' in MOMENTS[a.m]) || AFTER_FIGHT.indexOf(b.m) - AFTER_FIGHT.indexOf(a.m))) {
      const kind = 'kind' in MOMENTS[k.m], after = AFTER_FIGHT.includes(k.m); if (this.since < (kind ? 4 : after ? SOONER : HUSHED * (this.lots ? 0.6 : 1)) || (!kind && (bad || this.t - this.joked < jokes * SELDOM[n.who] * (after ? 0.5 : 1)))) continue;
      let facts = k.facts; if (k.m === 'over') { const a = { clear, rounds: n.rounds ?? null }, hows = this.fight.hows(a), how = hows.find((h) => !this.hows.includes(h)) ?? hows[0]; facts = { ...this.fight.facts(a), how }; this.hows = [...this.hows, how].slice(-3); }
      this.saws = this.saws.filter((s) => s !== k); if (after) { this.saws = this.saws.filter((s) => !AFTER_FIGHT.includes(s.m)); this.fight.reset(); } const kin = this.t > this.kin && this.rnd() < 0.5 ? kinFor(n.who, k.m, this.used) : null, say = kin ? [...kin] : wordsFor(n.who, k.m, facts, this.used, this.rnd); if (!say) continue; if (kin) this.kin = this.t + KIN_AGAIN;
      this.told.set(k.m, this.t); this.light = !kind; if (!kind) this.joked = this.t; this.until = Math.max(this.until, 90); return say;
    }
    return null;
  }
  private hows: How[] = []; /** From when on mom and dad may come up. */ private kin = 600;

  update(dt: number, n: Now): Said | null {
    const w = this.was; this.t += dt; this.since += dt; for (const k of this.wants) k.age += dt; this.wants = this.wants.filter((k) => k.age < FRESH); this.lots = n.talks === 'lots';
    for (const k of this.saws) k.age += dt; this.saws = this.saws.filter((k) => k.age < MOMENTS[k.m].fresh);
    if (w) {
      if (n.theirs < w.theirs - 4) { this.mood.feel('bitten'); this.met('hurt'); } if (n.health < w.health - 4) { this.mood.feel('youBitten'); if (n.health < 60) this.met('youHurt'); }
      if (n.theirs < w.theirs - 2 || n.health < w.health - 2) this.fight.hurt = true; if ((n.down && !w.down) || (n.theirsDown && !w.theirsDown)) this.lost = this.t;
      if (n.down && !w.down) this.mood.feel('youDown'); if (n.theirsDown && !w.theirsDown) this.mood.feel('down'); if (!n.theirsDown && w.theirsDown) this.mood.feel('helped');
      if (n.stood > w.stood) { this.mood.feel('horde'); this.met('horde'); this.fight.held(); }
      if (w.hour < 6 && n.hour >= 6 && n.hour < 9) { this.mood.feel('morning'); this.met('morning'); } if (w.hour < 18.6 && n.hour >= 18.6 && n.hour < 20 && !n.indoors) this.met('dusk');
    }
    this.was = { health: n.health, theirs: n.theirs, down: n.down, theirsDown: n.theirsDown, stood: n.stood, hour: n.hour }; this.mood.update(dt, { ...n, health: n.theirs });
    const over = this.fight.update(dt, n.danger); if (over && (over !== 'handy' || (n.rounds ?? 0) >= 3)) this.saw(over, over === 'over' ? {} : this.fight.facts({ clear: n.clear ?? 1e3, rounds: n.rounds ?? null }));
    if (n.danger) { this.fought += dt; this.hush = 0; this.parts = []; this.waits = 0; return null; } // not a word of it in a fight
    if (this.fought > 0 && (this.hush += dt) > HUSH) { if (this.fought > 4) { this.mood.feel('fight'); if (this.fight.dead < REAL) this.met('after'); } this.fought = 0; } else if (this.fought <= 0) this.hush += dt;
    if (n.down || n.theirsDown || !n.free || this.hush < HUSH) return null;
    if (this.parts.length) { // the rest of it
      if ((this.pause -= dt) > 0) return null; if (n.gap > NEAR * 2.5) { this.parts = []; return null; }
      const say = this.parts.shift()!; this.pause = reads(say) + BEAT; this.since = 0; if (!this.parts.length && this.light) { this.light = false; this.mood.feel('laugh'); } return { say, last: !this.parts.length };
    }
    // what hurts or frightens them goes first, then what just happened, then the rest
    if (!this.wants.some((k) => MATTERS.includes(k.topic) || k.topic === 'hurt') || this.since < APART) { const say = this.remark(n); if (say) { this.parts = say; this.pause = 0; return null; } }
    if (this.since < APART) return null;
    const every = TALKS[n.talks].every; if (every && (this.until -= dt) <= 0) { this.until = every[0] + this.rnd() * (every[1] - every[0]); if (!this.wants.length) this.wants.push({ topic: this.idle(n), age: 0 }); }
    const next = this.wants.find((k) => n.talks !== 'little' || MATTERS.includes(k.topic)); if (!next) return null;
    if (n.gap > NEAR) { if (n.comes && this.waits <= 0) { this.waits = 14; return { say: null, last: false }; } this.waits -= dt; return null; } // first they walk up to you
    this.waits = 0; this.wants.splice(this.wants.indexOf(next), 1); this.went.set(next.topic, this.t); this.light = false; this.parts = [...this.pick(n.who, next.topic)]; this.pause = 0; return null;
  }
}
