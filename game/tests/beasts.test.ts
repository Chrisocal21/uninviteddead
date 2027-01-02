import { describe, expect, it } from 'vitest';
import { AWAKE, BACK, Herds, type Herd, type Mate, type Place } from '../src/animals/herds';
import { TEMPER } from '../src/animals/kinds';
import type { You } from '../src/animals/senses';
import { Trails, Word, beastOf, lively, packBeast, type Beast } from '../src/animals/share';
import { LONGEST, crowdMsgs, read, write } from '../src/net/msg';
import { Room } from '../src/net/room';
import type { PlayerState } from '../src/player/state';
import { LATE, SILENT, type Sight, type Stand } from '../src/zombie/share';

const place = { heightAt: () => 0, waterDepthAt: () => 0, trunksNear: () => [], inside: () => true, biomeAt: () => ({ forest: 0 }), wallPush: () => null } as unknown as Place;
const LAND: Herd[] = [
  { name: 'deer', count: 3, feed: { x: 0, z: 0, r: 12 }, cover: { x: 60, z: 0, r: 12 } },
  { name: 'far deer', count: 2, feed: { x: 600, z: 0, r: 12 }, cover: { x: 660, z: 0, r: 12 } },
  { name: 'the bear', kind: 'bear', count: 1, feed: { x: 0, z: 400, r: 10 }, cover: { x: 60, z: 400, r: 10 } },
];
const herds = () => new Herds(place, 8, 1, LAND), walks = (x: number, z: number): You => ({ x, z, crouching: false, running: false, moving: true }), someone = (x: number, z: number): Mate => ({ at: { x, z }, you: walks(x, z) });
const me: PlayerState = { x: 1, y: 2, z: 3, yaw: 0, pitch: 0, speed: 0, grounded: true, running: false, crouched: 0, prone: 0, lean: 0, climbing: null, gun: 'pistol', ammo: 2, aiming: false, reload: null, bash: null, shots: 0, down: false, use: null };
const AWAY = { x: -700, z: -700 }, gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

describe('the animals and two players', () => {
  it('run from either of them, and are awake near either of them', () => {
    const h = herds(), a = h.animals[0], at = { x: a.x + 8, z: a.z }; for (let t = 0; t < 5; t += 0.05) h.update(0.05, 8, AWAY, walks(AWAY.x, AWAY.z), someone(at.x, at.z)); expect(gap(a, at)).toBeGreaterThan(25);
    const b = herds(), c = b.animals[0], was = { x: c.x, z: c.z }; for (let t = 0; t < 5; t += 0.05) b.update(0.05, 8, AWAY, walks(AWAY.x, AWAY.z), null); expect(gap(c, was)).toBeLessThan(0.01);
  });
  it('leave somebody alone who only looks at the menu', () => { const h = herds(), a = h.animals[0]; for (let t = 0; t < 5; t += 0.05) h.update(0.05, 8, AWAY, null, { at: { x: a.x + 3, z: a.z }, you: null }); expect(h.animals.some((k) => k.state === 'flee')).toBe(false); });
  it('come for whoever is nearer, and it is known who was hit', () => {
    const run = (near: 'you' | 'mate') => { const h = herds(), a = h.animals.find((k) => k.kind === 'bear')!, x = a.x + Math.sin(a.yaw) * 13, z = a.z + Math.cos(a.yaw) * 13, p = walks(x, z), hit: string[] = []; for (let t = 0; t < 14; t += 0.05) { if (near === 'you') h.update(0.05, 8, p, p, someone(-700, -700)); else h.update(0.05, 8, AWAY, walks(AWAY.x, AWAY.z), someone(x, z)); for (const d of h.told) if (d.what === 'hit') hit.push(d.who); } return hit; };
    expect(run('mate')[0]).toBe('mate'); expect(run('you')[0]).toBe('you');
  });
  it('do not turn up again in front of either of them', () => {
    const back = (mate: Mate | null) => { const h = herds(), a = h.animals[0]; h.kill(a); a.taken = true; for (let t = 0; t < (BACK + 1) * 60; t += 1) h.update(1, 8, AWAY, null, mate); return a.state !== 'dead'; };
    expect(back(null)).toBe(true); expect(back({ at: { x: 60, z: 10 }, you: null })).toBe(false); expect(back({ at: { x: 300, z: 300 }, you: null })).toBe(true);
  });
});

