/** Building: the piece in your hands, where it would go, putting it up and taking it down. The rules are in `pieces.ts`. */
import { Group, type Material, type PerspectiveCamera } from 'three/webgpu';
import type { Solid, Vec } from '../gun/cast';
import type { Pack } from '../loot/loot';
import { GOAL_IDS, type GoalId } from '../life/goals';
import type { Pt } from '../land/valley/types';
import type { Sheet } from '../hud/thumbs';
import { createBuilds, createDraft, createGrid, stageOf } from './buildView';
import { createCatalogue, pickKey, type Pick } from './catalogue';
import { FROM_PAINT, WAITING, known, lockOf, nextUp, row, stands, stretch, supported, toLearn, total } from './plans';
import { BUILT, COSTS, KINDS, NAMES, REACH, at, falls, fresh, wear, worn, groundUnder, into, isRoof, isWall, over, painted, place, pointed, skinsOf, type Cost, type Kind, type Land, type Piece, type Plan, type Try } from './pieces';
import { PAINTS } from './skins';
import { flight, mend, mends, refund, siegeOf, sound, strike, type Siege } from './siege';
import { standsOf } from './stand';

export type Keys = { put: string; down: string; turn: string; menu: string; look: string; paint: string; snap: string; copy: string; hammer: string; out: string };
type Told = { land: Land; pack: Pack; /** Something went up or came down. */ changed(near: Piece[]): void; say(text: string): void; /** The hammer lands. */ knock(up: boolean): void; /** A pencil on wood, and a page turning. */ mark(): void; tick(): void; /** What there is to build with, here and in your boxes near by, and taking some of it. */ stock(): Cost; pay(c: Cost): boolean; /** Is the button still held: to drag a row, and to go on hammering? */ holds(what: 'put' | 'hammer'): boolean; /** The goals you have reached: they teach you to build. */ done: ReadonlySet<GoalId>; /** Has either of you a hammer? */ tool(): boolean; /** Who builds along with you, or null. */ helper(): string | null; keys(): Keys; /** Somebody is in the way of it. */ manned(p: Piece): boolean };
/** One blow of the hammer (s). */
const HAMMERLESS = 'You need a hammer to put it up. Search houses for one', BLOW = 0.42, ALL_GOALS: ReadonlySet<GoalId> = new Set(GOAL_IDS);

