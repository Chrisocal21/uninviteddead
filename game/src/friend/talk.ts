/** The companion's menu: what you can tell them, and telling a tap from a hold. Pure rules, no page. Only what they can really do is on it. */
import { MANNER, MANNERS, type Manner, type Order } from './companion';
import type { Tip } from '../hud/rules';

export type Now = { order: Order; manner: Manner; health: number; /** Sitting in the truck with you. */ aboard: boolean; /** Walking to you, out of sight. */ trek: boolean; /** Out on a trip: when they mean to be back, in words. */ away?: string; /** Searching what is near. */ looking?: boolean; /** They have something for you, and you are close enough. */ spare?: boolean };
export type Row = { say: string; /** It is so already. */ now: boolean; does: 'order' | 'pack' | 'near' | 'trip' | 'give' | Manner };
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

export function talkRows(s: Now): Row[] {
  if (s.away) return [{ say: 'Come back now', now: false, does: 'order' }];
  const work: Row[] = s.trek || s.aboard ? [] : [{ say: 'Search what is near here', now: !!s.looking, does: 'near' }, { say: 'Go out and look for supplies', now: false, does: 'trip' }];
  if (s.spare && !s.trek) work.push({ say: 'Give me what you can spare', now: false, does: 'give' });
  const order: Row[] = s.trek ? [] : [{ say: s.aboard ? 'Get out and wait here' : s.looking || s.order !== 'follow' ? 'Follow me' : 'Wait here', now: false, does: 'order' }];
  return [...order, ...MANNERS.map((m): Row => ({ say: cap(MANNER[m].say), now: m === s.manner, does: m })), ...(s.trek ? [] : [{ say: 'Show me your pack', now: false, does: 'pack' as const }]), ...work];
}
/** How they are, over the list. */
export const talkHead = (s: Now, name: string) => ({ title: name, more: s.away ? `Out looking, back about ${s.away}` : `${s.looking ? 'Searching near here' : s.trek ? 'On the way to you' : s.aboard ? 'Riding with you' : s.order === 'follow' ? 'Following you' : 'Waiting'}, ${s.health >= 95 ? 'not hurt' : `${Math.round(s.health)}% health`}` });
/** The list as it is shown. `at`: the one that is picked out. `keys`: what to press, and nothing for the numbers on a controller. */
export const talkTips = (rows: Row[], at: number, keys: { pick: string; move: string; shut: string; numbers: boolean }): Tip[] => [
  ...rows.map((r, i): Tip => ({ key: keys.numbers ? String(i + 1) : '', does: r.say, on: i === at, now: r.now })),
  ...[[keys.move, 'Choose'], [keys.pick, 'Tell them'], [keys.shut, 'Close']].filter(([k]) => k).map(([key, does]): Tip => ({ key, does })),
];
/** The next one down (1) or up (-1), and round again. */
export const step = (at: number, way: number, many: number) => (((at + way) % many) + many) % many;

/** A key that does one thing when tapped and another when held. */
export class Hold<K> {
  private what: K | null = null; private t = 0;
  constructor(private readonly long: number) {}
  start(what: K) { this.what = what; this.t = 0; }
  drop() { this.what = null; }
  /** `down`: is it still held? Says once what came of it. */
  update(dt: number, down: (k: K) => boolean): { what: K; held: boolean } | null {
    const { what } = this; if (what === null) return null;
    const on = down(what); if (on && (this.t += dt) < this.long) return null;
    this.what = null; return { what, held: on };
  }
}