const beast = (over: Partial<Beast> = {}): Beast => ({ i: 3, x: -555.25, z: 375.5, yaw: -1.25, speed: 8.2, state: 'flee', graze: false, bed: false, alert: true, taken: false, got: false, bleeds: false, ...over });
describe('what is said of an animal', () => {
  it('comes out as it went in', () => { for (const b of [beast(), beast({ state: 'dead', taken: true, speed: 0 }), beast({ state: 'swat', got: true }), beast({ state: 'stand', graze: true, bed: true, alert: false }), beast({ state: 'lame', bed: true, bleeds: true })]) expect(beastOf(JSON.parse(JSON.stringify(packBeast(b))))).toEqual(b); });
  it('is nothing if it makes no sense, and is kept within bounds', () => { for (const v of [null, 'x', [], [1, 2], [1, 2, 3, 4, 5, null], [-1, 0, 0, 0, 0, 0], [900, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0], [1, NaN, 0, 0, 0, 0]]) expect(beastOf(v)).toBeNull(); expect(beastOf([1, 1e9, 0, 0, 1e9, 0])!.x).toBe(800); expect(beastOf([1, 1e9, 0, 0, 1e9, 0])!.speed).toBeLessThan(20); });
  it('is only told when it changed and somebody could see it, but each of them comes round in time', () => {
    const h = herds(), w = new Word(), at = { x: 0, z: 0 }; expect(w.due(h.animals, at).map((b) => b.i).sort()).toEqual([0, 1, 2, 3, 4, 5]); expect(w.due(h.animals, at).length).toBeLessThanOrEqual(1);
    h.animals[0].x += 1; h.animals[3].x += 1; expect(AWAKE).toBeLessThan(500); const said = w.due(h.animals, at).map((b) => b.i); expect(said).toContain(0); const round = new Set<number>(); for (let k = 0; k < 6; k++) for (const b of w.due(h.animals, at)) round.add(b.i); expect(round.size).toBe(6);
    h.kill(h.animals[4]); expect(w.due(h.animals, at).some((b) => b.i === 4 && b.state === 'dead')).toBe(true); // that matters wherever it is
    w.anew(); expect(w.due(h.animals, at).length).toBe(6);
  });
  it('goes along with the dead, and no message gets too long', () => {
    const up = new Map(Array.from({ length: 24 }, (_, i): [number, Stand] => [i, { i, g: 4000 + i, x: -700.55, y: 181.25, z: -712.25, yaw: -3.1, speed: 1.25, health: 100, state: 'hunt', time: 12.5, feeds: false, runs: true, beat: null, climb: null }])), s: Sight = { up, lie: new Map([[30, 17]]), raid: false }, all = Array.from({ length: 26 }, (_, i) => beast({ i }));
    const msgs = crowdMsgs('a'.repeat(36), 99999.123, s, all), back = msgs.map((m) => { const raw = write(m); expect(raw.length).toBeLessThanOrEqual(LONGEST); return read(raw)!; }); expect(back.flatMap((m) => (m.t === 'dead' ? m.wild ?? [] : []))).toEqual(all); expect(back.flatMap((m) => (m.t === 'dead' ? m.up : [])).length).toBe(24);
    expect(crowdMsgs('aaaa', 1, s).every((m) => !write(m).includes('wild'))).toBe(true);
  });
  it('is said more often while one of them runs or is angry near the other player', () => { const h = herds(), at = { x: 0, z: 0 }; expect(lively(h.animals, at)).toBe(false); h.animals[0].state = 'flee'; expect(lively(h.animals, at)).toBe(true); expect(lively(h.animals, { x: 600, z: 600 })).toBe(false); });
});

