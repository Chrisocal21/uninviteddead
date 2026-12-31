import { describe, expect, it } from 'vitest';
import { OFF, STANCE, STANCES, round, type Stance } from '../src/friend/post';
import { Lookout, sideOf, spotted } from '../src/friend/lookout';
import { TASKS, TASK_IDS, enough } from '../src/friend/tasks';
import { Nudge, URGENT, advise, lends, tally, type Look } from '../src/friend/advice';
import { Pointer, place, pointed } from '../src/friend/wheel';
import { Companion, FIRST, keptOf, type Foe, type Kept, type Sense } from '../src/friend/companion';
import { care, dressing } from '../src/friend/care';
import { STRIPS, STRIP_HEALS } from '../src/life/wound';
import { KINDS, WANTS, couldHold, plan, tripOf, turnedUp } from '../src/friend/trips';
import { Pack, ITEMS, SPOTS, type Spot } from '../src/loot/loot';
import { hoursTo } from '../src/life/raid';

const DT = 1 / 60, far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const mate = (k: Partial<Kept> = {}) => new Companion({ ...FIRST, met: true, order: 'follow', ...k });
type You = Sense<Foe>['you'];
/** Lets them walk for so long. `moves`: what you do meanwhile. */
const walk = (m: Companion, seconds: number, you: You, me: { x: number; z: number }, more: Partial<Sense<Foe>> = {}, moves: (t: number) => void = () => {}) => {
  let nearest = Infinity, act = m.think(0, { me, you, foes: [], clear: () => true, ...more });
  for (let t = 0; t < seconds; t += DT) {
    moves(t); act = m.think(DT, { me, you, foes: [], clear: () => true, ...more }); if (!act.to) continue;
    const d = far(act.to, me) || 1, step = Math.min(d, (act.run ? 5 : 2.6) * DT); me.x += ((act.to.x - me.x) / d) * step; me.z += ((act.to.z - me.z) / d) * step; nearest = Math.min(nearest, far(me, you));
  }
  return { act, nearest };
};
const still = (yaw = 0): You => ({ x: 0, z: 0, yaw, speed: 0, running: false, crouched: false, down: false });

