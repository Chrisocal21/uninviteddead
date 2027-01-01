/** Where a sound comes from, how a wall takes the edge off it, and how a room answers. Pure rules, no sound. */
export type Spot = { x: number; y: number; z: number };

/** What is known about the way between you and a sound. */
export type Between = {
  /** Nothing solid in a straight line. */ clear: boolean;
  /** You, and the sound: the building each is in, or null out in the open. */ mine: unknown; its: unknown;
  /** An open door or a broken window lets it round (`gap`). */ gap: boolean;
};
/** 0: nothing in the way. 1: two houses in the way. */
export function dullness({ clear, mine, its, gap }: Between): number {
  if (clear) return mine === its || gap ? 0 : 0.35; // else it comes through a pane of glass
  if (mine === its) return mine === null ? 0.3 : 0.5; // round a corner, or in another room of the same house
  if (mine !== null && its !== null) return gap ? 0.75 : 1;
  return gap ? 0.45 : 0.8;
}
/** An opening counts when the way through it is hardly longer than the way through the wall (m). */
export const DETOUR = 6;
export const gapBetween = (me: Spot, it: Spot, openings: readonly { x: number; z: number }[]) => {
  const straight = Math.hypot(me.x - it.x, me.z - it.z);
  return openings.some((o) => Math.hypot(me.x - o.x, me.z - o.z) + Math.hypot(o.x - it.x, o.z - it.z) < straight + DETOUR);
};
/** How far behind you something is: 0 in front and beside you, 1 straight behind. Right at your ear there is no behind. */
export function behind(ears: { at: Spot; ahead: Spot }, it: Spot): number {
  const x = it.x - ears.at.x, y = it.y - ears.at.y, z = it.z - ears.at.z, L = Math.hypot(x, y, z), a = Math.hypot(ears.ahead.x, ears.ahead.y, ears.ahead.z);
  return L < 0.3 || !a ? 0 : Math.max(0, -(x * ears.ahead.x + y * ears.ahead.y + z * ears.ahead.z) / (L * a)) * Math.min(1, L - 0.3);
}
/** The high notes go first (dB, for everything above `HIGHS`). They are never quite gone: glass that breaks two houses off is still heard. Your own head does a little of it to what is behind you, which is all that tells it from what is in front of you on plain speakers. */
export const HIGHS = 500;
export const darker = (dull: number, back = 0, fine = false) => -15 * Math.min(1, Math.max(0, dull)) ** 0.8 - (fine ? 2.5 : 5) * back;
/** And it is a bit quieter: never louder than it was. */
export const levelOf = (dull: number) => 1 - 0.4 * Math.min(1, Math.max(0, dull));

/** How much of a sound is all round you instead of at its spot (0 to 1), so that no ear is ever left with nothing. */
export const ROUND = 0.24;
/** Something big, like a river: beside you it is everywhere, and from afar it lies in one direction. */
export const spread = (far: number, big: number) => ROUND + (0.9 - ROUND) * Math.max(0, 1 - far / big);
/** What goes to the spot and what goes to both ears. Straight ahead they add up to what it was without a direction. The exact kind never leaves an ear with nothing, so hardly any of it has to be all round you. */
export const shares = (round: number, fine = false) => (fine ? { there: (1 - round / 3) * 1.2, both: round / 3 } : { there: (1 - round) * Math.SQRT2, both: round });
/** The exact kind is made for headphones: low notes hardly lean to a side on speakers. This leans them over a little more. */
export const LEAN = 0.3;
/** -1: straight to your left. 1: straight to your right. */
export function side(ears: { at: Spot; ahead: Spot; up: Spot }, it: Spot): number {
  const { ahead: a, up: u, at } = ears, x = it.x - at.x, y = it.y - at.y, z = it.z - at.z, L = Math.hypot(x, y, z), rx = a.y * u.z - a.z * u.y, ry = a.z * u.x - a.x * u.z, rz = a.x * u.y - a.y * u.x, R = Math.hypot(rx, ry, rz);
  return L < 0.3 || !R ? 0 : Math.max(-1, Math.min(1, (x * rx + y * ry + z * rz) / (L * R)));
}

/** So many sounds at once get the slow, exact kind of direction. The rest only have a left and a right. */
export const EXACT = 6;
/** `running`: how far off those are that have it now (m). Null: it does not get it. Otherwise, whose turn is over (-1: nobody's). */
export function exact(running: readonly number[], far: number, most = EXACT): number | null {
  if (running.length < most) return -1;
  let last = 0; for (let i = 1; i < running.length; i++) if (running[i] > running[last]) last = i;
  return running[last] > far ? last : null;
}

