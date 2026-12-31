/** Playing together, as the game sees it: one of these for the page, or none when you play alone. */
import type { Who } from '../friend/duo';
import type { PlayerState } from '../player/state';
import { linkFor, pair, type Link } from './link';
import type { Room as Place } from './address';
import { write, type Msg } from './msg';
import { Room, type Heard } from './room';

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
  private say(all: readonly Msg[]) { for (const m of all) this.link.send(write(m)); }
  private tick(me: PlayerState | null, hours: number | null, ride = false) { const { out, news } = this.room.tick(this.now(), me, hours, ride); this.news.push(...news); this.say(out); }
  /** Resolves once you know who is there, and so who you are. */
  async settle(): Promise<Who> { const till = this.now() + LISTENS[this.place.by]; this.tick(null, null); while (this.now() < till && !this.room.peer) await new Promise((go) => setTimeout(go, 60)); await new Promise((go) => setTimeout(go, 60)); this.news.length = 0; return this.room.who; }
  /** Each frame. What happened since the last one. */
  update(me: PlayerState | null, hours: number | null, ride: boolean): Heard[] { this.ran = this.now(); this.hours = hours; this.tick(me, hours, ride); return this.news.splice(0); }
  get why() { return this.room.full ? 'Two are playing here already' : this.link.why(); }
  theirs() { return this.room.at(this.now()); }
}
