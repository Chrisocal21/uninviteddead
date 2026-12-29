/**
 * The controller: what its sticks, triggers and buttons mean. Pure rules, no page. Which controller to listen to, and the shaking on rough ground, are from Chris's Project Baja (`gamepad.js`).
 * The usual places: walking and shooting like Call of Duty and Battlefield, driving like GTA and racing games. A code is a button's name, or its name and `+` for holding it.
 */
import type { Action, Binds } from './keys';

/** In the order browsers number them, Xbox names. */
export const BUTTONS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', 'Up', 'Down', 'Left', 'Right'] as const;
export type Button = (typeof BUTTONS)[number];
/** Holding a button this long is not a tap any more (s). */
export const HOLD = 0.3;
type Raw = { index: number; id: string; connected: boolean; mapping: string; axes: readonly number[]; buttons: readonly { pressed: boolean; value: number }[] };

/** The one last used, or else a normal one. The first in the list can be a headset or a driver that never moves. */
export function choose<P extends Raw>(all: readonly (P | null)[], last: number): P | null {
  const here = all.filter((p): p is P => !!p && p.connected), live = here.find((p) => p.buttons.some((b) => b.pressed || b.value > 0.5) || p.axes.slice(0, 4).some((a) => Math.abs(a) > 0.5));
  return live ?? here.find((p) => p.index === last) ?? here.find((p) => p.mapping === 'standard') ?? here[0] ?? null;
}
/** A stick, with nothing in the middle and all of it before the rim. It keeps its direction. */
export function stick(x: number, y: number, dead: number) {
  const r = Math.hypot(x, y); if (r <= dead) return { x: 0, y: 0 };
  const k = Math.min(1, (r - dead) / (0.95 - dead)) / r; return { x: x * k, y: y * k };
}
export type Hands = { move: { x: number; y: number }; look: { x: number; y: number }; /** 0 to 1. */ left: number; right: number; down: Set<Button> };
export const STILL: Hands = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, left: 0, right: 0, down: new Set() };
export function read(p: Raw, dead: number): Hands {
  const a = (i: number) => p.axes[i] ?? 0, pull = (i: number) => { const b = p.buttons[i], v = b ? Math.max(b.value, Number(b.pressed && !b.value)) : 0; return v < 0.06 ? 0 : Math.min(1, (v - 0.06) / 0.9); };
  return { move: stick(a(0), a(1), dead), look: stick(a(2), a(3), dead), left: pull(6), right: pull(7), down: new Set(BUTTONS.filter((_, i) => (i === 6 || i === 7 ? pull(i) > 0.3 : p.buttons[i]?.pressed))) };
}
export const moving = (h: Hands) => h.down.size > 0 || [h.move.x, h.move.y, h.look.x, h.look.y].some((v) => Math.abs(v) > 0.2) || h.left > 0.2 || h.right > 0.2;