/** Two computers: the first thinks, the second sees. `slow`: how long a message takes (s). */
function two(slow = 0.05) {
  const a = herds(), b = herds(), word = new Word(), trails = new Trails(), way: { at: number; raw: string[] }[] = []; let t = 0, said = -1;
  return { a, b, get t() { return t; }, run(seconds: number, mate: Mate, each?: () => void) {
    for (const end = t + seconds; t < end; ) {
      t += 1 / 60; a.update(1 / 60, 8, AWAY, null, mate); if (t - said >= (lively(a.animals, mate.at) ? 0.098 : 0.196)) { said = t; way.push({ at: t + slow, raw: crowdMsgs('aaaa', t, { up: new Map(), lie: new Map(), raid: false }, word.due(a.animals, mate.at)).map(write) }); }
      while (way.length && way[0].at <= t) for (const raw of way.shift()!.raw) { const m = read(raw); if (m?.t === 'dead' && m.wild) trails.push(m.at, m.wild); }
      b.follow(1 / 60, trails.at(t - slow), mate.at, mate.you); each?.();
    }
  } };
}
describe('the second player', () => {
  it('sees them where they are, a moment later, and moving without a jerk', () => {
    const w = two(), a = w.a.animals[0], b = w.b.animals[0], at = someone(a.x + 9, a.z), past: { t: number; x: number; z: number }[] = []; let worst = 0, jump = 0, was = { x: b.x, z: b.z }, n = 0;
    w.run(6, at, () => { past.push({ t: w.t, x: a.x, z: a.z }); const then = past.find((p) => p.t >= w.t - 0.05 - LATE); if (n++ > 60 && then) { worst = Math.max(worst, gap(then, b)); jump = Math.max(jump, gap(was, b) * 60); } was = { x: b.x, z: b.z }; });
    expect(gap(a, at.at)).toBeGreaterThan(25); expect(worst).toBeLessThan(0.6); expect(jump).toBeLessThan(14); expect(b.state).toBe(a.state);
  });
  it('sees one go down at once that they shot themselves, and it stays down', () => {
    const w = two(0.15), i = 0, a = w.a.animals[i], b = w.b.animals[i], at: Mate = { at: { x: a.x + 20, z: a.z }, you: null }; w.run(1, at); expect(w.b.strike(b, 25, at.at)).toBe(false); expect(b.state).not.toBe('dead'); expect(w.b.strike(b, 25, at.at)).toBe(true); expect(b.state).toBe('dead');
    let up = 0; w.run(0.3, at, () => { if (b.state !== 'dead') up++; }); w.a.strike(a, 25, at.at); w.a.strike(a, 25, at.at); w.run(3, at, () => { if (b.state !== 'dead') up++; }); expect(up).toBe(0); expect(a.state).toBe('dead'); expect(gap(a, b)).toBeLessThan(0.5);
  });
  it('sees it get up again if the first one knows better', () => { const w = two(), b = w.b.animals[0], at: Mate = { at: { x: b.x + 20, z: b.z }, you: null }; w.run(1, at); w.b.strike(b, 999, at.at); w.run(3, at); expect(b.state).not.toBe('dead'); });
  it('takes one apart that is then gone for both, and it does not come back for a moment', () => {
    const w = two(0.15), a = w.a.animals[0], b = w.b.animals[0], at: Mate = { at: { x: a.x + 3, z: a.z }, you: null }; w.a.kill(a); w.run(1, at); expect(w.b.fallen(b, 2)).toBe(b); w.b.take(b); let back = 0; w.run(0.2, at, () => { if (!b.taken) back++; }); w.a.take(a); w.run(3, at, () => { if (!b.taken) back++; }); expect(back).toBe(0); expect(w.a.fallen(a, 2)).toBeNull();
    const c = two(), d = c.a.animals[1], e = c.b.animals[1]; c.a.kill(d); c.run(1, at); c.a.take(d); c.run(1, at); expect(e.taken).toBe(true);
  });
  it('hears the bear, and is hit when it is seen to land', () => {
    const w = two(), a = w.a.animals.find((k) => k.kind === 'bear')!, b = w.b.animals[w.a.animals.indexOf(a)], at = someone(a.x + Math.sin(a.yaw) * 13, a.z + Math.cos(a.yaw) * 13), told: { what: string; who: string; state: string }[] = []; w.run(14, at, () => { for (const d of w.b.told) told.push({ what: d.what, who: d.who, state: b.state }); });
    const what = told.map((d) => d.what); expect(what).toContain('growl'); expect(what.indexOf('roar')).toBeGreaterThan(what.indexOf('growl')); const hits = told.filter((d) => d.what === 'hit'); expect(hits.length).toBe(1); expect(hits[0]).toEqual({ what: 'hit', who: 'you', state: 'swat' }); expect(TEMPER.bear!.done).toBeGreaterThan(14);
  });
  it('goes on from there when the first one is gone', () => {
    const w = two(), b = w.b.animals[0], at = someone(b.x + 9, b.z); w.run(1.5, at); expect(b.state).toBe('flee'); let jump = 0; for (let k = 0; k < 600; k++) { const was = { x: b.x, z: b.z }; w.b.update(1 / 60, 8, at.at, null); jump = Math.max(jump, gap(was, b) * 60); } expect(jump).toBeLessThan(12); expect(b.state).not.toBe('flee');
  });
});

