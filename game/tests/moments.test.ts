import { describe, expect, it } from 'vitest';
import { FIRST, keptOf } from '../src/friend/companion';
import { WHO, type Who } from '../src/friend/duo';
import { Heart, type Now } from '../src/friend/heart';
import { BARE, CLEAR, Fight, HOWS, KIN, MOMENTS, MOMENT_IDS, OVER, PIECES, RESTS, SAYS, SEATS, SHOPS, Watch, fill, pickOf, round, spoken, usedOf, wordsFor, type Facts, type Sight, type Used } from '../src/friend/moments';
import { PLANS } from '../src/world/plans';
import type { Line } from '../src/friend/lines';

const DT = 0.1, dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const calm = (more: Partial<Now> = {}): Now => ({ who: 'him', talks: 'some', hour: 12, night: false, indoors: false, fire: false, danger: false, horde: false, stood: 0, health: 100, down: false, theirs: 100, theirsDown: false, drives: null, gap: 2, comes: true, free: true, clear: 200, rounds: 20, ...more });
const ALL: Facts = { n: 12, dead: 12, s: 40, l: 2, a: 'a hatchet', what: 'couch' };
const linesOf = (w: Who): Line[] => [...Object.values(SAYS[w]).flat(), ...Object.values(OVER[w]).flat(), ...Object.values(SHOPS[w]), ...Object.values(PIECES[w]), ...KIN[w].map((k) => k.l)];
/** Runs them for so long, with something done at a time. */
const run = (h: Heart, seconds: number, now: (t: number) => Partial<Now>, at: Record<number, () => void> = {}) => { const out: { t: number; say: string; last: boolean }[] = [], todo = Object.entries(at).map(([t, f]) => ({ t: +t, f })); for (let i = 0; i * DT < seconds; i++) { const t = i * DT; while (todo.length && todo[0].t <= t) todo.shift()!.f(); const s = h.update(DT, calm(now(t))); if (s?.say) out.push({ t, say: s.say, last: s.last }); } return out; };
const from = (w: Who, all: readonly Line[], say: string) => all.some((l) => fill(l, ALL)?.includes(say)) && !!w;