/** What can be changed: what it is called, and its usual buttons. */
type Rows = Partial<Record<Action, [string, string, string]>>;
export const ON_FOOT = {
  fire: ['Fire, swing', 'RT', ''], aim: ['Aim', 'LT', ''], reload: ['Reload', 'X', ''], search: ['Search, gather, cook, save, get in the truck', 'X+', ''],
  jump: ['Jump, climb', 'A', ''], crouch: ['Crouch', 'B', ''], crawl: ['Crawl', 'B+', ''], run: ['Run', 'L3', ''], bash: ['Hit with the gun', 'R3', ''],
  swap: ['Next weapon, next choice', 'Y', ''], melee: ['Knife or hatchet', 'RB', ''], heal: ['Whatever you need most', 'LB', ''],
  call: ['Call your companion or have them wait. Hold for their menu', 'Up', ''], make: ['Make, lay out, roll up a bedroll', 'Down', ''], light: ['Flashlight', 'Down+', ''], eat: ['Eat or drink', 'Left', ''], medicine: ['Use medicine', 'Right', ''], build: ['Build with your hammer', 'Right+', ''], pack: ['Look in your pack', 'View', ''],
} as const satisfies Rows;
export const DRIVING = {
  jump: ['Hand brake', 'A', 'RB'], crouch: ['Change the view', 'View', ''], leanRight: ['Get out', 'Y', ''], search: ['Glovebox, rock it free', 'X', ''], swap: ['Next choice', 'LB', ''], behind: ['Look behind', 'R3', ''],
  call: ['Have your companion get out. Hold for their menu', 'Up', ''], eat: ['Eat or drink', 'Left', ''], medicine: ['Use medicine', 'Right', ''], pack: ['Look in your pack', 'Down', ''], light: ['Headlights', 'Down+', ''],
} as const satisfies Rows;
export type Set_ = Partial<Binds>;
export type Pads_ = { foot: Set_; truck: Set_ };
const usual = (rows: Rows) => Object.fromEntries(Object.entries(rows).map(([a, [, x, y]]) => [a, [x, y]])) as Set_;
export const usualPad = (): Pads_ => ({ foot: usual(ON_FOOT), truck: usual(DRIVING) });
/** These two do not change: under the steering column, and at the vehicle menu. */
export const WIRES: Set_ = { search: ['X', 'A'], leanRight: ['B', 'Y'], left: ['LT', 'Left'], right: ['RT', 'Right'] };
export const FIT: Set_ = { search: ['A', 'X'], leanRight: ['B', ''], forward: ['Up', ''], back: ['Down', ''], left: ['Left', ''], right: ['Right', ''] };
/** While the companion's menu is open these are its own, and every other button does what it did. */
export const talking = (base: Set_): Set_ => ({ ...Object.fromEntries(Object.entries(base).map(([a, codes]) => [a, codes.map((c) => (/^(A|B|X|Up|Down)\+?$/.test(c) ? '' : c))])), search: ['A', 'X'], leanRight: ['B', ''], call: ['Up', ''], swap: ['Down', ''] });
/** With a gun at your eye, the two buttons on the shoulders lean. */
export const aimed = (foot: Set_): Set_ => ({ ...Object.fromEntries(Object.entries(foot).map(([a, codes]) => [a, codes.map((c) => (/^[LR]B\+?$/.test(c) ? '' : c))])), leanLeft: ['LB', ''], leanRight: ['RB', ''] });
/** Why a button cannot be used, or null. */
export const refusedPad = (code: string) => (!BUTTONS.includes(code.replace('+', '') as Button) ? 'That is not a button.' : code.startsWith('Menu') ? 'That button opens the menu.' : null);