describe('where they keep to', () => {
  it('has words for each, and an old save has them as they like', () => {
    for (const s of STANCES) expect([STANCE[s].say, STANCE[s].about, STANCE[s].told].every((t) => t.length > 5 && t.length < 60)).toBe(true);
    expect(mate().stance).toBe('easy'); expect(keptOf({ x: 1, z: 2 }, FIRST, 800).stance).toBeUndefined(); expect(keptOf({ x: 1, z: 2, stance: 'apart' }, FIRST, 800).stance).toBe('apart'); expect(keptOf({ x: 1, z: 2, stance: 'moon' }, FIRST, 800).stance).toBeUndefined();
  });
  it('covers your back: behind you, facing away, and round you when you turn, never through you', () => {
    const m = mate({ stance: 'back' }), you = still(), me = { x: 0.5, z: -4 }, a = walk(m, 6, you, me); // you look along minus z, they start in front of you
    expect(me.z).toBeGreaterThan(2); expect(Math.abs(me.x)).toBeLessThan(1.5); expect(a.nearest).toBeGreaterThan(0.95); expect(a.act.to).toBeNull(); expect(a.act.face!.z).toBeGreaterThan(me.z + 3); expect(a.act.eyes).not.toBeNull();
    you.yaw = Math.PI; const b = walk(m, 13, you, me); expect(me.z).toBeLessThan(-2); expect(b.nearest).toBeGreaterThan(0.95); // you turned round
    you.yaw = Math.PI + 1; walk(m, 0.8, you, me); you.yaw = Math.PI; const at = { ...me }; walk(m, 3, you, me); expect(far(at, me)).toBeLessThan(1.6); // a look over your shoulder moves nobody
  });
  it('comes along behind you while you walk', () => {
    const m = mate({ stance: 'back' }), you = { ...still(), speed: 2.4 }, me = { x: 0, z: 3 }; walk(m, 10, you, me, {}, () => { you.z -= 2.4 * DT; }); expect(me.z - you.z).toBeGreaterThan(1.4); expect(me.z - you.z).toBeLessThan(5); expect(Math.abs(me.x)).toBeLessThan(1);
  });
  it('keeps a distance: out to the side and looking out, on round you after a while, and after you when you go', () => {
    const m = mate({ stance: 'apart' }), you = still(), me = { x: 2, z: 2 }, a = walk(m, 9, you, me); expect(far(me, you)).toBeGreaterThan(OFF.stand - 1.5); expect(far(me, you)).toBeLessThan(OFF.goes);
    expect(a.act.to).toBeNull(); expect(far(a.act.face!, you)).toBeGreaterThan(far(me, you) + 3); const at = { ...me }; walk(m, 16, you, me); expect(far(at, me)).toBeGreaterThan(3); expect(far(me, you)).toBeGreaterThan(OFF.stand - 2);
    you.speed = 3; let most = 0; walk(m, 25, you, me, {}, () => { you.x += 2.5 * DT; most = Math.max(most, far(me, you)); }); expect(most).toBeLessThan(OFF.goes + 1.5); expect(far(me, you)).toBeGreaterThan(5);
  });
  it('stays put when there is nowhere to stand, and turns to you when you come up to talk', () => {
    const m = mate({ stance: 'apart' }), you = still(), me = { x: 1, z: 3 }; walk(m, 6, you, me, { free: () => false }); expect(far(me, { x: 1, z: 3 })).toBeLessThan(0.2);
    const n = mate({ stance: 'back' }), at = { x: 0, z: 2.9 }, turned = still(); walk(n, 2, turned, at); turned.yaw = Math.PI; const c = walk(n, 4, turned, at); expect(far(at, { x: 0, z: 2.9 })).toBeLessThan(0.1); expect(c.act.face).toMatchObject({ x: 0, z: 0 });
  });
  it('goes round you on the way past', () => {
    const p = round({ x: 0, z: -4 }, { x: 0, z: 4 }, { x: 0.2, z: 0 }); expect(Math.abs(p.x - 0.2)).toBeGreaterThan(1.7); expect(Math.sign(p.x - 0.2)).toBe(-1); expect(round({ x: 0, z: -4 }, { x: 0, z: 4 }, { x: 3, z: 0 })).toEqual({ x: 0, z: 4 }); expect(round({ x: 0, z: 1 }, { x: 0, z: 4 }, { x: 0, z: 0 })).toEqual({ x: 0, z: 4 });
  });
  it('goes for the one you point at, whatever else you told them, and forgets it when it is gone', () => {
    const f: Foe = { x: 0, z: 25, hunts: false }, m = mate({ manner: 'passive' }), s = (foes: Foe[]): Sense<Foe> => ({ me: { x: 0, z: 2 }, you: still(), foes, clear: () => true }); expect(m.think(DT, s([f])).to).toBeNull();
    m.told = f; expect(m.think(DT, s([f])).to).toEqual(f); m.think(DT, s([])); expect([m.told, m.after]).toEqual([null, null]);
  });
});

describe('what they call out', () => {
  const you = { x: 0, z: 0, yaw: 0 }, dead = (x: number, z: number, hunts = true): Foe => ({ x, z, hunts });
  it('knows the sides', () => { expect([sideOf(you, dead(0, -5)), sideOf(you, dead(5, 0)), sideOf(you, dead(0, 5)), sideOf(you, dead(-5, 0))]).toEqual(['in front of you', 'on your right', 'behind you', 'on your left']); expect(sideOf({ ...you, yaw: Math.PI / 2 }, dead(-5, 0))).toBe('in front of you'); });
  it('warns of what comes from where you do not look, once, with how many', () => {
    const l = new Lookout<Foe>(), a = dead(1, 12), b = dead(-1, 14), all = [a, b, dead(0, -6)], say = (dt: number, foes = all, s: Stance = 'back') => l.update(dt, you, foes, s, () => true);
    expect(say(1)).toBeNull(); expect(say(7)).toBe('Two behind you'); expect(say(8)).toBeNull(); a.z = 5; expect(say(8)).toBeNull(); expect(say(20)).toBe('Two behind you, close');
  });
  it('only sees so far, and nothing through a wall, and nothing that has not noticed you', () => {
    const l = (s: Stance, foes: Foe[], sees = true) => new Lookout<Foe>().update(9, you, foes, s, () => sees), f = dead(9, 20); expect(l('close', [f])).toBeNull(); expect(l('apart', [f])).toBe('One behind you'); expect(l('apart', [f], false)).toBeNull(); expect(l('apart', [dead(9, 20, false)])).toBeNull();
    expect(spotted(you, dead(-21, 1))).toBe('One of them on your left, about 20 m off. It has not seen us');
  });
});