describe('the lines about what just happened', () => {
  it('are short, in plain signs, for both, and none is there twice', () => {
    for (const w of WHO) {
      for (const l of linesOf(w)) { const s = fill(l, ALL)!; expect(s).not.toBeNull(); for (const part of s) { expect(part.length).toBeLessThan(90); expect(part).toMatch(/^[\w ,.?!’-]+$/); } }
      for (const m of MOMENT_IDS) if (m !== 'over' && m !== 'shop') expect(SAYS[w][m].length).toBeGreaterThanOrEqual(2); for (const h of HOWS) expect(OVER[w][h].length).toBeGreaterThanOrEqual(2);
      for (const p of Object.keys(PLANS)) expect(p === 'house' || p in SHOPS[w], p).toBe(true);
      const first = linesOf(w).map((l) => l.join(' ')); expect(new Set(first).size).toBe(first.length);
    }
  });
  it('name mom and dad only in their running thing, never what became of them, and hardly ever that they are brother and sister', () => { const kin = WHO.flatMap((w) => KIN[w].map((k) => k.l.join(' '))), all = WHO.flatMap(linesOf).map((l) => l.join(' ')); expect(all.filter((s) => !kin.includes(s) && /\b(mom|dad|mommy|mother|father|parents|knock)\b/i.test(s))).toEqual([]); expect(kin.filter((s) => /\b(died|dead|gone|lost|alive|miss|find them|knock)\b/i.test(s))).toEqual([]); expect(all.filter((s) => /\b(brother|sister)\b/i.test(s)).length).toBeLessThanOrEqual(4); });
  it('say numbers the way people do', () => { expect([0, 1, 12, 20, 25, 99, 100, 125].map(spoken)).toEqual(['none', 'one', 'twelve', 'twenty', 'twenty-five', 'ninety-nine', 'a hundred', '125']); expect(fill(['{N} shots for {dead}.'], { n: 11, dead: 2 })).toEqual(['Eleven shots for two.']); expect(fill(['The {what}.'], {})).toBeNull(); });
  it('all come up once before one comes back, also over a save, and then only after a good while', () => {
    let used: Used = {}; const rnd = dice(3), said: { day: number; say: string }[] = []; for (let day = 1; day <= 100; day++) { const l = wordsFor('him', 'over', { how: 'empty' }, used, rnd, day); if (l) said.push({ day, say: l.join(' ') }); used = usedOf(JSON.parse(JSON.stringify(used))); }
    expect(new Set(said.slice(0, 3).map((k) => k.say)).size).toBe(3); expect(said.length).toBe(12); for (const k of said) for (const o of said) if (k !== o && k.say === o.say) expect(Math.abs(k.day - o.day)).toBeGreaterThanOrEqual(RESTS); expect(pickOf([['{x}'], ['b']], 'river', {}, {}, rnd)?.say).toEqual(['b']);
  });
  it('have one word for each kind of shop, once, and for a few things, and then what fits anything', () => { const used: Used = {}, rnd = dice(1); expect(wordsFor('her', 'shop', { plan: 'theatre' }, used, rnd)).toEqual(['Phones off, please.']); expect(wordsFor('her', 'shop', { plan: 'theatre' }, used, rnd, 900)).toBeNull(); expect(wordsFor('her', 'shop', { plan: 'house' }, used, rnd)).toBeNull(); expect(wordsFor('him', 'apart', { what: 'television' }, used, rnd)).toEqual(['I was watching that.']); expect(from('him', SAYS.him.apart, wordsFor('him', 'apart', { what: 'television' }, used, rnd)![0].replace('television', 'couch'))).toBe(true); expect(SEATS).toContain('couch'); });
  it('are kept, and old or odd saves load', () => { expect(keptOf({ x: 1, z: 2, said: { river: [1], 'over.big': [0, 4], bad: ['x'], worse: [0.5], '__proto__x!': [1] } }, FIRST, 800).said).toEqual({ river: [1], 'over.big': [0, 4] }); expect(keptOf({ x: 1, z: 2 }, FIRST, 800).said).toBeUndefined(); expect(usedOf('x')).toEqual({}); expect(usedOf([1])).toEqual({}); });
});