export type Room = 'open' | 'wood' | 'shop' | 'hall' | 'cellar';
export type Walls = { /** m² */ floor: number; high: number; /** How far the floor lies under the ground outside (m). */ under: number; hard: boolean };
/** Rooms with carpets, sofas and shelves full of paper (`world/lay.ts` says what a room is): they swallow most of it. */
export const SOFT: ReadonlySet<string> = new Set(['living', 'bedroom', 'kitchen', 'office', 'books', 'tavern', 'thrift']);
/** From this much air on a room is a hall (m³): the fire engines' bay, the grocery, the theater. */
const ROOMY = 500;
/** What kind of room you are in. */
export function roomOf(w: Walls | null): Room {
  if (!w) return 'open';
  if (w.under > 1.2) return 'cellar';
  if (w.hard && w.floor * w.high > ROOMY) return 'hall';
  return w.hard ? 'shop' : 'wood';
}
/** How it answers: how long (s), how bright (Hz), how loud next to the sound itself (0.3 is 10 dB under it), and how soon the first wall answers (s). */
export type Answer = { long: number; bright: number; loud: number; first: number };
export const ANSWERS: Record<Exclude<Room, 'open'>, Answer> = {
  wood: { long: 0.32, bright: 3200, loud: 0.24, first: 0.006 },
  shop: { long: 0.75, bright: 5200, loud: 0.28, first: 0.011 },
  hall: { long: 1.6, bright: 4300, loud: 0.36, first: 0.021 },
  cellar: { long: 0.65, bright: 1300, loud: 0.34, first: 0.008 },
};
/** A room's answer to one clap, for the left and the right ear: a few early walls, then a tail that gets darker as it dies. All of it together is as loud as the clap itself. */
export function clap(a: Answer, rate: number, rnd: () => number): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const n = Math.max(1, Math.floor(a.long * rate)), side = () => {
    const d = new Float32Array(n); let low = 0;
    for (let i = Math.floor(a.first * rate); i < n; i++) {
      const t = i / n, bright = a.bright * (1 - 0.65 * t), k = 1 - Math.exp((-2 * Math.PI * bright) / rate);
      low += (rnd() * 2 - 1 - low) * k; d[i] = low * 10 ** (-3 * t) * (1 - t);
    }
    const peak = d.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-6);
    for (let j = 0; j < 5; j++) { const i = Math.floor((a.first * (1 + j * 0.8 + rnd() * 0.6)) * rate); if (i < n) d[i] += peak * (1.6 - 0.25 * j) * (rnd() < 0.5 ? -1 : 1); }
    let all = 0; for (const v of d) all += v * v; const k = 1 / Math.sqrt(all || 1); for (let i = 0; i < n; i++) d[i] *= k; return d;
  };
  return [side(), side()];
}

/** How loud each gun is. A pistol is the small one: about half a shotgun. */
export const LOUD = { pistol: 0.42, pump: 0.85, shotgun: 1, rifle: 0.85 } as const;
/** What comes back from the hills round the valley: when (s), how much of it, how long it is smeared out (s), and how far to the left or right (-1 to 1). The further off, the duller. */
export const SLOPES = [
  { at: 0.34, much: 1, smear: 0.1, side: -0.5 }, { at: 0.58, much: 0.7, smear: 0.14, side: 0.7 },
  { at: 0.97, much: 0.45, smear: 0.2, side: -0.8 }, { at: 1.45, much: 0.28, smear: 0.28, side: 0.35 },
] as const;
/** All of it together next to the shot. */
export const HILLS = 0.03;
/** The hills' answer to one clap, for the left and the right ear. Nothing at all before the first of them. */
export function echoes(rate: number, rnd: () => number): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const last = SLOPES[SLOPES.length - 1], n = Math.ceil((last.at + last.smear * 4) * rate), ears = [new Float32Array(n), new Float32Array(n)] as [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>];
  for (const s of SLOPES) {
    const from = Math.floor(s.at * rate), long = Math.floor(s.smear * 3.5 * rate), k = 1 - Math.exp((-2 * Math.PI * (1500 / (1 + 2 * s.at))) / rate), one = new Float32Array(long); let low = 0, all = 0;
    for (let i = 0; i < long; i++) { const t = i / rate / s.smear; low += (rnd() * 2 - 1 - low) * k; one[i] = low * Math.min(1, t * 4) * Math.exp(-t * 1.6) * (1 - i / long); all += one[i] ** 2; }
    const m = s.much / Math.sqrt(all || 1); for (let e = 0; e < 2; e++) { const g = m * Math.sqrt((1 + (e ? s.side : -s.side)) / 2); for (let i = 0; i < long && from + i < n; i++) ears[e][from + i] += one[i] * g; }
  }
  return ears;
}
