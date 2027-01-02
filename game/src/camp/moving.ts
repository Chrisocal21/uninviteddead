/** What you do with whatever you put down yourself: pick it up whole, carry it off, and put it down where you see it stand. The rules are in `whole.ts`, and taking it apart goes the way everything in town comes apart. */
import type { Object3D } from 'three/webgpu';
import { MOST, farFrom, furn, spotFor, type Around, type Placed, type Spot } from '../build/furnish';
import { meets } from '../build/strip';
import type { Vec } from '../gun/cast';
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import type { Pack, Stack } from '../loot/loot';
import { lay, rollBy, type Ground, type Roll } from './bedroll';
import { stand as standBox, type Box } from './boxes';
import { FIRES, fireBy, pit, strung, type Fire } from './camping';
import { freeIn, tentBy } from './tent';
import { createMovingView, type Shown } from './movingView';
import { boxAt, canPutDown, fitsIn, furnOf, liftedOf, nameOf, shapeOf, stays, stringBy, thingAt, type Mine, type Whole } from './whole';

export type MovingTold = {
  things: Placed[]; boxes: Box[]; fires: Fire[]; rolls: Roll[]; pack: Pack;
  me(): { x: number; y: number; z: number; yaw: number; pitch: number }; eye(): Vec; ahead(): Vec; /** Nothing is in the way of looking that far. */ clear(t: number): boolean; hours(): number; around: Around; ground(): Ground; indoors(p: Pt): boolean;
  /** Is there food over this fire? */ food(p: Pt): boolean; /** What else lies about: bags. */ lying(): readonly Vec[]; /** Is somebody else at work there? */ busy(p: Placed): boolean; /** It stood here before you came: you can take it apart, but it is not yours to carry off. */ old(p: Placed): boolean;
  /** Something of these came or went: draw it so, and let everybody walk round it. */ stand(p: Placed): void; gone(p: Placed): void; boxed(p: Box): void; /** `out`: this one is gone, and grass can grow there again. */ camped(f?: Fire, out?: true): void;
  /** A bedroll is gone. True if you would have woken up there. */ homeless(r: Roll): boolean;
  model(id: Whole): Shown; key(what: 'search' | 'turn' | 'aim' | 'pack'): string; scuff(): void;
};
const nearest = <P extends Pt>(all: readonly P[], to: Pt): P => all.reduce((a, b) => (Math.hypot(b.x - to.x, b.z - to.z) < Math.hypot(a.x - to.x, a.z - to.z) ? b : a));
/** How far off you still get hold of it (m). */
const FAR = 2.6;
export function createMoving(o: MovingTold) {
  const view = createMovingView(o.model), object: Object3D = view.object; let held: { s: Stack | null; id: Whole; turn: number; /** You only mark out where it will stand: this is what comes of it. */ then?(at: Spot): string } | null = null, now: Spot | null = null;
  const all = (): Mine[] => { const { x, y, z } = o.me(), near = (p: { x: number; y: number; z: number }) => Math.abs(p.x - x) < 4.5 && Math.abs(p.z - z) < 4.5 && Math.abs(p.y - y) < 3.5; return [...o.things.filter(near).map((p) => ({ is: 'thing' as const, p })), ...o.boxes.filter(near).map((p) => ({ is: 'box' as const, p })), ...o.fires.filter(near).map((p) => ({ is: 'fire' as const, p })), ...o.rolls.filter(near).map((p) => ({ is: 'roll' as const, p }))]; };
  const string = (): Mine | null => { const p = stringBy(o.rolls, o.me()); return p && { is: 'cans', p }; };
  const there = (m: Mine): boolean => (m.is === 'thing' ? o.things.includes(m.p) : m.is === 'box' ? o.boxes.includes(m.p) : m.is === 'fire' ? o.fires.includes(m.p) : o.rolls.includes(m.p) && (m.is === 'roll' || !!m.p.cans));
  const holdsUp = (m: Mine): boolean => { const { points, y0, y1 } = shapeOf(m, o.me()); return [...o.things.filter((q) => q !== m.p && furn(q.id).fit === 'small'), ...o.boxes.filter((q) => q !== m.p), ...o.lying()].some((q) => q.y > y0 + 0.05 && q.y < y1 + 0.15 && sdPolygon(q, points) < 0.03); };
  const stops = (m: Mine): string | null => stays(m, o.hours(), { food: (m.is === 'thing' && furn(m.p.id).does === 'stove') || m.is === 'fire' ? o.food(m.p) : false, things: m.is === 'thing' || m.is === 'box' ? holdsUp(m) : false, busy: m.is === 'thing' && o.busy(m.p) });
  /** It is not there any more. */
  const clear = (m: Mine): string => {
    if (m.is === 'thing') o.gone(m.p); else if (m.is === 'box') { o.boxes.splice(o.boxes.indexOf(m.p), 1); o.boxed(m.p); } else if (m.is === 'fire') { o.fires.splice(o.fires.indexOf(m.p), 1); o.camped(m.p, true); } else if (m.is === 'cans') { delete m.p.cans; o.camped(); }
    else { o.rolls.splice(o.rolls.indexOf(m.p), 1); o.camped(); if (o.homeless(m.p)) return '. You will not wake up here any more'; } return '';
  };
  const lift = (m: Mine): string => {
    if (!there(m)) return 'It is gone'; const no = stops(m); if (no) return no; const got = liftedOf(m); if (!fitsIn(o.pack, got)) return 'Your pack is full';
    const more = clear(m); for (const s of got) o.pack.add(s); o.scuff(); if (m.is === 'roll') return `Rolled up${more}`; return `The ${nameOf(m)} ${m.is === 'cans' ? 'are' : 'is'} in your pack. ${o.key('pack')} and pick ${m.is === 'cans' ? 'them' : 'it'} to put ${m.is === 'cans' ? 'them' : 'it'} down${more}`;
  };
  /** Where it would stand, for whoever looks there. Null: they look at nothing it could go on. */
  const spot = (id: Whole, turn: number): Spot | null => {
    const f = furnOf(id), me = o.me();
    if (f) {
      const s = spotFor(f, o.eye(), o.ahead(), turn, false, o.around, o.things, me); if (!s || s.no) return s; if (o.things.length >= MOST) return { ...s, no: `There are ${MOST} things in this town already` };
      if (furn(f).fit !== 'floor') return s; const by = (p: { x: number; y: number; z: number }, far: number) => Math.abs(p.y - s.y) < 1 && farFrom({ id: f, ...s }, p) < far; return f === 'tent' ? (o.fires.some((p) => by(p, 1)) ? { ...s, no: 'Too close to the fire' } : s) : o.fires.some((p) => by(p, 0.6)) ? { ...s, no: 'Too close to the fire' } : o.rolls.some((p) => by(p, 0.5)) ? { ...s, no: 'Too close to your bedroll' } : s;
    }
    const ahead = (far: number) => { const x = me.x - Math.sin(me.yaw) * far, z = me.z - Math.cos(me.yaw) * far; return { x, z, y: o.around.floor(x, z, me.y + 0.5), yaw: me.yaw }; }, said = (at: { x: number; y: number; z: number; yaw?: number } | string, far: number): Spot => (typeof at === 'string' ? { ...ahead(far), no: at } : { x: at.x, y: at.y, z: at.z, yaw: at.yaw ?? me.yaw, no: null });
    if (id === 'whole_box') return said(standBox(me, o.boxes, [...o.rolls.map((r) => ({ x: r.x, z: r.z, r: 1.3 })), ...o.fires.map((p) => ({ x: p.x, z: p.z, r: 1.1 }))], o.ground()), 1.1);
    if (id === 'bedroll' || id === 'sleepbag') { const t = tentBy(o.things, { ...ahead(1), y: me.y }), free = t ? freeIn(t, o.rolls) : []; if (free.length) return said(nearest(free, ahead(1.25)), 1.25); return said(fireBy(o.fires, ahead(1.25), 1.5) ? 'Too close to the fire' : lay(me, o.rolls, o.ground()), 1.25); }
    const at = ahead(1.4); return said(o.fires.length >= FIRES ? `You have ${FIRES} fires here already` : o.indoors(at) || o.indoors(me) ? 'Not in or against a house' : pit(me, o.fires, o.rolls, o.ground()), 1.4);
  };
  const stop = () => { held = null; now = null; view.show(null, null); };
  /** Out of your pack. */
  const spend = ({ s, id }: { s: Stack | null; id: Whole }): boolean => { if (!s) return false; const i = o.pack.stacks.indexOf(s); if (i < 0) return o.pack.take(id); if (--s.n <= 0) o.pack.stacks.splice(i, 1); return true; };
  /** Cans go round a bedroll and nowhere else, so there is nothing to look for. */
  const hang = (s: Stack): string => { const r = rollBy(o.rolls, o.me(), 3); if (!r) return 'Stand at a bedroll you have laid out'; const why = strung(r, o.ground()); if (why) return why; if (!spend({ s, id: 'whole_cans' })) return ''; r.cans = true; o.camped(); o.scuff(); return 'Cans hang all round your bedroll now'; };
  return {
    object, all, string, there, stops, clear, lift, spot, stop, get on() { return held !== null; }, get now() { return now; }, get id() { return held?.id ?? null; },
    /** What you look at that is yours, the nearest first. */
    at(): Mine | null { const eye = o.eye(), d = o.ahead(); let best: Mine | null = null, t = FAR; for (const m of all()) { const { points, y0, y1 } = shapeOf(m, eye), far = meets(points, y0 - 0.02, y1 + 0.02, eye, d, t); if (far !== null && far < t) { t = far; best = m; } } return best && o.clear(t) ? best : string(); },
    /** Yours to carry off? */
    movable: (m: Mine): boolean => !(m.is === 'thing' && o.old(m.p)),
    /** Out of your pack and into your hands. Why not, or ''. */
    begin(s: Stack): string { if (!canPutDown(s.id)) return ''; if (s.id === 'whole_cans') return hang(s); held = { s, id: s.id, turn: 0 }; return ''; },
    /** Nothing out of your pack: you look for the spot where this is going to be built. */
    mark(id: Whole, then: (at: Spot) => string) { held = { s: null, id, turn: 0, then }; },
    turn(way: number) { if (held) held.turn = (held.turn + way + 240) % 24; },
    /** Down it goes. What came of it, in words. */
    put(): string {
      if (!held) return ''; const s = now, { id, then } = held, f = furnOf(id), kept = held.s?.kept; if (!s) return `Look at ${WHERE[f ? furn(f).fit : 'floor']}`; if (s.no) return s.no; if (then) { stop(); o.scuff(); return then(s); } if (!spend(held)) { stop(); return ''; }
      if (f) o.stand(thingAt(f, s, kept)); else if (id === 'whole_box') { const b = boxAt(s, kept); o.boxes.push(b); o.boxed(b); } else if (id === 'bedroll' || id === 'sleepbag') { o.rolls.push({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, ...(id === 'sleepbag' ? { bag: true as const } : {}) }); o.camped(); } else { const p: Fire = { x: s.x, y: s.y, z: s.z, until: 0 }; o.fires.push(p); o.camped(p); }
      stop(); o.scuff(); return id === 'bedroll' || id === 'sleepbag' ? `${o.key('search')} at it to save` : id === 'whole_fire' ? 'It needs a branch to burn' : '';
    },
    /** `free`: your hands are. */
    update(free: boolean) { if (!held) return; if (!free || (held.s && !o.pack.count(held.id))) return stop(); now = spot(held.id, held.turn); view.show(held.id, now); },
    hint(): string {
      if (!held) return ''; const f = furnOf(held.id), keep = `${o.key('aim')} to ${held.then ? 'leave it' : 'keep it'}`, turns = f && furn(f).fit !== 'wall'; if (!now || now.no) return `${now?.no ?? `Look at ${WHERE[f ? furn(f).fit : 'floor']}`}. ${keep}`;
      return `${o.key('search')} to ${held.then ? 'build' : 'put'} the ${(f ? furn(f).name : held.id === 'bedroll' ? 'Bedroll' : held.id === 'sleepbag' ? 'Sleeping bag' : held.id === 'whole_box' ? 'Storage box' : 'Campfire').toLowerCase()}${held.then ? '' : ' down'} here. ${turns ? `${o.key('turn')} to turn it, ${keep}` : keep}`;
    },
  };
}
const WHERE = { wall: 'a wall', ceiling: 'the ceiling', floor: 'the floor', small: 'the floor or at a table' } as const;
export type Moving = ReturnType<typeof createMoving>;