describe('a fight', () => {
  const after = { clear: 100, rounds: 20 };
  it('is over once it is quiet, and only once', () => { const f = new Fight(), told: string[] = []; for (let i = 0; i < 5; i++) f.fell(); for (let t = 0; t < 60; t += DT) { const m = f.update(DT, t < 10); if (m) told.push(`${m} ${Math.round(t)}`); } expect(told).toEqual(['over 14']); });
  it('is told by how it went', () => {
    const f = (go: (f: Fight) => void, a = after) => { const k = new Fight(); go(k); return k.hows(a); }, falls = (k: Fight, n: number) => { for (let i = 0; i < n; i++) k.fell(); }, shots = (k: Fight, n: number) => { for (let i = 0; i < n; i++) k.shot(); };
    expect(f((k) => falls(k, 4))[0]).toBe('empty'); expect(f((k) => falls(k, 4), { clear: BARE - 1, rounds: 20 })).not.toContain('empty'); expect(f((k) => falls(k, 9), { clear: 40, rounds: 9 })[0]).toBe('big'); expect(f((k) => { falls(k, 3); k.hands = 3; })[0]).toBe('hand');
    expect(f((k) => { falls(k, 3); shots(k, 6); }, { clear: 40, rounds: 1 })[0]).toBe('dry'); expect(f((k) => { falls(k, 3); k.hurt = true; }, { clear: 40, rounds: 9 })).toEqual(['close', 'plain']); expect(f((k) => { falls(k, 3); shots(k, 20); }, { clear: 40, rounds: 9 })[0]).toBe('wild'); expect(f((k) => k.held())[0]).toBe('horde');
  });
  it('is only a remark on your aim when hardly any fell', () => { const m = (shots: number, dead: number) => { const f = new Fight(); for (let i = 0; i < shots; i++) f.shot(); for (let i = 0; i < dead; i++) f.fell(); for (let t = 0; t < 9; t += DT) { const k = f.update(DT, false); if (k) return k; } return null; }; expect(m(9, 1)).toBe('wasted'); expect(m(5, 0)).toBe('missed'); expect(m(2, 0)).toBeNull(); expect(m(3, 2)).toBeNull(); });
  it('gets one remark, a few seconds after the last one fell, and not while one still walks near', () => {
    const go = (clear: (t: number) => number, more: Partial<Now> = {}) => { const h = new Heart(dice(4)); return run(h, 90, (t) => ({ danger: t > 300, clear: clear(t), ...more, ...(t >= 5 && t < 20 ? { danger: true } : {}) }), { 6: () => h.fight.fell(), 8: () => h.fight.fell(), 10: () => h.fight.fell(), 12: () => h.fight.fell() }); };
    const s = go(() => 100); expect(s.length).toBeGreaterThan(0); expect(s[0].t).toBeGreaterThan(20 + 3); expect(s[0].t).toBeLessThan(20 + 9); expect(from('him', OVER.him.empty, s[0].say)).toBe(true); expect(s.filter((k) => k.last).length).toBe(1);
    const near = go((t) => (t < 60 ? CLEAR - 1 : 100)); expect(near.length && near[0].t).toBeGreaterThan(60); expect(go(() => 10)).toEqual([]); expect(go(() => 100, { talks: 'little' })).toEqual([]); expect(go(() => 100, { theirs: 20 }).some((k) => from('him', Object.values(OVER.him).flat(), k.say))).toBe(false);
  });
});

describe('how often', () => {
  const jokes = (w: Who, talks: Now['talks']) => { const h = new Heart(dice(9)), at: Record<number, () => void> = {}, ids = MOMENT_IDS.filter((m) => m !== 'over' && m !== 'helped' && m !== 'lift' && m !== 'blood' && m !== 'bloodYou'); for (let t = 5; t < 3600; t += 7) at[t] = () => h.saw(ids[Math.floor(t / 7) % ids.length], { ...ALL, plan: 'bank' }); return run(h, 3600, () => ({ who: w, talks }), at).filter((s) => s.last && from(w, linesOf(w), s.say)); };
  it('is seldom, however much happens: Wes at most once in five minutes, Nora once in seven and a half', () => { const him = jokes('him', 'some'), her = jokes('her', 'some'); expect(him.length).toBeGreaterThan(6); expect(him.length).toBeLessThanOrEqual(12); expect(her.length).toBeGreaterThan(4); expect(her.length).toBeLessThanOrEqual(8); expect(him.every((s, i) => !i || s.t - him[i - 1].t > 280)).toBe(true); expect(jokes('him', 'lots').length).toBeGreaterThan(him.length * 1.4); expect(jokes('him', 'little')).toEqual([]); });
  it('is never when one of you is badly hurt, or was just down, but they do say thank you', () => {
    const say = (now: (t: number) => Partial<Now>, m: 'river' | 'helped') => { const h = new Heart(dice(2)); return run(h, 40, now, { 25: () => h.saw(m), 30: () => h.saw(m) }).filter((s) => from('him', SAYS.him[m], s.say)); };
    expect(say(() => ({}), 'river').length).toBeGreaterThan(0); expect(say(() => ({ health: 20 }), 'river')).toEqual([]); expect(say((t) => ({ down: t > 3 && t < 8 }), 'river')).toEqual([]); expect(say((t) => ({ theirsDown: t > 3 && t < 25, theirs: 30 }), 'helped').length).toBeGreaterThan(0);
  });
  it('brings up mom and dad seldom, each time another way, and each only once in a whole game', () => {
    const used: Used = {}, said: { t: number; say: string }[] = [], first = KIN.her.map((k) => k.l[0]); for (let g = 0; g < 12; g++) { const h = new Heart(dice(g + 1), used), at: Record<number, () => void> = {}, ms = KIN.her.map((k) => k.m); for (let t = 5; t < 7200; t += 9) at[t] = () => h.saw(ms[Math.floor(t / 9) % ms.length], ALL); const s = run(h, 7200, () => ({ who: 'her', talks: 'lots' }), at).filter((k) => first.includes(k.say)); expect(s.every((k, i) => k.t > 600 && (!i || k.t - s[i - 1].t > 2300))).toBe(true); said.push(...s); }
    expect(said.length).toBe(first.length); expect(new Set(said.map((k) => k.say)).size).toBe(first.length);
  });
  it('waits for quiet and for room, and what is too long ago gets no word', () => { const h = new Heart(dice(2)); expect(run(h, 90, (t) => ({ free: t > 60 }), { 25: () => h.saw('river') }).filter((s) => from('him', SAYS.him.river, s.say))).toEqual([]); expect(MOMENTS.river.fresh).toBeLessThan(30); });
});