export async function createBuilder(root: HTMLElement, book: HTMLElement, houses: Piece[][], kept: Piece[], planned: Piece[], changed: unknown, material: Material, o: Told) {
  const town = houses.flat(), of = new Map(houses.flatMap((h, i) => h.map((p) => [p, i] as const))), was = fresh(town); wear(town, changed);
  const all: Piece[] = [...town, ...kept], view = createBuilds(material, o.land.heightAt), plan: Plan = { kind: 'foundation', mat: 0, paint: 0, turn: 0, yaw: 0 };
  /** What is drawn but not built, and how often anything changed. */
  let plans: Piece[] = supported(planned.slice(0, WAITING), all), stamp = 0, both: Piece[] = [...all, ...plans];
  const good = createDraft(o.land.heightAt, '#f3ead6', 0.2), bad = createDraft(o.land.heightAt, '#d8553f', 0.22), waits = createDraft(o.land.heightAt, '#8fc0e6', 0.13), grid = createGrid(o.land.heightAt), ghost = new Group(); ghost.add(good.object, bad.object, waits.object, grid.object);
  /** What you last chose for walls, roofs and floors, each on its own. */
  const last: Record<'wall' | 'roof' | 'floor', { mat: number; paint: number }> = { wall: { mat: 1, paint: 0 }, roof: { mat: 2, paint: 0 }, floor: { mat: 0, paint: 0 } }, group = (k: Kind) => (isWall(k) ? 'wall' : isRoof(k) ? 'roof' : 'floor');
  const stand = standsOf(all, o.land.heightAt, (p) => of.get(p) ?? -1); let siege: Siege | null = null, on = false, free = false, now: Try | null = null, target: Piece | null = null, blow = 0, told = '', from = '', drag: { first: Piece; list: Try[] } | null = null, pics: Sheet<string> | null = null; const recent: Pick[] = [];
  const replan = (list: Piece[]) => { plans = supported(list, all); both = [...all, ...plans]; stamp++; waits.show(plans, both, stamp); };
  view.show(all); replan(plans);
  const redo = (changed: Piece[]) => { stand.again(changed); siege = null; view.show(all, changed); o.changed(changed); replan(plans); };
  /** A doorway with its door gone: there is nothing in it to look at. */
  const near = (eye: Vec, d: Vec) => all.find((p) => p.kind === 'door' && p.gone && Math.abs(eye.y - p.y - 1.2) < 1.6 && [0.5, 1, 1.5, 2].some((t) => { const q = into(p, eye.x + d.x * t, eye.z + d.z * t); return Math.abs(q.u) < 0.7 && Math.abs(q.v) < 0.4; })) ?? null;
  const lock = (k: Kind, mat: number) => (free ? null : lockOf(k, mat, o.done)), paintLock = () => !free && !o.done.has(FROM_PAINT);
  const choose = (k: Kind, mat = last[group(k)].mat, paint = last[group(k)].paint) => { plan.kind = k; plan.turn = 0; plan.mat = free ? mat : known(k, mat, o.done); plan.paint = painted(k) && !paintLock() ? paint : 0; last[group(k)] = { mat: plan.mat, paint: plan.paint }; drag = null; }; choose('foundation');
  const catalogue = createCatalogue(book, {
    now: () => ({ plan, recent, lock: (k, m) => { const g = lock(k, m); return g && toLearn(g); }, paintLock: paintLock() ? toLearn(FROM_PAINT) : null, have: o.stock(), free, note: free || o.tool() ? '' : HAMMERLESS, keys: { pick: o.keys().put, shut: o.keys().menu, scroll: o.keys().turn } }),
    pick: (p) => { choose(p.kind, p.mat, p.paint); o.mark(); }, tick: () => o.tick(),
  });
  const try_ = (k: Kind) => { const g = lock(k, known(k, last[group(k)].mat, o.done)); if (g) { o.say(`${NAMES[k]}. ${toLearn(g)}`); return false; } choose(k); return true; };
  /** The button went down: a row starts here, and grows while you hold it. */
  const put = () => { if (drag || !now) return; if (now.no) return o.say(now.no); drag = { first: { ...now.piece }, list: [now] }; };
  /** The button is up: all of it goes on the plan. */
  const lay = () => {
    const list = drag!.list.filter((t) => !t.no).map((t) => ({ ...t.piece })); drag = null; now = null; if (isWall(plan.kind)) plan.turn = 0;
    if (!list.length) return;
    const p = { kind: plan.kind, mat: plan.mat, paint: plan.paint }, k = recent.findIndex((q) => pickKey(q.kind, q.mat) === pickKey(p.kind, p.mat)); if (k >= 0) recent.splice(k, 1); recent.unshift(p); recent.length = Math.min(6, recent.length);
    if (free) { const go = list.filter((q) => !o.manned(q)); if (!go.length) return o.say('Somebody is in the way'); all.push(...go); redo(go); return o.knock(true); }
    if (plans.length + list.length > WAITING) return o.say('That is a lot to build. Finish some of it first');
    replan([...plans, ...list]); o.mark();
  };
  /** One from the plan goes up. Why not, or null. */
  const raise = (p: Piece): string | null => {
    if (!free && !o.tool()) return HAMMERLESS;
    if (!plans.includes(p)) return 'It is not on the plan'; if (!stands(p, all)) return 'Build what holds it up first'; if (o.manned(p)) return 'Somebody is in the way';
    const c = COSTS[p.kind]; if (!free && !o.pay(c)) return `It takes ${c.plank} planks and ${c.nails} nails`;
    plans = plans.filter((q) => q !== p); all.push(p); redo([p]); return null;
  };
  /** Your own hammer: the one you look at, or the next one near you. */
  const hammer = (eye: Vec, quiet = false) => {
    if (!free && !o.tool()) { if (!quiet) o.say(HAMMERLESS); return true; }
    if (blow > 0) return true; const p = target && plans.includes(target) && stands(target, all) ? target : nextUp(plans.filter((q) => Math.hypot(q.x - eye.x, q.z - eye.z) < 5.5), all, eye, (q) => !o.manned(q)); if (!p) return false;
    const no = raise(p); if (no) { if (!quiet) o.say(no); } else { blow = BLOW; target = null; o.knock(true); } return true;
  };
  const down = () => {
    if (drag) { drag = null; return; }
    const p = target; if (!p || blow > 0) return;
    if (plans.includes(p)) { replan(plans.filter((q) => q !== p)); target = null; return o.mark(); }
    if (p.town) return o.say('This one belongs to the town');
    if (!free && !o.tool()) return o.say(HAMMERLESS);
    if (falls(p, all).length) return o.say('Something stands on it. Take that down first');
    const c = refund(p); // what is beaten up gives back less
    if (!free) { if (o.pack.room('plank') < c.plank || o.pack.room('nails') < c.nails) return o.say('Your pack is too full for the planks'); if (c.plank) o.pack.add({ id: 'plank', n: c.plank }); if (c.nails) o.pack.add({ id: 'nails', n: c.nails }); }
    all.splice(all.indexOf(p), 1); target = null; blow = BLOW; redo([p]); o.knock(false);
  };
  const cost = (c: Cost) => `${c.plank} planks, ${c.nails} nails`;
  const tell = () => {
    if (catalogue.on) { if (told) { root.replaceChildren(); told = ''; } return; }
    const k = o.keys(), have = o.stock(), laid = drag ? drag.list.filter((t) => !t.no) : [], c = drag ? total(laid.map((t) => t.piece)) : COSTS[plan.kind], all_ = total(plans), who = o.helper(), short = !free && (have.plank < all_.plank || have.nails < all_.nails), enough = free || (have.plank >= c.plank && have.nails >= c.nails);
    const skin = skinsOf(plan.kind)[plan.mat].name, mine = target && plans.includes(target), no = drag ? '' : now?.no ?? (now || plan.kind === 'foundation' ? '' : 'Look at where it should go'), key = [plan.kind, plan.mat, plan.paint, plan.loose, have.plank, have.nails, free, o.tool(), no, laid.length, drag?.list.length, plans.length, who, mine, target && `${target.kind}${target.town}`, ...Object.values(k)].join('|');
    if (key === told) return; told = key;
    const make = (tag: string, into: HTMLElement, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; into.append(e); return e; };
    root.replaceChildren();
    const help = make('div', root, '', 'keys'), add = (b: string, t: string) => { const e = make('p', help, t); e.prepend(Object.assign(document.createElement('b'), { textContent: b })); };
    if (drag) { add(k.put, 'let go to mark them out'); add(k.down, 'never mind'); } else {
      add(k.put, 'mark it out, hold for a row'); add(k.turn, 'turn it'); add(k.menu, 'build menu'); add(k.snap, plan.loose ? 'snapping is off' : 'snapping is on'); if (plans.length) add(k.hammer, 'hammer it up, hold to go on');
      if (target && !target.town) add(k.down, mine ? 'rub it out' : `take the ${NAMES[target.kind].toLowerCase()} down`); if (target) add(k.copy, 'the same again'); add(k.look, 'material'); if (painted(plan.kind) && !paintLock()) add(k.paint, 'paint'); add(k.out, 'stop');
    }
    if (no) make('p', root, no, 'no');
    const what = make('div', root, '', 'what'); make('strong', what, `${drag && laid.length > 1 ? `${laid.length} x ` : ''}${NAMES[plan.kind]}`); make('span', what, painted(plan.kind) && plan.paint ? `${skin}, ${PAINTS[plan.paint].name.toLowerCase()}` : skin); make('span', what, free ? 'Free, for testing' : cost(c), enough ? '' : 'short'); if (!free) make('span', what, `You have ${have.plank} and ${have.nails}`, 'have');
    const row_ = make('div', root, '', 'kinds'); KINDS.forEach((q, i) => { const m = known(q, last[group(q)].mat, free ? ALL_GOALS : o.done), e = make('div', row_, '', `${q === plan.kind ? 'on' : ''}${lock(q, m) ? ' locked' : ''}`), css = pics?.get(pickKey(q, m)); const i_ = make('i', e); if (css) i_.style.background = css; make('b', e, String(i + 1)); });
    if (plans.length) make('p', root, `${plans.length} marked out, ${cost(all_)}. ${!free && !o.tool() ? HAMMERLESS : short ? `Short of ${[[all_.plank - have.plank, 'planks'], [all_.nails - have.nails, 'nails']].filter(([n]) => (n as number) > 0).map(([n, t]) => `${n} ${t}`).join(' and ')}` : who ? `${who} is building` : 'Hammer them up yourself'}`, `queue${short ? ' short' : ''}`);
  };
  return {
    object: view.object, ghost, all, plan, get plans() { return plans; }, /** The build menu is open. */ get book() { return catalogue.on; }, finish: raise,
    /** The pictures for the menu are ready. */ dress(p: Sheet<string>) { pics = p; catalogue.dress(p); told = ''; },
    get on() { return on; }, get stand() { return stand; }, /** The rooms and the ways into them. */ get siege() { return (siege ??= siegeOf(all, o.land.heightAt)); }, get now() { return now; }, get target() { return target; }, get solids(): Solid[] { return stand.solids; },
    get free() { return free; }, set free(v: boolean) { free = v; },
    /** 0 to 1 through a blow of the hammer, or null. */
    get blow() { return blow > 0 ? 1 - blow / BLOW : null; },
    /** What has happened to the town's own doors and windows. */
    town: () => worn(all, was),
    mine: () => all.filter((p) => !p.town),
    open(yaw: number) { on = true; plan.yaw = Math.round(yaw / (Math.PI / 12)) * (Math.PI / 12); told = ''; root.hidden = false; document.body.classList.add('building'); choose(plan.kind); catalogue.open(); },
    close() { on = false; now = target = null; drag = null; blow = 0; catalogue.close(); good.show([], all, 0); bad.show([], all, 0); grid.show(null); root.hidden = true; document.body.classList.remove('building'); },
    choose: (k: Kind) => { if (try_(k)) catalogue.close(); }, down, hammer,
    put: () => (catalogue.on ? catalogue.click() : put()),
    /** The build menu, open or shut; the pointer in it; its pages. */
    menu() { drag = null; if (catalogue.on) catalogue.close(); else catalogue.open(); o.tick(); }, point: catalogue.move, page: catalogue.turn,
    /** The wheel. */
    turn(way = 1) { if (catalogue.on) return catalogue.scroll(way); if (drag) return; plan.turn = (plan.turn + way + 72) % 72; o.tick(); },
    snap() { plan.loose = !plan.loose; plan.turn = 0; o.tick(); o.say(plan.loose ? 'Snapping is off: a foundation goes right where you look' : 'Snapping is on: foundations line up with the grid'); },
    /** The same as the one you look at. */
    copy() { const p = target; if (!p) return; const g = lock(p.kind, p.mat); if (g) return o.say(toLearn(g)); choose(p.kind, p.mat, p.paint); o.mark(); },
    skin() { const n = skinsOf(plan.kind).length; do plan.mat = (plan.mat + 1) % n; while (lock(plan.kind, plan.mat)); last[group(plan.kind)].mat = plan.mat; o.tick(); },
    paint() { if (painted(plan.kind) && !paintLock()) { plan.paint = (plan.paint + 1) % PAINTS.length; last.wall.paint = plan.paint; o.tick(); } },
    /** The next one for somebody else to build from where they stand, or null: nothing to do, or nothing to do it with. */
    next(from: Pt, not: (p: Piece) => boolean): Piece | null { if (!plans.length || (!free && !o.tool())) return null; const have = free ? { plank: 1e9, nails: 1e9 } : o.stock(); return nextUp(plans, all, from, (p) => !not(p) && COSTS[p.kind].plank <= have.plank && COSTS[p.kind].nails <= have.nails && !o.manned(p)); },
    /** Puts up a whole lot at once. For testing. */
    raise(list: Piece[]) { all.push(...list); redo(list); },
    /** Out of whatever is in your hands right now. */
    update(dt: number, eye: Vec, d: Vec, camera: PerspectiveCamera) {
      view.update(dt, camera); if (!on) return;
      blow = Math.max(0, blow - dt);
      if (catalogue.on) { now = target = null; good.show([], all, 0); bad.show([], all, 0); grid.show(null); return tell(); }
      if (o.holds('hammer')) hammer(eye, true);
      target = drag ? null : pointed(both, eye, d);
      if (drag) {
        const s = stretch(drag.first, eye, d); drag.list = row(drag.first, s, both, o.land); now = null;
        if (!o.holds('put')) lay();
      } else {
        now = place(plan, both, eye, d, o.land); if (now?.no === BUILT) now = null;
        if (now && isWall(plan.kind) && now.from !== from) { if (plan.turn && from) { plan.turn = 0; now = place(plan, both, eye, d, o.land); } from = now?.from ?? ''; }
      }
      const list = drag ? drag.list : now ? [now] : [];
      good.show(list.filter((t) => !t.no).map((t) => t.piece), both, stamp); bad.show(list.filter((t) => t.no).map((t) => t.piece), both, stamp); grid.show(!plan.loose && plan.kind === 'foundation' ? (list[0]?.piece ?? null) : null); tell();
    },
    /** The door you are looking at from near enough. */
    door(eye: Vec, d: Vec): Piece | null {
      let best: Piece | null = null, least = 2.2;
      for (const p of all) {
        if (p.kind !== 'door' || p.gone || Math.abs(p.x - eye.x) > 4 || Math.abs(p.z - eye.z) > 4 || Math.abs(eye.y - p.y - 1.2) > 1.6) continue;
        for (const [u, v] of p.open ? [[-0.6, -0.4], [-0.6, -0.8], [-0.6, -1.2]] : [[-0.35, -0.1], [0, -0.1], [0.35, -0.1]]) { const q = at(p, u, v), x = q.x - eye.x, z = q.z - eye.z, t = x * d.x + z * d.z, flat = Math.hypot(d.x, d.z) || 1, far = t / flat; if (far > 0 && far < least && Math.hypot(x - (d.x / flat) * far, z - (d.z / flat) * far) < 0.3) { least = far; best = p; } }
      }
      return best;
    },
    swing(p: Piece) { p.open = !p.open; stand.again([p]); siege = null; o.changed([p]); },
    /** One of the dead hits it. What gave way, and what is gone. */
    hit(p: Piece, by: number) {
      const was = stageOf(p), { gave, down } = strike(p, all, by); view.jolt(p);
      if (down.length) { const gone = new Set(down); all.splice(0, all.length, ...all.filter((q) => !gone.has(q))); redo(down); } else if (gave) redo([p]); else { siege?.struck(); if (stageOf(p) !== was) view.show(all, [p]); }
      return { gave, down };
    },
    /** What you are looking at from near enough that needs mending. */
    worn(eye: Vec, d: Vec): Piece | null {
      const p = pointed(all, eye, d); if (!p) return near(eye, d);
      const q = into(p, eye.x, eye.z), far = Math.hypot(Math.max(0, Math.abs(q.u) - p.w / 2), Math.max(0, Math.abs(q.v) - p.d / 2)); return far < 2 && mends(p) ? p : near(eye, d);
    },
    mend(p: Piece) { mend(p); redo([p]); },
    stairs: (from: Vec, to: Vec) => flight(all, from, to), sound,
    warm(yes: boolean) { const p: Piece = all[0] ?? { kind: 'foundation', x: 0, y: 0, z: 0, yaw: 0, w: 3, d: 3, mat: 0, paint: 0, up: 0, open: false }; for (const g of [good, bad]) g.show(yes ? [p] : [], all, 0); waits.show(yes ? [p] : plans, both, yes ? -1 : stamp); grid.show(yes ? p : null); },
    /** How low the ground gets under a cabin. */
    level: (list: Piece[]) => Math.max(...list.filter((p) => p.kind === 'foundation').map((p) => groundUnder(p, o.land.heightAt).hi)),
    inside: (p: Piece, x: number, z: number, y: number) => Math.abs(y - p.y) < 2 && over(p, x, z, 0.35) && REACH > 0,
  };
}
export type Builder = Awaited<ReturnType<typeof createBuilder>>;
