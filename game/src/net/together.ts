/** Playing together, as the game sees it: one of these for the page, or none when you play alone. */
import type { Where } from '../animals/herds';
import type { Beast } from '../animals/share';
import type { Aboard } from '../car/aboard';
import type { Who } from '../friend/duo';
import type { Aid, Hurt } from '../life/aid';
import type { PlayerState } from '../player/state';
import { linkFor, pair, type Link } from './link';
import type { Room as Place } from './address';
import type { WayNow } from '../world/shared';
import type { Stack } from '../loot/loot';
import { crowdMsgs, lootMsgs, moveMsgs, setMsgs, tookMsgs, wayMsgs, write, type Also, type DeadMsg, type Left, type Move, type Msg, type Set_, type Took } from './msg';
import { Paced } from './paced';
import type { Sight } from '../zombie/share';
import { Room, lasting, type Heard } from './room';

/** How long you wait for word from whoever is there already, before you pick a hero (s). */
const LISTENS = { windows: 1.2, relay: 3, bot: 0 } as const;
export class Together {
  readonly room: Room; /** Theirs, for the pretend player. */ readonly far: Link | null = null; private link: Link; private news: Heard[] = []; private hours: number | null = null;
  /** `wish`: who you would like to be. Whoever is there first keeps theirs. */
  constructor(readonly place: Place, readonly wish: Who | null = null, id = crypto.randomUUID(), born = Date.now()) {
    if (place.by === 'bot') [this.link, this.far] = pair(); else this.link = linkFor(place, id);
    this.room = new Room(id, born, wish ?? 'her', place.by === 'relay' ? 0.12 : 0, place.by === 'relay' ? 0.1 : undefined);
    this.link.hear((raw) => { const out: Msg[] = []; this.news.push(...this.room.hear(raw, this.now(), this.hours, out)); this.say(out); });
    // you are still here while the page draws nothing: while it loads, and in a window behind another one
    setInterval(() => { if (this.now() - this.ran > 0.5) this.tick(null, this.hours); }, 500); addEventListener('pagehide', () => { this.say([this.room.bye()]); this.link.leave(); }); addEventListener('pageshow', (e) => { if ((e as PageTransitionEvent).persisted) location.reload(); }); // back with the browser's Back button: it left for good
  }
  private ran = -Infinity;
  now = () => performance.now() / 1000;
  private drawn = -Infinity;
  /** At the start of each frame, with the browser's own time for it (ms). Everything that moves is told and shown by this one: how far into the frame it happens to be asked is no part of it, or a truck beside you shudders. */
  frame(ms: number) { this.drawn = ms / 1000; }
  private get time() { const now = this.now(); return now - this.drawn < 0.5 ? this.drawn : now; }
  private say(all: readonly Msg[]) { for (const m of all) this.link.send(write(m)); }
  private tick(me: PlayerState | null, hours: number | null, ride: Aboard | null = null, rest = false, hurt: Hurt | null = null, also: Also = {}) { const { out, news } = this.room.tick(this.time, me, hours, ride, rest, hurt, also); this.news.push(...news); this.say(out); }
  /** Resolves once you know who is there, and so who you are. */
  async settle(): Promise<Who> { const till = this.now() + LISTENS[this.place.by]; this.tick(null, null); while (this.now() < till && !this.room.peer) await new Promise((go) => setTimeout(go, 60)); await new Promise((go) => setTimeout(go, 60)); this.news = this.news.filter(lasting); return this.room.who; }
  /** Each frame. What happened since the last one. */
  update(me: PlayerState | null, hours: number | null, ride: Aboard | null, rest = false, hurt: Hurt | null = null, also: Also = {}): Heard[] { this.ran = this.now(); this.hours = hours; this.tick(me, hours, ride, rest, hurt, also); if (this.room.peer) this.say(this.line.due(this.ran)); return this.news.splice(0); }
  get why() { return this.room.full ? 'Two are playing here already' : this.link.why(); }
  theirs() { return this.room.at(this.time); }
  /** The truck they are in. */
  truck() { return this.room.truck(this.time); }
  /** Something happened to one of the dead: the other one has to know. */
  tell(m: Omit<Extract<DeadMsg, { t: 'hit' }>, 'id'> | Omit<Extract<DeadMsg, { t: 'lain' }>, 'id'>) { if (!this.room.peer) return; const all = [{ ...m, id: this.room.id } as DeadMsg]; if (m.t === 'hit') this.say(all); else this.line.add(all); }
  /** One of the dead bit the other one just now. */
  bite(i: number, g: number) { if (this.room.peer) this.say([{ t: 'bite', id: this.room.id, at: this.time, i, g }]); }
  /** You hit one of the animals: how hard, and from where. Or you took what lay there. */
  beast(i: number, n: number, by: { x: number; z: number }, took = false, where: Where = 'body') { if (this.room.peer) this.say([{ t: 'beast', id: this.room.id, i, n, by: [by.x, by.z], took, where }]); }
  /** You did something for them. */
  aid(aid: Aid) { if (this.room.peer) this.say([{ t: 'aid', id: this.room.id, aid }]); }
  /** Doors, windows and boards that changed here. */
  ways(all: readonly WayNow[]) { this.line.add(wayMsgs(this.room.id, all)); }
  /** Places that were looked through here, and what is left in them. */
  left(all: readonly Left[]) { this.line.add(lootMsgs(this.room.id, all)); }
  /** What was taken from the land here, or taken apart. */
  took(all: readonly Took[]) { this.line.add(tookMsgs(this.room.id, all)); }
  /** What was built here or put down, or taken away again. */
  /** What you did in boxes of theirs. */ moves(all: readonly Move[]) { if (all.length) this.line.add(moveMsgs(this.room.id, all)); }
  /** What they have to give back, and what they get back. */ back(short: Stack[], over: Stack[]) { if (short.length || over.length) this.line.add([{ t: 'back', id: this.room.id, short, over }]); }
  set(all: readonly Set_[]) { this.line.add(setMsgs(this.room.id, all)); }
  /** What has to arrive, one after the other. */
  private line = new Paced<Msg>(0.2);
  /** Somebody has just come: what waited is told them anew. */
  anew() { this.line.clear(); }
  private showed = -Infinity;
  /** Where all of the dead are, some ten times a second, and half as often while none of them is after anybody. `all`, `wild`: only asked for when it is time. `lively`: an animal runs or is angry near the other one. */
  crowd(all: () => Sight, lively = false, wild: () => Beast[] = () => []) { const now = this.time; if (!this.room.peer || !this.room.first || now < this.showed) return; const s = all(), out = crowdMsgs(this.room.id, now, s, wild()); this.showed = now + 0.098 * out.length * (lively || [...s.up.values()].some((k) => k.state !== 'wander') ? 1 : 2); this.say(out); }
  dead() { return this.room.dead(this.time); }
  /** Where the animals are, as the first one tells it. */
  wild() { return this.room.wild(this.time); }
  bites() { return this.room.bites(this.time); }
}