describe('what they notice', () => {
  const see = (more: Partial<Sight> = {}): Sight => ({ free: true, y: 0, grounded: true, crouched: 0, speed: 0, yaw: 0, pitch: 0, depth: 0, clear: 200, wall: () => false, them: () => false, drives: null, off: false, plan: null, day: 1, ...more });
  const watch = (seconds: number, at: (t: number) => Partial<Sight>) => { const w = new Watch(), out: string[] = []; for (let t = 0; t < seconds; t += DT) for (const { m, facts } of w.update(DT, see(at(t)))) out.push(facts ? `${m} ${Object.values(facts)}` : m); return out; };
  it('is nothing on an ordinary walk', () => { expect(watch(300, (t) => ({ speed: 2, yaw: t / 9 }))).toEqual([]); expect(watch(300, () => ({}))).toEqual([]); });
  it('is a wall, them, the river, creeping, jumping, a fall, the grass, a shop and the days', () => {
    expect(watch(60, () => ({ wall: () => true }))).toEqual(['wall']); expect(watch(60, () => ({ them: () => true }))).toEqual(['stare']); expect(watch(60, () => ({ wall: () => true, free: false }))).toEqual([]); expect(watch(60, () => ({ depth: 0.4 }))).toEqual(['river']); expect(watch(60, () => ({ crouched: 1, speed: 1 }))).toEqual(['sneak']); expect(watch(60, () => ({ crouched: 1, speed: 1, clear: 20 }))).toEqual([]);
    expect(watch(9, (t) => ({ y: Math.max(0, Math.sin(t * 5)) * 0.9, grounded: Math.sin(t * 5) <= 0 }))).toEqual(['hops']); expect(watch(3, (t) => ({ y: t < 1 ? 5 : t < 2 ? 5 - (t - 1) * 5 : 0, grounded: t < 1 || t >= 2 }))).toEqual(['landing']); expect(watch(60, () => ({ drives: 9, off: true }))).toEqual(['offroad']); expect(watch(60, () => ({ drives: 9 }))).toEqual([]);
    expect(watch(20, (t) => ({ plan: t < 5 ? null : 'bank' }))).toEqual(['shop bank']); expect(watch(9, (t) => ({ plan: t % 1 < 0.5 ? 'bank' : null }))).toEqual([]); expect(watch(20, (t) => ({ day: 1 + Math.floor(t) }))).toEqual(['days 5', 'days 10']); expect([1, 5, 10, 25, 30, 100].filter(round)).toEqual([5, 10, 25, 100]);
  });
});