describe('the room', () => {
  it('hands on what the first one says of the animals, and nothing the second one says', () => {
    const one = new Room('aaaa', 1), other = new Room('bbbb', 2); for (let t = 0; t < 1.2; t += 0.1) { const x = one.tick(t, me, 8).out.map(write), y = other.tick(t, me, 8).out.map(write); for (const raw of y) one.hear(raw, t, 8); for (const raw of x) other.hear(raw, t, 8); }
    expect(other.wild(1.2)).toBeNull(); const still = beast({ state: 'stand', speed: 0 }), say = (at: number, id: string) => crowdMsgs(id, at, { up: new Map(), lie: new Map(), raid: false }, [still]).map(write);
    for (const raw of say(1.2, 'aaaa')) other.hear(raw, 1.2, 8); for (const raw of say(1.2, 'bbbb')) one.hear(raw, 1.2, 8); expect(other.wild(2)!.get(3)).toEqual(still); expect(one.wild(2)).toBeNull(); expect(other.wild(1.2 + SILENT + 0.5)).toBeNull();
  });
  it('hands on a hit and a carcass that was taken, from either of them', () => {
    const one = new Room('aaaa', 1), hi = write({ t: 'hi', v: (JSON.parse(write(new Room('cccc', 3).tick(0, null, 8).out[0])) as { v: number }).v, id: 'bbbb', born: 2, who: 'him', hours: 8, ask: false }); one.hear(hi, 0, 8);
    expect(one.hear(write({ t: 'beast', id: 'bbbb', i: 4, n: 25, by: [1.5, -2.5], took: false, where: 'heart' }), 1, 8)).toEqual([{ beast: { t: 'beast', id: 'bbbb', i: 4, n: 25, by: [1.5, -2.5], took: false, where: 'heart' } }]); expect(one.hear(write({ t: 'beast', id: 'bbbb', i: 4, n: 0, by: [0, 0], took: true, where: 'body' }), 1, 8)).toMatchObject([{ beast: { i: 4, took: true } }]);
    for (const m of [{ i: -1, n: 1, by: [0, 0] }, { i: 1.5, n: 1, by: [0, 0] }, { i: 1, n: 1, by: [0] }, { i: 1, n: 'x', by: [0, 0] }]) expect(read(JSON.stringify({ t: 'beast', id: 'bbbb', ...m }))).toBeNull();
  });
});