describe('what they do near here', () => {
  it('has all its words, and knows when it is enough', () => { for (const t of TASK_IDS) { const { say, order, about, doing, told, none } = TASKS[t]; expect([say, order, about, doing, told, none].every((w) => w.length > 2 && !w.endsWith('.'))).toBe(true); } expect(enough('wood', 19)).toBe(false); expect(enough('wood', 20)).toBe(true); expect(enough('search', 99)).toBe(false); for (const t of TASK_IDS) { const g = TASKS[t].gives; if (g) expect(ITEMS[g]).toBeDefined(); } });
  it('goes and gets a kind of thing, and a hammer first if there is none', () => {
    const spots = Object.keys(SPOTS) as Spot[]; for (const w of KINDS) { expect(WANTS[w].name.length).toBeGreaterThan(3); expect(spots.some((s) => couldHold(w, s))).toBe(true); expect(turnedUp(w, true, 1, () => 0.5)).not.toBeNull(); }
    expect(turnedUp('build', false, 1, () => 0.99, 'hammer')).toEqual({ id: 'hammer', n: 1 }); expect(turnedUp('build', false, 1, () => 0.99)).toBeNull();
  });
});

describe('what now', () => {
  const well: Look = { you: { medic: 1, drinks: 2, meals: 2, ammo: 40, health: 100, food: 90, water: 90, loaded: 60 }, them: { medic: 1, drinks: 1, meals: 1, ammo: 0, health: 100, full: false }, horde: null, plans: 0, lacks: {}, broken: 0, mends: false, homeless: false, near: 0 };
  const first = (more: Partial<Look>) => advise({ ...well, ...more })[0];
  it('always has something to say, at most three things, and a button only with something behind it', () => {
    expect(advise(well)).toHaveLength(1); expect(first({}).id).toBe('quiet');
    const bad = advise({ ...well, you: { ...well.you, health: 20, water: 10, food: 10, medic: 0, drinks: 0, meals: 0, loaded: 2 }, them: { ...well.them, full: true, health: 30 }, horde: 2, broken: 3, homeless: true, near: 9 }); expect(bad).toHaveLength(3); expect(bad.map((t) => t.weight)).toEqual([...bad.map((t) => t.weight)].sort((a, b) => b - a)); for (const t of bad) expect(!!t.label).toBe(!!t.deed);
  });
  it('gives before it goes out, and goes out before it only talks', () => {
    const hurt = { ...well.you, health: 30, medic: 0 }; expect(first({ you: hurt }).deed).toEqual({ do: 'give', what: 'medic' }); expect(first({ you: hurt, them: { ...well.them, medic: 0 } }).deed).toEqual({ do: 'fetch', want: 'medicine' }); expect(first({ you: { ...hurt, medic: 2 } }).deed).toBeUndefined();
    expect(first({ you: { ...well.you, water: 15, drinks: 0 }, them: { ...well.them, drinks: 0 } }).deed).toEqual({ do: 'fetch', want: 'meals' }); expect(first({ you: { ...well.you, loaded: 3 } }).deed).toEqual({ do: 'fetch', want: 'ammo' }); expect(first({ them: { ...well.them, health: 40 } }).deed).toEqual({ do: 'heal' });
  });
  it('sees to what you build', () => {
    expect(first({ broken: 2, mends: true }).deed).toEqual({ do: 'task', task: 'mend' }); expect(first({ broken: 1 }).deed).toEqual({ do: 'fetch', want: 'build' }); expect(first({ plans: 3, lacks: { plank: 12, nails: 8 } })).toMatchObject({ say: 'For what you marked out we need 12 planks and 8 nails.', deed: { do: 'fetch', want: 'build' } }); expect(first({ plans: 3, lacks: { stones: 4 } }).deed).toEqual({ do: 'task', task: 'stones' }); expect(first({ plans: 3 }).id).toBe('quiet');
    expect(first({ horde: 5, broken: 1, mends: true }).id).toBe('broken'); expect(first({ horde: 5 }).say).toContain('5 hours'); expect(first({ horde: 1.2 }).say).toContain('1 hour away');
  });
  it('brings you only what you need badly and have none of', () => {
    const you = well.you, them = { medic: 1, drinks: 1, meals: 1, ammo: 7 }; expect(lends(you, them)).toBeNull(); expect(lends({ ...you, health: 30, medic: 0 }, them)).toBe('medic'); expect(lends({ ...you, health: 30 }, them)).toBeNull(); expect(lends({ ...you, water: 10, drinks: 0 }, them)).toBe('drinks'); expect(lends({ ...you, water: 10, drinks: 0 }, { ...them, drinks: 0 })).toBeNull(); expect(lends({ ...you, loaded: 2 }, them)).toBe('ammo');
    expect(tally([{ id: 'water', n: 2 }, { id: 'beans', n: 1 }, { id: 'bandage', n: 3 }, { id: 'rounds', n: 12 }, { id: 'plank', n: 9 }, { id: 'soda', n: 1 }])).toEqual({ medic: 3, drinks: 3, meals: 1, ammo: 12 });
  });
  it('speaks up only now and then, and not twice about the same soon after', () => {
    const n = new Nudge(60, 300), a = [{ id: 'a', say: 'A', weight: URGENT }, { id: 'b', say: 'B', weight: 90 }], low = [{ id: 'c', say: 'C', weight: 40 }]; expect(n.update(5, a)).toBeNull(); expect(n.update(20, a)).toBe('A'); expect(n.update(30, a)).toBeNull(); expect(n.update(40, a)).toBe('B'); expect(n.update(70, a)).toBeNull(); expect(n.update(200, low)).toBeNull(); expect(n.update(90, a)).toBe('A');
  });
  it('knows how long it is until the horde', () => { // day 5 is the first big night; a day starts at dawn
    expect(hoursTo(8, 0)).toBeNull(); const big = 4 * 24, at = (h: number, stood = 0) => hoursTo(big + h, stood); expect(at(12)).toBeGreaterThan(4); expect(at(12)! - at(14)!).toBeCloseTo(2); expect(at(23)).toBe(0); expect(at(23, 5)).toBeNull(); expect(at(-2)).toBeGreaterThan(18);
  });
});

