/** Building: the piece in your hands, where it would go, putting it up and taking it down. The rules are in `pieces.ts`. */
import { Group, type Material, type Object3D, type PerspectiveCamera } from 'three/webgpu';
import type { Solid, Vec } from '../gun/cast';
import type { Pack } from '../loot/loot';
import type { GoalId } from '../life/goals';
import type { Pt } from '../land/valley/types';
import type { Shapes } from '../world/things';
import { createBuilds, createDraft, createGrid, sample, stageOf, swatch } from './buildView';
import { SLOTS, createCatalogue, firstShots, groupOf, priceOf, slotOf, type Pick, type Sitter } from './catalogue';
import { FURN_IDS, furn, onPage, type Around, type FurnId, type Placed } from './furnish';
import { furnMesh } from './furnishView';
import { createPlacer, type PlacerTold, type Step } from './placer';
import { FROM_PAINT, WAITING, known, lockOf, nextUp, row, sight, stands, stretch, supported, toLearn, total } from './plans';
import { BUILT, NAMES, REACH, at, costOf, falls, fresh, keyOf, wear, worn, groundUnder, into, isDeck, isLow, isRoof, isWall, spotOf, lined, onEdge, over, painted, place, pointed, skinsOf, type Kind, type Land, type Piece, type Plan, type Try } from './pieces';
import { BEAMS, COVERS, FLOORS, LININGS, PAINTS, wallLook } from './skins';
import { flight, mend, mends, refund, siegeOf, sound, strike, type Siege } from './siege';
import { standsOf } from './stand';
import type { Studio } from './studio';
import { enough, lacking, lines, told, type Cost, type Stuff } from './stuff';
import type { ItemId } from '../loot/loot';

type Heard_ = { p: Piece; did: 'up' | 'down' | 'hit' | 'broke' | 'swung' | 'changed' };
export type Keys = { put: string; down: string; turn: string; menu: string; look: string; paint: string; snap: string; copy: string; change: string; hammer: string; undo: string; redo: string; out: string };
type Told = { land: Land; pack: Pack; /** Something went up or came down. */ changed(near: Piece[]): void; say(text: string): void; /** The hammer lands. */ knock(up: boolean): void; /** A pencil on wood, and a page turning. */ mark(): void; tick(): void; /** What there is to build with, here and in your boxes near by, and taking some of it. */ stock(): Record<Stuff, number>; pay(c: Cost): boolean; /** Is the button still held: to drag a row, and to go on hammering? */ holds(what: 'put' | 'hammer'): boolean; /** The goals you have reached: they teach you to build. */ done: ReadonlySet<GoalId>; /** Has either of you a hammer? */ tool(): boolean; /** Who builds along with you, or null. */ helper(): string | null; /** What you look at that was never yours, but comes apart: its name, what is in it, or why not. */ prop(): { name: string; about: string; can: boolean } | null; keys(): Keys; /** Somebody is in the way of it. */ manned(p: Piece): boolean;
  /** Furniture: what stands about, its shapes, and the world round it. */ things: Placed[]; shapes: Shapes; around: Around; me(): Vec; /** Some of it came, went or moved. */ furnished(near: { x: number; z: number }[]): void; /** These came down with the wall they hung on. */ fell(list: Placed[]): void; flames(): Object3D; hours(): number; power: PlacerTold['power']; lamps: PlacerTold['lamps']; exposure: PlacerTold['exposure']; /** Kinds of comfort where you stand, and how long a night there leaves you rested. */ cosy(): { n: number; rested: number } };
/** One blow of the hammer (s). */
const HAMMERLESS = 'You need a hammer to put it up. Search houses for one', BLOW = 0.42;
/** How many steps can be taken back. */
const STEPS = 60;
/** How far each is tipped toward you for its picture. */
const tip = (k: Kind) => (isDeck(k) ? 0.62 : isRoof(k) ? 0.5 : k === 'stairs' || k === 'steps' ? 0.4 : 0.24);

