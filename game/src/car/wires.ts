/** Starting a truck without its key: find the two ends that go together, twist them, three times over, then touch the last two until it catches. Pure rules, no page. */
export type Wire = { name: string; color: string; /** A stripe down it, so no two are told apart by color alone. */ stripe: string | null };
export const WIRES = [
  { name: 'Red', color: '#b8392f', stripe: null }, { name: 'Red and white', color: '#b8392f', stripe: '#ece6d8' }, { name: 'Yellow', color: '#d2a636', stripe: null }, { name: 'Yellow and black', color: '#d2a636', stripe: '#1c1b19' },
  { name: 'Blue', color: '#4b7ba6', stripe: null }, { name: 'Blue and white', color: '#4b7ba6', stripe: '#ece6d8' }, { name: 'Green', color: '#5f8a55', stripe: null }, { name: 'Green and black', color: '#5f8a55', stripe: '#1c1b19' },
] as const satisfies readonly Wire[];
export const PAIRS = 3, ENDS = 5;
/** Seconds to twist two together by hand, and with a screwdriver. Seconds of cranking until it catches: the least, and how much more it can be. Already wired, it is quicker. */
export const TWIST = { hand: 1.5, tool: 0.75 }, CRANK = { least: 1.1, more: 1.6, wired: 0.7 };
/** How far off the dead hear it (m). */
export const LOUD = { work: 9, spark: 28, crank: 48, idle: 30, drive: 55 };

const mix = <T>(list: T[], rnd: () => number): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export type Did = 'joined' | 'spark' | 'crank' | 'started' | null;
export class Wiring {
  /** The three that need a partner, and the five loose ends: their partners and two that go nowhere. Numbers into `WIRES`. */
  readonly left: number[] = []; readonly right: number[] = []; /** Which loose ends are twisted on already. */ readonly joined: number[] = [];
  pick = 0; /** 0 to 1 through the twist or the cranking. */ k = 0; /** The key has to come up before it counts again. */ private let_go = false; private long: number;
  constructor(wired: boolean, rnd: () => number = Math.random) {
    this.long = wired ? CRANK.wired : CRANK.least + rnd() * CRANK.more;
    if (wired) return;
    const first = Math.floor(rnd() * (WIRES.length / 2)) * 2, rest = mix(WIRES.map((_, i) => i).filter((i) => i !== first && i !== first + 1), rnd); // there is always one that only looks right
    this.left = mix([first, rest[0], rest[1]], rnd); this.right = mix([...this.left, first + 1, rest[2]], rnd);
  }
  get cranking() { return this.joined.length >= this.left.length; }
  /** The next loose end this way. */
  move(way: number) { if (this.cranking || !way) return; let i = this.pick; do i = (i + Math.sign(way) + ENDS) % ENDS; while (this.joined.includes(this.right[i])); this.pick = i; this.k = 0; }
  /** Something pulled you off it: what is twisted stays twisted. */
  stop() { this.k = 0; this.let_go = true; }
  update(dt: number, held: boolean, tool: boolean): Did {
    if (!held) { this.k = 0; this.let_go = false; return null; }
    if (this.let_go) return null;
    if (this.cranking) { const first = !this.k; this.k += dt / this.long; if (this.k < 1) return first ? 'crank' : null; this.let_go = true; return 'started'; }
    this.k += dt / (tool ? TWIST.tool : TWIST.hand);
    if (this.k < 1) return null;
    this.k = 0; this.let_go = true;
    if (this.right[this.pick] !== this.left[this.joined.length]) return 'spark';
    this.joined.push(this.right[this.pick]); if (!this.cranking) this.move(1);
    return 'joined';
  }
}
