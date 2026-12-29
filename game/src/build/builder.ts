/** Building: the piece in your hands, where it would go, putting it up and taking it down. The rules are in `pieces.ts`. */
import type { Material, PerspectiveCamera } from 'three/webgpu';
import type { Solid, Vec } from '../gun/cast';
import type { Pack } from '../loot/loot';
import { createBuilds, createGhost, stageOf } from './buildView';
import { COSTS, KINDS, NAMES, REACH, at, falls, fresh, wear, worn, groundUnder, into, isRoof, isWall, over, painted, place, pointed, skinsOf, type Kind, type Land, type Piece, type Plan, type Try } from './pieces';
import { PAINTS } from './skins';
import { flight, mend, mends, refund, siegeOf, sound, strike, type Siege } from './siege';
import { standsOf } from './stand';

export type Keys = { put: string; down: string; turn: string; next: string; look: string; paint: string; out: string };
type Told = { land: Land; pack: Pack; /** Something went up or came down. */ changed(near: Piece[]): void; say(text: string): void; /** The hammer lands. */ knock(up: boolean): void; keys(): Keys; /** Somebody is in the way of it. */ manned(p: Piece): boolean };
/** One blow of the hammer (s). */
const BLOW = 0.42;

export async function createBuilder(root: HTMLElement, houses: Piece[][], kept: Piece[], changed: unknown, material: Material, o: Told) {
  const town = houses.flat(), of = new Map(houses.flatMap((h, i) => h.map((p) => [p, i] as const))), was = fresh(town); wear(town, changed);
  const all: Piece[] = [...town, ...kept], view = createBuilds(material, o.land.heightAt), ghost = createGhost(o.land.heightAt), plan: Plan = { kind: 'foundation', mat: 0, paint: 0, turn: 0, yaw: 0 };
  /** What you last chose for walls, roofs and floors, each on its own. */
  const last: Record<'wall' | 'roof' | 'floor', { mat: number; paint: number }> = { wall: { mat: 1, paint: 0 }, roof: { mat: 5, paint: 0 }, floor: { mat: 0, paint: 0 } }, group = (k: Kind) => (isWall(k) ? 'wall' : isRoof(k) ? 'roof' : 'floor');
  const stand = standsOf(all, o.land.heightAt, (p) => of.get(p) ?? -1); let siege: Siege | null = null, on = false, free = false, now: Try | null = null, target: Piece | null = null, blow = 0, told = '';
  view.show(all);
  const redo = (changed: Piece[]) => { stand.again(changed); siege = null; view.show(all, changed); o.changed(changed); };
  /** A doorway with its door gone: there is nothing in it to look at. */
  const near = (eye: Vec, d: Vec) => all.find((p) => p.kind === 'door' && p.gone && Math.abs(eye.y - p.y - 1.2) < 1.6 && [0.5, 1, 1.5, 2].some((t) => { const q = into(p, eye.x + d.x * t, eye.z + d.z * t); return Math.abs(q.u) < 0.7 && Math.abs(q.v) < 0.4; })) ?? null;
  const choose = (k: Kind) => { plan.kind = k; plan.turn = 0; Object.assign(plan, last[group(k)]); }; choose('foundation');
  const enough = () => free || (o.pack.count('plank') >= COSTS[plan.kind].plank && o.pack.count('nails') >= COSTS[plan.kind].nails);
  const put = () => {
    if (!now || blow > 0) return;
    if (now.no) return o.say(now.no);
    const c = COSTS[plan.kind];
    if (!enough()) return o.say(`It takes ${c.plank} planks and ${c.nails} nails`);
    if (o.manned(now.piece)) return o.say('Somebody is in the way');
    if (!free) { o.pack.spend('plank', c.plank); o.pack.spend('nails', c.nails); }
    const p = { ...now.piece }; all.push(p); now = null; blow = BLOW; redo([p]); o.knock(true);
  };
  const down = () => {
    const p = target; if (!p || blow > 0) return;
    if (p.town) return o.say('This one belongs to the town');
    if (falls(p, all).length) return o.say('Something stands on it. Take that down first');
    const c = refund(p); // what is beaten up gives back less
    if (!free) { if (o.pack.room('plank') < c.plank || o.pack.room('nails') < c.nails) return o.say('Your pack is too full for the planks'); if (c.plank) o.pack.add({ id: 'plank', n: c.plank }); if (c.nails) o.pack.add({ id: 'nails', n: c.nails }); }
    all.splice(all.indexOf(p), 1); target = null; blow = BLOW; redo([p]); o.knock(false);
  };
  const tell = () => {
    const c = COSTS[plan.kind], k = o.keys(), have = `${o.pack.count('plank')},${o.pack.count('nails')}`, skin = skinsOf(plan.kind)[plan.mat].name, no = now?.no ?? (now ? (enough() ? '' : 'Not enough planks or nails') : plan.kind === 'foundation' ? '' : 'Look at where it should go'), key = [plan.kind, plan.mat, plan.paint, have, free, no, target && `${target.kind}${target.town}`, ...Object.values(k)].join('|');
    if (key === told) return; told = key;
    const make = (tag: string, into: HTMLElement, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; into.append(e); return e; };
    root.replaceChildren();
    const row = make('div', root, '', 'kinds'); KINDS.forEach((q, i) => { const e = make('span', row, NAMES[q], q === plan.kind ? 'on' : ''); e.prepend(Object.assign(document.createElement('b'), { textContent: String(i + 1) })); });
    const what = make('p', root, '', 'what'); make('strong', what, painted(plan.kind) && plan.paint ? `${skin}, ${PAINTS[plan.paint].name.toLowerCase()}` : skin);
    make('span', what, free ? 'Free, for testing' : `${c.plank} planks, ${c.nails} nails. You have ${have.replace(',', ' and ')}`, enough() ? '' : 'short');
    if (no) make('p', root, no, 'no');
    const help = make('p', root, '', 'keys'); for (const [b, t] of [[k.put, 'put it up'], ...(target && !target.town ? [[k.down, `take the ${NAMES[target.kind].toLowerCase()} down`]] : []), [k.next, 'next piece'], [k.turn, 'turn'], [k.look, 'material'], ...(painted(plan.kind) ? [[k.paint, 'paint']] : []), [k.out, 'stop']]) { const e = make('span', help, t); e.prepend(Object.assign(document.createElement('b'), { textContent: b })); }
  };
  return {
    object: view.object, ghost: ghost.object, all, plan,
    get on() { return on; }, get stand() { return stand; }, /** The rooms and the ways into them. */ get siege() { return (siege ??= siegeOf(all, o.land.heightAt)); }, get now() { return now; }, get target() { return target; }, get solids(): Solid[] { return stand.solids; },
    get free() { return free; }, set free(v: boolean) { free = v; },
    /** 0 to 1 through a blow of the hammer, or null. */
    get blow() { return blow > 0 ? 1 - blow / BLOW : null; },
    /** What has happened to the town's own doors and windows. */
    town: () => worn(all, was),
    mine: () => all.filter((p) => !p.town),
    open(yaw: number) { on = true; plan.yaw = Math.round(yaw / (Math.PI / 12)) * (Math.PI / 12); told = ''; root.hidden = false; document.body.classList.add('building'); },
    close() { on = false; now = target = null; blow = 0; ghost.show(null, false, all); root.hidden = true; document.body.classList.remove('building'); },
    choose, put, down,
    next(way: number) { choose(KINDS[(KINDS.indexOf(plan.kind) + way + KINDS.length) % KINDS.length]); },
    turn() { plan.turn++; },
    skin() { plan.mat = (plan.mat + 1) % skinsOf(plan.kind).length; Object.assign(last[group(plan.kind)], { mat: plan.mat }); },
    paint() { if (painted(plan.kind)) { plan.paint = (plan.paint + 1) % PAINTS.length; last.wall.paint = plan.paint; } },
    /** Puts up a whole lot at once. For testing. */
    raise(list: Piece[]) { all.push(...list); redo(list); },
    /** Out of whatever is in your hands right now. */
    update(dt: number, eye: Vec, d: Vec, camera: PerspectiveCamera) {
      view.update(dt, camera); if (!on) return;
      blow = Math.max(0, blow - dt);
      target = pointed(all, eye, d); now = blow > 0 ? null : place(plan, all, eye, d, o.land);
      ghost.show(now?.piece ?? null, !!now && !now.no && enough(), all); tell();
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
    warm(yes: boolean) { ghost.object.visible = yes; if (yes) ghost.show(all[0] ?? { kind: 'foundation', x: 0, y: 0, z: 0, yaw: 0, w: 3, d: 3, mat: 0, paint: 0, up: 0, open: false }, true, all); else ghost.show(null, false, all); },
    /** How low the ground gets under a cabin. */
    level: (list: Piece[]) => Math.max(...list.filter((p) => p.kind === 'foundation').map((p) => groundUnder(p, o.land.heightAt).hi)),
    inside: (p: Piece, x: number, z: number, y: number) => Math.abs(y - p.y) < 2 && over(p, x, z, 0.35) && REACH > 0,
  };
}
export type Builder = Awaited<ReturnType<typeof createBuilder>>;