export async function createBuilder(root: HTMLElement, book: HTMLElement, houses: Piece[][], kept: Piece[], planned: Piece[], changed: unknown, material: Material, studio: Studio, o: Told) {
  const town = houses.flat(), of = new Map(houses.flatMap((h, i) => h.map((p) => [p, i] as const))), was = fresh(town); wear(town, changed);
  const all: Piece[] = [...town, ...kept], view = createBuilds(material, o.land.heightAt), plan: Plan & Pick = { kind: 'foundation', mat: 0, paint: 0, lining: 0, turn: 0, yaw: 0 };
  /** What is drawn but not built, and how often anything changed. */
  let plans: Piece[] = supported(planned.slice(0, WAITING), all), stamp = 0, both: Piece[] = [...all, ...plans];
  const good = createDraft(o.land.heightAt, '#f3ead6', 0.2), bad = createDraft(o.land.heightAt, '#d8553f', 0.22), waits = createDraft(o.land.heightAt, '#8fc0e6', 0.13), grid = createGrid(o.land.heightAt), ghost = new Group(); ghost.add(good.object, bad.object, waits.object, grid.object);
  /** What you last chose for walls, roofs, floors and posts, each on its own, and the piece on each number key. */
  const last: Record<ReturnType<typeof groupOf>, { mat: number; paint: number; lining: number }> = { wall: { mat: 1, paint: 0, lining: 0 }, roof: { mat: 2, paint: 0, lining: 0 }, floor: { mat: 0, paint: 0, lining: 0 }, beam: { mat: 0, paint: 0, lining: 0 } }, held: Kind[] = SLOTS.map((s) => s[0]);
  const stand = standsOf(all, o.land.heightAt, (p) => of.get(p) ?? -1); let siege: Siege | null = null, on = false, /** The build menu is still the one that came up with it: nothing picked yet. */ first = false, free = false, now: Try | null = null, target: Piece | null = null, blow = 0, shown = '', from = '', drag: { first: Piece; list: Try[]; from?: ReturnType<typeof sight> } | null = null, icons: ((id: ItemId) => string | null) | null = null;
  const replan = (list: Piece[]) => { plans = supported(list, all); both = [...all, ...plans]; stamp++; waits.show(plans, both, stamp); };
  const past: Step[] = [], ahead: Step[] = [];
  /** Remembers what you did, so you can take it back. */
  const step = (s: Step) => { past.push(s); if (past.length > STEPS) past.shift(); ahead.length = 0; };
  const home = createPlacer(o.things, material, o.shapes, { around: o.around, me: o.me, pay: o.pay, keep: (c) => keep(c), free: () => free, handless: (c) => (c.nails && !o.tool() ? HAMMERLESS : null), say: o.say, knock: o.knock, set: o.mark, step, changed: o.furnished, flames: o.flames, hours: o.hours, power: o.power, lamps: o.lamps, exposure: o.exposure }); view.object.add(home.object); ghost.add(home.ghost);
  view.show(all); replan(plans);
  /** Goes up whenever a piece came, went or changed. */ let turns_ = 0;
  /** `told`: it is so because the other player's game says so. Then they have the parts of whatever fell off it. */
  const settle = (changed: Piece[], told = false) => { turns_++; stand.again(changed); siege = null; view.show(all, changed); o.changed(changed); replan(plans); const { falls: fell } = home.settle(changed); if (fell.length && !told) o.fell(fell); };
  /** A doorway with its door gone: there is nothing in it to look at. */
  const near = (eye: Vec, d: Vec) => all.find((p) => p.kind === 'door' && p.gone && Math.abs(eye.y - p.y - 1.2) < 1.6 && [0.5, 1, 1.5, 2].some((t) => { const q = into(p, eye.x + d.x * t, eye.z + d.z * t); return Math.abs(q.u) < 0.7 && Math.abs(q.v) < 0.4; })) ?? null;
  const lock = (k: Kind, mat: number) => (free ? null : lockOf(k, mat, o.done)), paintLock = () => !free && !o.done.has(FROM_PAINT);
  /** One as you last made it, as far as you know how to. */
  const made = (kind: Kind): Pick => { const l = last[groupOf(kind)], some = !paintLock(); return { kind, mat: free ? l.mat : known(kind, l.mat, o.done), paint: painted(kind) && some ? l.paint : 0, lining: lined(kind) && some ? l.lining : 0 }; };
  const choose = (k: Kind, as: Partial<Pick> = {}) => { Object.assign(last[groupOf(k)], Object.fromEntries((['mat', 'paint', 'lining'] as const).flatMap((n) => (as[n] === undefined ? [] : [[n, as[n]]])))); if (k !== plan.kind) plan.turn = 0; Object.assign(plan, made(k)); held[slotOf(k)] = k; drag = null; home.choose(null); }; choose('foundation');
  const sit: Sitter = {
    piece: (p, inside) => { const g = new Group(), one = sample(p.kind, p.mat, p.paint, p.lining, material); one.rotation.set(tip(p.kind), inside ? Math.PI - 0.5 : p.kind === 'stairs' || p.kind === 'steps' ? -0.75 : -0.5, 0, 'XYZ'); g.add(one); return g; },
    swatch: (of, mat) => swatch(of === 'wall' ? wallLook(mat, 0) : of === 'lining' ? LININGS[mat].look! : (of === 'roof' ? COVERS : of === 'floor' ? FLOORS : BEAMS)[mat].look, material),
    thing: (id) => { const g = new Group(), one = furnMesh(id, material, o.shapes), { fit, flat } = furn(id); one.rotation.set(flat ? 0.75 : fit === 'wall' ? 0.08 : 0.3, fit === 'wall' ? -0.3 : -0.55, 0, 'XYZ'); g.add(one); return g; },
  };
  const catalogue = createCatalogue(book, {
    now: () => ({ plan, made, lock: (k, m) => { const g = lock(k, m); return g && toLearn(g); }, paintLock: paintLock() ? toLearn(FROM_PAINT) : null, have: o.stock(), free, note: free || o.tool() ? '' : HAMMERLESS, keys: { pick: o.keys().put, shut: o.keys().menu, scroll: o.keys().turn } }),
    pick: (p) => { choose(p.kind, p); o.mark(); }, furnish: (id) => { home.choose(id); o.mark(); }, home: () => ({ id: home.id, count: home.all.length, ...o.cosy() }), tick: () => o.tick(), studio, sit, icon: (id) => icons?.(id) ?? null,
  });
  const try_ = (k: Kind) => { const g = lock(k, made(k).mat); if (g) { o.say(`${NAMES[k]}. ${toLearn(g)}`); return false; } choose(k); return true; };
  const drop_ = (list: Piece[]) => replan(plans.filter((q) => !list.includes(q))), up = (list: Piece[]) => { all.push(...list); settle(list); }, off = (list: Piece[]) => { all.splice(0, all.length, ...all.filter((q) => !list.includes(q))); settle(list); };
  /** What would come down with all of these. */
  const leaning = (list: Piece[]) => { const rest = all.filter((q) => q === list[0] || !list.includes(q)); return list.length ? falls(list[0], rest) : []; };
  /** The button went down: a row starts here, and grows while you hold it. */
  const put = () => { if (drag || !now) return; if (now.no) return o.say(now.no); drag = { first: { ...now.piece }, list: [now] }; };
  /** The button is up: all of it goes on the plan. */
  const lay = () => {
    const list = drag!.list.filter((t) => !t.no).map((t) => ({ ...t.piece })); drag = null; now = null; if (onEdge(plan.kind)) plan.turn = 0;
    if (!list.length) return;
    if (free) {
      const go = list.filter((q) => !o.manned(q)); if (!go.length) return o.say('Somebody is in the way'); up(go);
      step({ back: () => { const here = go.filter((q) => all.includes(q)); if (leaning(here).length) return 'Something stands on it by now'; off(here); return null; }, again: () => { if (go.some((q) => o.manned(q))) return 'Somebody is in the way'; up(go); return null; } }); return o.knock(true);
    }
    if (plans.length + list.length > WAITING) return o.say('That is a lot to build. Finish some of it first');
    replan([...plans, ...list]); o.mark(); step({ back: () => { if (!list.some((q) => plans.includes(q))) return 'That is up by now. Take it down instead'; drop_(list); return null; }, again: () => { replan([...plans, ...list.filter((q) => !all.includes(q))]); return null; } });
  };
  /** One from the plan goes up. Why not, or null. */
  const raise = (p: Piece): string | null => {
    if (!free && !o.tool()) return HAMMERLESS;
    if (!plans.includes(p)) return 'It is not on the plan'; if (!stands(p, all)) return 'Build what holds it up first'; if (o.manned(p)) return 'Somebody is in the way';
    const c = costOf(p.kind, p.mat); if (!free && !o.pay(c)) return `It takes ${told(c)}`;
    plans = plans.filter((q) => q !== p); all.push(p); settle([p]); return null;
  };
  /** Your own hammer: the one you look at, or the next one near you. */
  const hammer = (eye: Vec, quiet = false) => {
    if (!free && !o.tool()) { if (!quiet) o.say(HAMMERLESS); return true; }
    if (blow > 0) return true; const far = (q: Piece) => Math.hypot(q.x - eye.x, q.z - eye.z), p = target && plans.includes(target) && stands(target, all) ? target : nextUp(plans.filter((q) => far(q) < REACH + 0.5), all, eye, (q) => !o.manned(q));
    if (!p) { if (!plans.some((q) => far(q) < 40)) return false; if (!quiet) o.say(plans.some((q) => far(q) < REACH) ? 'Something has to hold it up first' : 'Go closer to what you marked out'); return true; }
    const no = raise(p); if (no) { if (!quiet) o.say(no); } else { blow = BLOW; target = null; o.knock(true); } return true;
  };
  /** Into your pack. Why not, or null. */
  const keep = (c: Cost): string | null => { const full = lines(c).find(([s, n]) => o.pack.room(s) < n); if (full) return `Your pack is too full for the ${told({ [full[0]]: full[1] }).replace(/^\d+ /, '')}`; for (const [id, n] of lines(c)) o.pack.add({ id, n }); return null; };
  const undone = (p: Piece): string | null => {
    if (!all.includes(p)) return 'It is gone'; if (falls(p, all).length) return 'Something stands on it. Take that down first';
    const no = free ? null : keep(refund(p)); if (no) return no; off([p]); return null; // what is beaten up gives back less
  };
  const pull = () => {
    if (drag) { drag = null; return; } if (home.down() || home.id) return;
    const p = target; if (!p || blow > 0) return;
    if (plans.includes(p)) { drop_([p]); target = null; step({ back: () => { replan([...plans, p]); return null; }, again: () => { drop_([p]); return null; } }); return o.mark(); }
    if (p.town) return o.say('This one belongs to the town');
    if (!free && !o.tool()) return o.say(HAMMERLESS);
    const c = refund(p), no = undone(p); if (no) return o.say(no);
    target = null; blow = BLOW; o.knock(false); step({ back: () => { if (!stands(p, all)) return 'Nothing holds it up any more'; if (o.manned(p)) return 'Somebody is in the way'; if (!free && !o.pay(c)) return `It takes ${told(c)}`; up([p]); return null; }, again: () => undone(p) });
  };
  /** Down with what you look at. False when nothing of yours is there. */
  const down = (): boolean => { const had = !!drag || !!home.id || !!home.target || !!target; pull(); return had; };
  type Made = Partial<Pick & { hurt: number; gone: boolean; open: boolean }>;
  /** What the one you look at would be if you made it what is in your hands, and what that takes, or null if it cannot be. */
  const offer = (p: Piece): { to: Pick; need: Cost; back: Cost } | null => {
    const kind = onEdge(p.kind) && onEdge(plan.kind) ? plan.kind : groupOf(p.kind) === groupOf(plan.kind) ? p.kind : null; if (!kind || p.town || drag) return null;
    const to: Pick = { kind, mat: plan.mat, paint: painted(kind) ? plan.paint : 0, lining: lined(kind) ? plan.lining : 0 }; if (to.kind === p.kind && to.mat === p.mat && to.paint === p.paint && to.lining === (p.lining ?? 0)) return null;
    if (plans.includes(p) || (to.kind === p.kind && to.mat === p.mat)) return { to, need: {}, back: {} }; const c = costOf(kind, plan.mat), b = refund(p); return { to, need: lacking(c, b), back: lacking(b, c) };
  };
  const become = (p: Piece, m: Made) => { Object.assign(p, m); for (const k of ['lining', 'hurt', 'gone'] as const) if (!p[k]) delete p[k]; if (plans.includes(p)) replan(plans); else settle([p]); };
  /** Makes the one you look at what is in your hands, where it stands: another material, a window in place of a wall. */
  const change = () => {
    if (home.lift() || home.idle) return; const p = target, it = p && offer(p); if (!p || !it || blow > 0) return; const drawn = plans.includes(p), was: Made = { kind: p.kind, mat: p.mat, paint: p.paint, lining: p.lining ?? 0, hurt: p.hurt ?? 0, gone: !!p.gone, open: p.open }, anew = it.to.kind !== p.kind || it.to.mat !== p.mat;
    if (!drawn && anew) {
      if (!free && !o.tool()) return o.say(HAMMERLESS); if (isLow(it.to.kind) && isWall(p.kind) && falls(p, all).length) return o.say('Something stands on it. Take that down first'); if (it.to.kind !== p.kind && o.manned(p)) return o.say('Somebody is in the way');
      if (!free) { if (!enough(it.need, o.stock())) return o.say(`It takes ${told(it.need)}`); const no = keep(it.back); if (no) return o.say(no); o.pay(it.need); }
    }
    const now_: Made = { ...it.to, ...(anew ? { hurt: 0, gone: false, open: false } : {}) }; become(p, now_); if (drawn || !anew) o.mark(); else { blow = BLOW; o.knock(true); }
    const swap = (to: Made, give: Cost, get: Cost) => (): string | null => { if (!all.includes(p) && !plans.includes(p)) return 'It is gone'; if (!free && all.includes(p) && lines(give).length + lines(get).length) { if (!enough(give, o.stock())) return `It takes ${told(give)}`; const no = keep(get); if (no) return no; o.pay(give); } become(p, to); return null; }; step({ back: swap(was, it.back, it.need), again: swap(now_, it.need, it.back) });
  };
  const travel = (from: Step[], to: Step[], way: 'back' | 'again') => { if (drag) { drag = null; return; } if (home.cancel()) return; const s = from.at(-1); if (!s) return o.say(way === 'back' ? 'Nothing to take back' : 'Nothing to do again'); const no = s[way](); if (no) return o.say(no); from.pop(); to.push(s); target = null; o.mark(); };
  /** What the screen says while you build. Drawn again only when some of it changes. */
  const make = (tag: string, into: HTMLElement, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; into.append(e); return e; }, keysOf = (into: HTMLElement, list: [string, string][]) => { for (const [b, t] of list) { const e = make('p', into, t); e.prepend(Object.assign(document.createElement('b'), { textContent: b })); } };
  /** A small card about a thing you look at. */
  const card = (p: Placed) => { const k = o.keys(), { name, holds } = furn(p.id), n = p.pack?.stacks.length ?? 0, box = make('div', root, '', 'aimed'); make('strong', box, p.label || name); make('span', box, holds ? (n ? `${n} of ${holds} places in it are full` : `Empty. Holds ${holds} things`) : 'You put it here'); keysOf(box, [[k.down, 'take it apart'], [k.copy, 'one more of these'], [k.change, 'move it']]); };
  const cardKey = (p: Placed | null) => p && [p.id, p.label, p.pack?.stacks.length];
  /** The same about something that was here before you. */
  type Prop = ReturnType<Told['prop']>;
  const propCard = (q: NonNullable<Prop>) => { const box = make('div', root, '', 'aimed'); make('strong', box, q.name[0].toUpperCase() + q.name.slice(1)); make('span', box, q.can ? `In it: ${q.about}` : q.about); if (q.can) keysOf(box, [[o.keys().down, 'hold to take it apart']]); };
  /** The same while furniture is in your hands. */
  const tellHome = (id: FurnId) => {
    const k = o.keys(), { name, cost, holds } = furn(id), have = o.stock(), moved = !!home.moving, no = home.now?.no ?? (home.now ? '' : { wall: 'Look at a wall', ceiling: 'Look at the ceiling', floor: 'Look at the floor', small: 'Look at the floor or at a table' }[furn(id).fit]), price = moved ? [] : priceOf(cost, have, free);
    const main: [string, string][] = [[k.put, moved ? 'set it down here' : 'put it down'], [k.turn, 'turn it'], ...(moved ? [[k.down, 'back to where it was'] as [string, string]] : [[k.look, 'the next one of its kind'] as [string, string], [k.menu, 'build menu'] as [string, string]]), [k.snap, plan.loose ? 'snapping is off' : 'snapping is on'], ...(past.length && !moved ? [[k.undo, 'take it back'] as [string, string]] : []), ...(ahead.length && !moved ? [[k.redo, 'do it again'] as [string, string]] : []), [k.out, 'stop']];
    const key = JSON.stringify([id, main, no, price, cardKey(home.target)]); // what is in your hands comes first
    if (key === shown) return; shown = key; root.replaceChildren(); keysOf(make('div', root, '', 'keys'), main); if (home.target) card(home.target); if (no) make('p', root, no, 'no');
    const what = make('div', root, '', 'what low'); make('strong', what, name); if (holds) make('span', what, `Holds ${holds} things`); if (moved) make('span', what, 'With all that is in it and on it'); else if (free) make('span', what, 'Free, for testing', 'have'); for (const q of price) make('span', what, q.text, q.short ? 'short' : 'have');
  };
  /** Nothing in your hands: moving things about. */
  const tellIdle = () => { const k = o.keys(), p = home.target, prop = p ? null : o.prop(), key = JSON.stringify(['idle', cardKey(p), prop, past.length, ahead.length, k.menu]); if (key === shown) return; shown = key; root.replaceChildren(); keysOf(make('div', root, '', 'keys'), [[k.put, 'pick up what you look at'], [k.down, 'take it apart'], [k.menu, 'build menu'], ['1 to 9', 'pieces of a house'], ...(past.length ? [[k.undo, 'take it back'] as [string, string]] : []), ...(ahead.length ? [[k.redo, 'do it again'] as [string, string]] : []), [k.out, 'stop']]); if (p) card(p); else if (prop) propCard(prop); };
  const tell = () => {
    if (catalogue.on) { if (shown) { root.replaceChildren(); shown = ''; } return; } if (home.id) return tellHome(home.id); if (home.idle) return tellIdle();
    const k = o.keys(), have = o.stock(), laid = drag ? drag.list.filter((t) => !t.no) : [], cost = drag ? total(laid.map((t) => t.piece)) : costOf(plan.kind, plan.mat), all_ = total(plans), who = o.helper(), short = !free && !enough(all_, have), mine = !!target && plans.includes(target), it = target && offer(target), aim = drag ? null : target, prop = drag || aim || home.target ? null : o.prop();
    const no = drag ? '' : now?.no ?? (now || plan.kind === 'foundation' ? '' : 'Look at where it should go'), skin = skinsOf(plan.kind)[plan.mat].name, some = !paintLock(), about = (p: Pick | Piece) => [skinsOf(p.kind)[p.mat].name, painted(p.kind) && p.paint ? PAINTS[p.paint].name.toLowerCase() : '', lined(p.kind) && p.lining ? `${LININGS[p.lining].name.toLowerCase()} inside` : ''].filter(Boolean).join(', ');
    const main: [string, string][] = drag ? [[k.put, 'let go to mark them out'], [k.down, 'never mind']] : [[k.put, 'mark it out, hold for a row'], [k.turn, 'turn it'], [k.menu, 'build menu'], ...(plans.length ? [[k.hammer, 'hammer it up, hold to go on'] as [string, string]] : []), [k.look, 'material'], ...(painted(plan.kind) && some ? [[k.paint, 'paint'] as [string, string]] : []), [k.snap, plan.loose ? 'snapping is off' : 'snapping is on'], ...(past.length ? [[k.undo, 'take it back'] as [string, string]] : []), ...(ahead.length ? [[k.redo, 'do it again'] as [string, string]] : []), [k.out, 'stop']];
    const aimed: [string, string][] = !aim ? [] : [...(aim.town ? [] : [[k.down, mine ? 'rub it out' : 'take it down'] as [string, string]]), [k.copy, 'the same again'], ...(it ? [[k.change, `make it: ${it.to.kind !== aim.kind ? `${NAMES[it.to.kind].toLowerCase()}, ` : ''}${about(it.to).toLowerCase()}${free || mine || !lines(it.need).length ? '' : ` (${told(it.need)})`}`] as [string, string]] : [])];
    const tiles = SLOTS.map((s, i) => { const kind = s.includes(plan.kind) ? plan.kind : held[i], p = kind === plan.kind ? { ...plan } : made(kind); return { p: { kind, mat: p.mat, paint: p.paint, lining: p.lining }, on: kind === plan.kind, locked: !!lock(kind, p.mat), more: s.length > 1 }; });
    const price = priceOf(cost, have, free), queue = plans.length ? `${plans.length} marked out${free ? '' : `, ${told(all_)}`}. ${!free && !o.tool() ? HAMMERLESS : short ? `Short of ${told(lacking(all_, have))}` : who ? `${who} is building` : 'Hammer them up yourself'}` : '', key = JSON.stringify([main, aimed, aim && [aim.kind, about(aim), sound(aim) < 0.99 && Math.round(sound(aim) * 100)], tiles, no, skin, plan.paint, plan.lining, price, queue, laid.length, drag?.list.length, cardKey(home.target), prop]);
    if (key === shown) return; shown = key; root.replaceChildren();
    keysOf(make('div', root, '', 'keys'), main);
    if (home.target) card(home.target); else if (aim) { const box = make('div', root, '', 'aimed'); make('strong', box, NAMES[aim.kind]); make('span', box, aim.town ? 'Part of the town' : mine ? `${about(aim)}. Not built yet` : `${about(aim)}${sound(aim) < 0.99 ? `. ${Math.round(sound(aim) * 100)}% sound` : ''}`); keysOf(box, aimed); } else if (prop) propCard(prop);
    if (no) make('p', root, no, 'no');
    const what = make('div', root, '', 'what'); make('strong', what, `${drag && laid.length > 1 ? `${laid.length} x ` : ''}${NAMES[plan.kind]}`); make('span', what, about(plan)); if (free) make('span', what, 'Free, for testing', 'have'); for (const q of price) make('span', what, q.text, q.short ? 'short' : 'have');
    const row_ = make('div', root, '', 'kinds'); tiles.forEach((q, i) => { const e = make('div', row_, '', `${q.on ? 'on' : ''}${q.locked ? ' locked' : ''}${q.more ? ' more' : ''}`); catalogue.picture(e, q.p); make('b', e, String(i + 1)); });
    if (queue) make('p', root, queue, `queue${short ? ' short' : ''}`);
  };
  return {
    object: view.object, ghost, all, plan, get plans() { return plans; }, /** The build menu is open. */ get book() { return catalogue.on; }, finish: raise,
    /** The little pictures of what you build with. */ dress(icon: (id: ItemId) => string | null) { icons = icon; shown = ''; },
    /** Takes the first pictures of the menu, so it opens at once. */ pictures: () => studio.ready(firstShots(sit, (k) => ({ ...made(k), paint: 0, lining: 0 }))),
    /** Furniture and the like. */ home, things: FURN_IDS,
    get on() { return on; }, get stand() { return stand; }, /** The rooms and the ways into them. */ get siege() { return (siege ??= siegeOf(all, o.land.heightAt)); }, get now() { return now; }, get target() { return target; }, get solids(): Solid[] { return stand.solids; },
    get free() { return free; }, set free(v: boolean) { free = v; },
    /** 0 to 1 through a blow of the hammer, or null. */
    get blow() { return blow > 0 ? 1 - blow / BLOW : null; },
    /** What has happened to the town's own doors and windows. */
    town: () => worn(all, was),
    mine: () => all.filter((p) => !p.town),
    open(yaw: number) { on = first = true; plan.yaw = Math.round(yaw / (Math.PI / 12)) * (Math.PI / 12); shown = ''; root.hidden = false; document.body.classList.add('building'); choose(plan.kind); catalogue.open(); },
    close() { on = false; home.choose(null); home.rest(); now = target = null; drag = null; blow = 0; past.length = ahead.length = 0; catalogue.close(); good.show([], all, 0); bad.show([], all, 0); grid.show(null); root.hidden = true; document.body.classList.remove('building'); },
    /** Esc. Lets go of a row, shuts the build menu you opened over a piece, or else stops building. */
    back() { if (drag) { drag = null; return; } if (catalogue.on && !first) { this.menu(); return; } this.close(); },
    /** A number key: the piece on it, and with the same key again the next one that shares it. */
    slot(i: number) { const s = SLOTS[i]; if (!s) return; const at_ = s.indexOf(plan.kind); if (try_(at_ < 0 || catalogue.on ? held[i] : s[(at_ + 1) % s.length])) { catalogue.close(); o.tick(); } },
    down, hammer, change, undo: () => travel(past, ahead, 'back'), again: () => travel(ahead, past, 'again'),
    put: () => { if (catalogue.on) catalogue.click(); else if (home.id || home.idle) home.put(); else put(); },
    /** Only the menu, while the game loads (`hud/glimpse.ts`). */
    peek(on_: boolean) { if (on_) catalogue.open(); else catalogue.close(); },
    /** The build menu, open or shut; the pointer in it; its pages. */
    menu() { drag = null; first = false; if (catalogue.on) catalogue.close(); else catalogue.open(); o.tick(); }, point: catalogue.move,
    /** The wheel. */
    turn(way = 1) { if (catalogue.on) return catalogue.scroll(way); if (drag) return; if (home.id || home.idle) { if (home.id) { home.turn(way); o.tick(); } return; } plan.turn = (plan.turn + way + 72) % 72; o.tick(); },
    snap() { plan.loose = !plan.loose; plan.turn = 0; o.tick(); o.say(plan.loose ? 'Snapping is off: a foundation goes right where you look' : 'Snapping is on: foundations line up with the grid'); },
    /** The same as the one you look at. */
    copy() { if (home.target) { home.choose(home.target.id); return o.mark(); } const p = target; if (!p) return; const g = lock(p.kind, p.mat); if (g) return o.say(toLearn(g)); choose(p.kind, { mat: p.mat, paint: p.paint, lining: p.lining ?? 0 }); o.mark(); },
    skin() { if (home.idle) return; if (home.id) { if (home.moving) return; const l = onPage(furn(home.id).page); home.choose(l[(l.indexOf(home.id) + 1) % l.length]); return o.tick(); } const n = skinsOf(plan.kind).length; do plan.mat = (plan.mat + 1) % n; while (lock(plan.kind, plan.mat)); last[groupOf(plan.kind)].mat = plan.mat; o.tick(); },
    paint() { if (home.id || home.idle) return; if (painted(plan.kind) && !paintLock()) { plan.paint = (plan.paint + 1) % PAINTS.length; last[groupOf(plan.kind)].paint = plan.paint; o.tick(); } },
    /** The next one for somebody else to build from where they stand, or null: nothing to do, or nothing to do it with. */
    next(from: Pt, not: (p: Piece) => boolean): Piece | null { if (!plans.length || (!free && !o.tool())) return null; const have = free ? null : o.stock(); return nextUp(plans, all, from, (p) => !not(p) && (!have || enough(costOf(p.kind, p.mat), have)) && !o.manned(p)); },
    /** Puts up a whole lot at once. For testing. */
    raise(list: Piece[]) { all.push(...list); settle(list); },
    /** Out of whatever is in your hands right now. */
    update(dt: number, eye: Vec, d: Vec, camera: PerspectiveCamera) {
      view.update(dt, camera); home.near(camera.position); if (!on) return;
      blow = Math.max(0, blow - dt);
      if (catalogue.on) { home.rest(); now = target = null; good.show([], all, 0); bad.show([], all, 0); grid.show(null); return tell(); }
      if (o.holds('hammer')) hammer(eye, true);
      home.update(eye, d, !!plan.loose, o.around.cast(eye, d, 7)?.distance ?? 99);
      if (home.id || home.idle) { now = target = null; good.show([], all, 0); bad.show([], all, 0); grid.show(null); return tell(); }
      target = drag || home.target ? null : pointed(both, eye, d);
      if (drag) {
        const s = stretch(drag.first, eye, d, (drag.from ??= sight(drag.first, eye, d))); drag.list = row(drag.first, s, both, o.land); now = null;
        if (!o.holds('put')) lay();
      } else {
        now = place(plan, both, eye, d, o.land); if (now?.no === BUILT) now = null;
        if (now && onEdge(plan.kind) && now.from !== from) { if (plan.turn && from) { plan.turn = 0; now = place(plan, both, eye, d, o.land); } from = now?.from ?? ''; }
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
    swing(p: Piece) { p.open = !p.open; turns_++; stand.again([p]); siege = null; o.changed([p]); },
    /** One of the dead hits it. What gave way, and what is gone. */
    hit(p: Piece, by: number) {
      const was = stageOf(p), { gave, down } = strike(p, all, by); view.jolt(p); turns_++;
      if (down.length) { const gone = new Set(down); all.splice(0, all.length, ...all.filter((q) => !gone.has(q))); settle(down); } else if (gave) settle([p]); else { siege?.struck(); if (stageOf(p) !== was) view.show(all, [p]); }
      return { gave, down };
    },
    /** The days wear on it, or somebody looks after it: how much each has lost now. */
    weather(list: readonly (readonly [Piece, number])[]) { const seen: Piece[] = []; for (const [p, hurt] of list) { const was = stageOf(p); if (hurt > 0) p.hurt = hurt; else delete p.hurt; if (stageOf(p) !== was) seen.push(p); } if (list.length) turns_++; if (seen.length) { siege = null; view.show(all, seen); } },
    /** A table somebody made at the crafting page. */
    putThere(p: Placed) { turns_++; home.stand(p); },
    /** Something of yours that somebody carried off, or took apart with their hands (`camp/moving.ts`). */
    takeAway(p: Placed) { turns_++; home.away(p); },
    get turns() { return turns_; },
    /** What came, went or changed in the other player's game, by name (`keyOf`, or its name among the town's own). Null: it is gone, or as it was in the beginning. What each of them was, for the sounds. */
    heard(news: readonly { key: string; to: Piece | null }[], town: readonly { key: string; to: readonly number[] | null }[]): Heard_[] {
      const own = new Map(all.filter((p) => !p.town).map((p) => [keyOf(p), p])), out: Heard_[] = [], gone = new Set<Piece>(), again: Piece[] = [], come: Piece[] = [];
      const make_ = (p: Piece, to: Piece) => {
        const broke = !!to.gone && !p.gone, hit = (to.hurt ?? 0) > (p.hurt ?? 0), swung = to.open !== p.open, stage = stageOf(p), only = to.kind === p.kind && to.mat === p.mat && to.paint === p.paint && (to.lining ?? 0) === (p.lining ?? 0) && !!to.gone === !!p.gone && !swung;
        if (only && (to.hurt ?? 0) === (p.hurt ?? 0)) return; Object.assign(p, to); for (const k of ['lining', 'hurt', 'gone'] as const) if (!to[k]) delete p[k];
        out.push({ p, did: broke ? 'broke' : hit ? 'hit' : swung ? 'swung' : 'changed' }); if (hit) view.jolt(p); if (only && hit) { turns_++; siege?.struck(); if (stageOf(p) !== stage) view.show(all, [p]); } else again.push(p);
      };
      for (const { key, to } of news) { const p = own.get(key); if (!to) { if (p) { gone.add(p); out.push({ p, did: 'down' }); } } else if (p) make_(p, to); else { come.push(to); own.set(key, to); out.push({ p: to, did: 'up' }); } }
      for (const { key, to } of town) { const p = all.find((q) => q.town && spotOf(q) === key); if (!p) continue; const [open, hurt, broken] = to ?? (was.get(key) ?? '0,0,0').split(',').map(Number); make_(p, { ...p, open: open === 1, hurt, gone: broken === 1 }); }
      if (gone.size) all.splice(0, all.length, ...all.filter((q) => !gone.has(q))); if (come.length) { all.push(...come); const keys = new Set(come.map(keyOf)); plans = plans.filter((q) => !keys.has(keyOf(q))); }
      const list = [...gone, ...come, ...again]; if (list.length) settle(list, true); return out;
    },
    /** What the other player marked out, or took off the plan again, by name (`keyOf`). */
    drawn(news: readonly { key: string; to: Piece | null }[]) {
      const up = new Set(all.map(keyOf)), by = new Map(plans.map((p) => [keyOf(p), p])); for (const { key, to } of news) { const p = by.get(key); if (!to) by.delete(key); else if (p) { Object.assign(p, to); if (!to.lining) delete p.lining; } else if (!up.has(key) && by.size < 2 * WAITING) by.set(key, to); }
      if (target && plans.includes(target) && !by.has(keyOf(target))) target = null; replan([...by.values()]);
    },
    /** What you are looking at from near enough that needs mending. */
    worn(eye: Vec, d: Vec): Piece | null {
      const p = pointed(all, eye, d); if (!p) return near(eye, d);
      const q = into(p, eye.x, eye.z), far = Math.hypot(Math.max(0, Math.abs(q.u) - p.w / 2), Math.max(0, Math.abs(q.v) - p.d / 2)); return far < 2 && mends(p) ? p : near(eye, d);
    },
    mend(p: Piece) { mend(p); settle([p]); },
    stairs: (from: Vec, to: Vec) => flight(all, from, to), sound,
    warm(yes: boolean) { home.warm(yes, { x: all[0]?.x ?? 0, y: all[0]?.y ?? 0, z: all[0]?.z ?? 0 }); const p: Piece = all[0] ?? { kind: 'foundation', x: 0, y: 0, z: 0, yaw: 0, w: 3, d: 3, mat: 0, paint: 0, up: 0, open: false }; for (const g of [good, bad]) g.show(yes ? [p] : [], all, 0); waits.show(yes ? [p] : plans, both, yes ? -1 : stamp); grid.show(yes ? p : null); },
    /** How low the ground gets under a cabin. */
    level: (list: Piece[]) => Math.max(...list.filter((p) => p.kind === 'foundation').map((p) => groundUnder(p, o.land.heightAt).hi)),
    inside: (p: Piece, x: number, z: number, y: number) => Math.abs(y - p.y) < 2 && over(p, x, z, 0.35) && REACH > 0,
  };
}
export type Builder = Awaited<ReturnType<typeof createBuilder>>;
