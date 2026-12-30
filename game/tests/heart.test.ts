import { describe, expect, it } from 'vitest';
import { FIRST, keptOf } from '../src/friend/companion';
import { Heart, TALKS, TALK_IDS, type Now } from '../src/friend/heart';
import { ABOUT_, LINES } from '../src/friend/lines';
import { FEELINGS, FEELS, Mood, SHOWS } from '../src/friend/mood';
import { WHO } from '../src/friend/duo';

const DT = 0.1, dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const calm = (more: Partial<Now> = {}): Now => ({ who: 'him', talks: 'some', hour: 12, night: false, indoors: false, fire: false, danger: false, horde: false, stood: 0, health: 100, down: false, theirs: 100, theirsDown: false, drives: null, gap: 2, comes: true, free: true, ...more });
/** Everything they say in that time, and when. */
const listen = (h: Heart, seconds: number, now: (t: number) => Now) => { const out: { t: number; say: string | null; last: boolean }[] = []; for (let t = 0; t < seconds; t += DT) { const s = h.update(DT, now(t)); if (s) out.push({ t, ...s }); } return out; };
const topicOf = (say: string) => ABOUT_.find((k) => WHO.some((w) => LINES[w][k].some((l) => l.includes(say))))!;

describe('what they say', () => {
  it('has enough for both, short enough to read, in plain signs', () => {
    for (const w of WHO) for (const k of ABOUT_) { expect(LINES[w][k].length).toBeGreaterThanOrEqual(3); for (const l of LINES[w][k]) { expect(l.length).toBeGreaterThan(0); for (const part of l) { expect(part.length).toBeLessThan(100); expect(part).toMatch(/^[\w ,.?!"’-]+$/); } } }
    const all = WHO.flatMap((w) => ABOUT_.flatMap((k) => LINES[w][k].map((l) => l.join(' ')))); expect(new Set(all).size).toBe(all.length);
  });
  it('is a word now and then, more of them on request, and none for no reason when you want it quiet', () => {
    const many = (talks: Now['talks']) => listen(new Heart(dice(3)), 3600, (t) => calm({ talks, day: 1 + Math.floor(t / 100) })).filter((s) => s.last).length; expect(many('some')).toBeGreaterThan(4); expect(many('some')).toBeLessThan(13); expect(many('lots')).toBeGreaterThan(many('some')); expect(many('little')).toBe(0);
  });
  it('says every line once before one comes back', () => {
    const { calm: all } = LINES.him, said = listen(new Heart(dice(5)), 60000, (t) => calm({ talks: 'lots', day: 1 + Math.floor(t / 1000) })).filter((s) => s.say && all.some((l) => l[0] === s.say)).map((s) => s.say); expect(said.length).toBeGreaterThan(all.length * 1.5); expect(new Set(said.slice(0, all.length)).size).toBe(all.length); expect(said.every((j, i) => !i || j !== said[i - 1])).toBe(true);
  });
  it('waits before the second half, and forgets the rest when the dead come', () => {
    const run = (danger: (t: number) => boolean) => { const h = new Heart(dice(2)); return listen(h, 200, (t) => { if (Math.abs(t - 100) < DT / 2) h.saw('river'); return calm({ talks: 'lots', danger: danger(t) }); }); };
    const two = run(() => false), i = two.findIndex((s) => s.say && !s.last); expect(i).toBeGreaterThanOrEqual(0); const gap = two[i + 1].t - two[i].t; expect(gap).toBeGreaterThan(2.5); expect(gap).toBeLessThan(9); expect(two[i + 1].last).toBe(true);
    expect(run((t) => t > two[i].t + 0.5 && t < two[i].t + 20).some((s) => s.say === two[i + 1].say)).toBe(false);
  });
  it('says nothing in a fight, while you are busy, or when one of you is down', () => { for (const more of [{ danger: true }, { free: false }, { down: true }, { theirsDown: true }]) expect(listen(new Heart(dice(4)), 1500, () => calm({ talks: 'lots', ...more }))).toEqual([]); });
  it('walks up to you first', () => { const s = listen(new Heart(dice(6)), 900, (t) => calm({ talks: 'lots', gap: t < 300 ? 9 : 2 })); expect(s[0].say).toBeNull(); expect(s.filter((k) => k.t < 299).every((k) => k.say === null)).toBe(true); expect(s.some((k) => k.t > 300 && k.say)).toBe(true); });
  it('asks after you when you are hurt, also when they hardly talk, but only once it is quiet', () => {
    const s = listen(new Heart(dice(7)), 60, (t) => calm({ talks: 'little', health: t < 5 ? 100 : 40, danger: t > 4 && t < 20 })); expect(s.length).toBeGreaterThan(0); expect(s[0].t).toBeGreaterThan(20); expect(['youHurt', 'after']).toContain(topicOf(s[0].say!));
  });
  it('is glad when the two of you got through a horde', () => { const s = listen(new Heart(dice(8)), 40, (t) => calm({ stood: t < 22 ? 0 : 5 })); expect(s.map((k) => topicOf(k.say!))).toContain('horde'); });
});

describe('how they feel', () => {
  it('has a word and a way for each', () => { for (const f of FEELINGS) { expect(FEELS[f].length).toBeGreaterThan(4); expect(SHOWS[f].stray).toBeLessThanOrEqual(1); } });
  const around = { night: false, indoors: false, danger: false, fire: false, horde: false, hour: 12, health: 100 };
  it('is steady on an ordinary day, on edge at night, and less so behind a door', () => {
    const at = (more: Partial<typeof around>) => { const m = new Mood(); for (let i = 0; i < 600; i++) m.update(0.5, { ...around, ...more }); return m.is; }; expect(at({})).toBe('steady'); expect(at({ night: true, hour: 21 })).toBe('uneasy'); expect(at({ night: true, hour: 21, indoors: true })).toBe('steady'); expect(at({ night: true, hour: 23.5, indoors: true })).toBe('worn'); expect(at({ fire: true })).toBe('good');
  });
  it('is badly shaken after a bite and a fall, and gets over it', () => {
    const h = new Heart(dice(9)), s = listen(h, 40, (t) => calm({ talks: 'lots', theirs: t < 1 ? 100 : t < 2 ? 60 : 30, down: t > 3 && t < 6, danger: t < 8 })); expect(['scared', 'uneasy']).toContain(h.mood.is);
    void s; listen(h, 400, () => calm()); expect(['steady', 'good', 'low']).toContain(h.mood.is);
  });
});
it('keeps how much they talk', () => { expect(TALK_IDS.every((t) => TALKS[t].say.length > 4)).toBe(true); expect(keptOf({ x: 1, z: 2, talks: 'little' }, FIRST, 800).talks).toBe('little'); expect(keptOf({ x: 1, z: 2, talks: 'opera' }, FIRST, 800).talks).toBeUndefined(); expect(keptOf({ x: 1, z: 2 }, FIRST, 800).talks).toBeUndefined(); });