describe('pointing in the ring', () => {
  it('starts at the top and goes round to the right', () => { expect([pointed(0, -50, 8), pointed(50, -50, 8), pointed(50, 0, 8), pointed(0, 50, 8), pointed(-50, 0, 8), pointed(-50, -50, 8), pointed(-2, -50, 8), pointed(5, 5, 8)]).toEqual([0, 1, 2, 4, 6, 7, 0, null]); for (let i = 0; i < 8; i++) { const { x, y } = place(i, 8); expect(pointed(x * 80, y * 80, 8)).toBe(i); } });
  it('turns back quickly, and a stick you let go of stays where it was', () => { const p = new Pointer(8); expect(p.at).toBeNull(); p.move(900, 0); expect(p.at).toBe(2); p.move(-130, 0); expect(p.at).toBe(6); p.clear(); expect(p.at).toBeNull(); p.stick(0, -1); expect(p.at).toBe(0); p.stick(0.1, 0); expect(p.at).toBe(0); });
});

describe('when you are hurt', () => {
  const w = { health: 60, yours: 0, theirs: false, danger: 1e3, calm: 9, horde: false, since: 1e3 };
  it('they see to you with what they have, and go off to look when there is nothing', () => {
    expect(care({ ...w, theirs: true })).toBe('dress'); expect(care({ ...w, health: 90, theirs: true })).toBeNull(); expect(care(w)).toBeNull(); expect(care({ ...w, health: 40 })).toBe('go'); expect(care({ ...w, health: 40, theirs: true })).toBe('dress');
  });
  it('not in the middle of a fight, not when you have something yourself, not in a big night, and not over and over', () => {
    const bad = { ...w, health: 30 }; for (const no of [{ danger: 8 }, { calm: 1 }, { health: 0 }]) for (const theirs of [true, false]) expect(care({ ...bad, theirs, ...no })).toBeNull();
    for (const no of [{ yours: 1 }, { horde: true }, { since: 60 }, { danger: 20 }]) expect(care({ ...bad, ...no })).toBeNull(); expect(care({ ...bad, theirs: true, danger: 20, horde: true })).toBe('dress');
  });
  it('with medicine first, then cloth, and never with what they do not have', () => {
    const p = new Pack(); expect(dressing(p, 50)).toBeNull(); p.add({ id: 'cloth', n: 1 }); expect(dressing(p, 50)).toBeNull(); p.add({ id: 'cloth', n: 2 }); expect(dressing(p, 50)).toEqual({ id: 'cloth', n: STRIPS, heals: STRIP_HEALS }); p.add({ id: 'bandage', n: 1 }); expect(dressing(p, 30)).toEqual({ id: 'bandage', n: 1, heals: 35 });
  });
  it('they are quick about it, and it is still a hurry after a save', () => {
    const slow = plan(10, 4, 100, 'medicine'), quick = plan(10, 4, 100, 'medicine', true); expect(quick.back - 10).toBeLessThan((slow.back - 10) / 2); expect(tripOf(JSON.parse(JSON.stringify(quick)))).toEqual(quick); expect(tripOf(slow)).not.toHaveProperty('rush');
  });
});