const actionAt = (s: Set_, code: string) => (Object.keys(s) as Action[]).find((a) => s[a]!.includes(code)) ?? null;
/** Taps and holds, turned into what they do. */
export class Presses {
  /** What is held down now. */
  readonly held = new Set<Action>();
  private since = new Map<Button, number>(); private long = new Set<Button>(); private spent = new Set<Button>();
  /** Whatever is down now does nothing until it is let go: a new page, or a new seat. */
  spend(down: ReadonlySet<Button>) { for (const b of down) this.spent.add(b); this.since.clear(); this.long.clear(); this.held.clear(); }
  /** What was pressed since last time. */
  update(dt: number, down: ReadonlySet<Button>, set: Set_): Action[] {
    const out: Action[] = []; this.held.clear();
    for (const b of BUTTONS) {
      const tap = actionAt(set, b), hold = actionAt(set, b + '+'), waits = tap !== null && hold !== null && tap !== 'crouch'; // down on one knee at once, and flat if you keep on
      if (!down.has(b)) { if (this.since.has(b) && waits && !this.long.has(b)) out.push(tap); this.since.delete(b); this.long.delete(b); this.spent.delete(b); continue; }
      if (this.spent.has(b)) continue;
      const t = this.since.has(b) ? this.since.get(b)! + dt : 0, first = !this.since.has(b); this.since.set(b, t);
      if (tap && !waits) { if (first) out.push(tap); this.held.add(tap); }
      if (hold && t >= HOLD) { if (!this.long.has(b)) out.push(hold); this.long.add(b); this.held.add(hold); }
    }
    return out;
  }
  /** Buttons that have just gone down, whatever they do. */
  fresh(down: ReadonlySet<Button>): Button[] { const out = [...down].filter((b) => !this.since.has(b) && !this.spent.has(b)); for (const b of BUTTONS) if (!down.has(b)) { this.since.delete(b); this.spent.delete(b); } else if (!this.spent.has(b)) this.since.set(b, 0); return out; }
  /** For choosing a new button: which one, once you let go of it or have held it. */
  code(dt: number, down: ReadonlySet<Button>): string | null {
    for (const b of BUTTONS) {
      if (!down.has(b)) { const had = this.since.has(b); this.since.delete(b); this.spent.delete(b); if (had) return b; continue; }
      if (this.spent.has(b)) continue;
      const t = (this.since.get(b) ?? -dt) + dt; this.since.set(b, t);
      if (t >= HOLD * 1.8) { this.spend(down); return b + '+'; }
    }
    return null;
  }
}
/** One way at a time through a list, by the stick or the arrows. It repeats while you keep on. */
export class Steps {
  private way: Button | null = null; private wait = 0; private off = false;
  spend() { this.off = true; }
  update(dt: number, h: Hands): Button | null {
    const { x, y } = h.move, way = (['Up', 'Down', 'Left', 'Right'] as const).find((b) => h.down.has(b)) ?? (Math.hypot(x, y) < 0.55 ? null : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'Right' : 'Left') : y > 0 ? 'Down' : 'Up');
    if (!way) { this.way = null; this.off = false; return null; }
    if (this.off) return null;
    if (way !== this.way) { this.way = way; this.wait = 0.4; return way; }
    if ((this.wait -= dt) > 0) return null;
    this.wait = 0.13; return way;
  }
}
/** How fast a stick turns you (radians a second): gentle in the middle for aiming, and faster still when you hold it at the rim. */
export class Turning {
  private full = 0;
  update(dt: number, look: { x: number; y: number }, s: { speed: number; aimSpeed: number; /** 0 to 1. */ aim: number; /** From `helpAt`. */ help: number; flip: boolean }) {
    const m = Math.min(1, Math.hypot(look.x, look.y)); if (!m) { this.full = 0; return { x: 0, y: 0 }; }
    this.full = m > 0.94 ? Math.min(1, this.full + dt / 0.35) : 0;
    const v = (m ** 1.8 * 2.7 * (1 + 0.6 * this.full * (1 - s.aim)) * s.speed * (1 + (0.42 * s.aimSpeed - 1) * s.aim) * s.help) / m;
    return { x: look.x * v, y: look.y * v * 0.62 * (s.flip ? -1 : 1) };
  }
}
/** Aim help: the stick turns slower while the sights cross somebody. Never aims for you. `off`: how far they are from the middle of your view (radians). */
export const helpAt = (off: number, far: number) => { const size = Math.atan2(0.42, Math.max(0.5, far)) + 0.012; return far > 45 ? 1 : 1 - 0.45 * Math.min(1, Math.max(0, (size * 1.6 - off) / (size * 0.6))); };
/** Rough ground and sliding, felt in your hands. */
export const shakeAt = (speed: number, loose: number, slip: number) => { const v = loose * 0.4 * Math.min(1, Math.abs(speed) / 12) + slip * 0.25; return v < 0.03 ? 0 : Math.min(0.7, v); };

const SONY: Partial<Record<Button, string>> = { A: 'Cross', B: 'Circle', X: 'Square', Y: 'Triangle', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', View: 'Create', Menu: 'Options' }, SHAPES: Partial<Record<Button, string>> = { A: '\u00d7', B: '\u25cb', X: '\u25a1', Y: '\u25b3' }, ARROWS: Partial<Record<Button, string>> = { Up: '\u2191', Down: '\u2193', Left: '\u2190', Right: '\u2192' };
export const isSony = (id: string) => /054c|dualsense|dualshock|playstation|^wireless controller/i.test(id);
/** What it says on the button. `small`: for where there is hardly any room. */
export function padName(code: string, sony: boolean, small = false): string {
  const b = code.replace('+', '') as Button, name = (small && (ARROWS[b] || (sony && SHAPES[b]))) || (/^(Up|Down|Left|Right)$/.test(b) ? `D-pad ${b.toLowerCase()}` : (sony && SONY[b]) || b);
  return code.endsWith('+') && !small ? `Hold ${name}` : name;
}
/** The nearest thing this way on the page, or -1. */
export function nearestTo(from: Box, all: Box[], way: Button): number {
  const mid = (b: Box) => ({ x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 }), a = mid(from), flat = way === 'Left' || way === 'Right', sign = way === 'Left' || way === 'Up' ? -1 : 1; let best = -1, least = Infinity;
  all.forEach((b, i) => {
    const m = mid(b), on = (flat ? m.x - a.x : m.y - a.y) * sign, side = Math.abs(flat ? m.y - a.y : m.x - a.x), rows = flat ? side < (from.bottom - from.top) / 2 + 2 : true;
    const cost = on + side * (flat ? 4 : 0.1); if (on > 3 && rows && cost < least) { least = cost; best = i; }
  });
  return best;
}
export type Box = { left: number; right: number; top: number; bottom: number };
