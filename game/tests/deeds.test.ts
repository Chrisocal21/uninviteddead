/** What the free hand does, what it holds, and how. */
import { describe, expect, it } from 'vitest';
import { ITEM_IDS } from '../src/loot/loot';
import { ANCHORS, OPEN, anchorOf } from '../src/player/anchors';
import { ARM, BENDS, DEED_IDS, bendTo, bentAt, blowsAt, changed, deedFor, doing, kneels, muchAt, reachAt } from '../src/player/deeds';
import { MEALS } from '../src/player/meal';
import type { PlayerState } from '../src/player/state';
import { Use } from '../src/player/use';
import { pack, unpack } from '../src/player/wire';

const HANDS = DEED_IDS.filter((d) => d !== 'chop');
describe('the hand while you do something', () => {
  it('starts and ends out of sight, and never jumps', () => {
    for (const how of HANDS) {
      for (const k of [0, 1]) { const { at } = reachAt(how, k); expect(at[1], how).toBeLessThan(-0.4); }
      let was = reachAt(how, 0); const steps = Math.ceil(doing(how).long * 60);
      for (let i = 1; i <= steps; i++) { const now = reachAt(how, i / steps); expect(Math.hypot(...now.at.map((v, j) => v - was.at[j])), `${how} at ${i / steps}`).toBeLessThan(0.085); expect(Math.max(...now.turn.map((v, j) => Math.abs(v - was.turn[j]))), `${how} at ${i / steps}`).toBeLessThan(0.45); was = now; }
    }
  });
  it('shows you the hand, not only the end of a sleeve', () => { // the fingertips stand higher in your view than the wrist, or the cuff hides them
    const high = (y: number, z: number) => Math.atan2(y, -z), HAND = 0.17;
    for (const how of ['take', 'put', 'rummage', 'drawer', 'sow'] as const) for (let k = 0.2; k <= 0.8; k += 0.02) { const { at: [, y, z], turn: [pitch, yaw] } = reachAt(how, k); expect(high(y + HAND * Math.sin(pitch), z - HAND * Math.cos(pitch) * Math.cos(yaw)) - high(y, z), `${how} at ${k.toFixed(2)}`).toBeGreaterThan(0.04); }
  });
  it('reaches with an open hand, turned the way it will hold the thing, and only then closes round it', () => {
    const { shows, does } = doing('take'), from = shows![0]; expect(from, 'it is gone from where it was when you hold it, and not before').toBe(does);
    const before = reachAt('take', from - 0.03), held = reachAt('take', 0.6); expect(before.grip).toBe('loose'); expect(held.grip).toBe('fist'); expect(Math.abs(before.turn[2] - held.turn[2]), 'no twist on the way').toBeLessThan(0.15); expect(held.at[2], 'to you').toBeGreaterThan(before.at[2] + 0.1);
  });
  it('goes to where the thing really is, holds on, and brings it to you', () => {
    const { does, long, meets } = doing('take'); for (const to of [[0, 0, -0.64], [0.2, -0.25, -0.5], [-0.25, 0.2, -0.64], [0.1, -0.3, -0.35]] as const) {
      for (const k of [meets![0], does, meets![1]]) expect(Math.hypot(...reachAt('take', k, to).at.map((v, j) => v - to[j])), `${to} at ${k}`).toBeLessThan(0.02);
      for (const k of [0, 1]) expect(reachAt('take', k, to).at).toEqual(reachAt('take', k).at);
      let was = reachAt('take', 0, to); for (let i = 1; i <= long * 60; i++) { const now = reachAt('take', i / (long * 60), to); expect(Math.hypot(...now.at.map((v, j) => v - was.at[j])), `no jump at ${i}`).toBeLessThan(0.085); was = now; }
    }
  });
  it('takes your eye down to it and up again, and only as far as an arm is too short', () => {
    expect(bentAt('take', 0)).toBe(0); expect(bentAt('take', doing('take').does)).toBe(1); expect(bentAt('take', 1)).toBe(0); expect(bentAt('push', 0.5)).toBe(0); expect(bendTo(0.6)).toBe(0); expect(bendTo(1.2)).toBeCloseTo(1.2 - ARM - 0.1); expect(bendTo(9)).toBe(BENDS);
    expect(kneels('take', -0.9)).toBe(true); expect(kneels('take', 0)).toBe(false); expect(kneels('rummage', 0)).toBe(true); expect(kneels('push', -0.9)).toBe(false);
  });
  it('remembers where the thing is for as long as the hand is out, and no longer', () => { const u = new Use(), at = { x: 1, y: 2, z: 3 }; u.start('search', 'take', 'gas', undefined, at); expect(u.at).toBe(at); for (let t = 0; t < 1.2; t += 1 / 60) u.update(1 / 60); expect(u.at).toBeNull(); u.touch('push'); expect(u.at).toBeNull(); });
  it('stays within reach of an arm', () => { for (const how of HANDS) for (let k = 0; k <= 1; k += 0.02) expect(Math.hypot(...reachAt(how, k).at), how).toBeLessThan(0.72); });
  it('does the thing while the hand is there', () => { for (const how of HANDS) { const { does } = doing(how); expect(does).toBeLessThan(0.95); if (does) expect(muchAt(does), how).toBeGreaterThan(0.95); } });
  it('brings the body in and lets it go again', () => { expect(muchAt(0)).toBe(0); expect(muchAt(1)).toBe(0); expect(muchAt(0.5)).toBe(1); });
  it('chops a trunk in three blows', () => { expect([0, 0.34, 0.67, 1].map((k) => blowsAt(k).n)).toEqual([0, 1, 2, 2]); expect(blowsAt(0.5).k).toBeCloseTo(0.5); });
});

describe('which move goes with which words', () => {
  const says: [string, string][] = [
    ['G to fill a bottle from the river', 'dip'], ['fill 3 bottles at the tap', 'fill'], ['fill a bottle from the tank', 'fill'], ['fill 2 bottles from the river', 'dip'], ['drink. It is not clean', 'sip'], ['pour the gas in', 'pour'], ['pull the cord', 'cord'], ['Burning low. G to put a branch on', 'put'], ['G to gather branches', 'take'], ['G to pull plant fiber', 'take'], ['G to pick berries', 'take'], ['pick up the deer', 'heave'], ['G to pick berries', 'take'],
    ['G to cut it up. 2 logs in it', 'chop'], ['help Wes up', 'help'], ['G to open the door', 'push'], ['G to shut the door', 'pull'], ['turn the taps back', 'turn'], ['open the fridge', 'pull'], ['shut the freezer', 'push'], ['pull the drawer out', 'pull'], ['push the drawer in', 'push'], ['lift the lid', 'lift'], ['put the lid down', 'push'], ['look in the tank', 'lift'],
    ['take 2 cans of beans from the fridge', 'take'], ['pick it up. It is heavy', 'take'], ['put raw meat in the freezer', 'put'], ['lay the deer in the bed', 'put'], ['G to take the can of gas', 'take'], ['flush it', 'press'], ['talk to Wes', 'press'], ['cast your line', 'press'], ['G to fill your can from its tank', 'fill'], ['open the tailgate', 'pull'],
  ];
  it('is what a person would do', () => { for (const [say, how] of says) expect(deedFor(say).how, say).toBe(how); });
  it('always has a move, even for words it does not know', () => { expect(deedFor('').how).toBe('press'); expect(deedFor('wave at the moon').how).toBe('press'); });
  it('only ever holds what a hand can hold', () => { for (const [say] of says) { const { item } = deedFor(say); if (item) expect(anchorOf(item), say).not.toBeNull(); } });
});

describe('what is in the hand', () => {
  it('knows for every thing where the hand goes, or that it is too big for one', () => { for (const id of ITEM_IDS) expect(id in ANCHORS, id).toBe(true); });
  it('keeps the big and the floppy out of it', () => { for (const id of ['generator', 'log', 'plank', 'bedroll', 'bullbar', 'rambar', 'hoodrack', 'roofrack', 'jacket', 'jeans', 'boots'] as const) expect(anchorOf(id), id).toBeNull(); });
  it('holds everything you can eat or drink', () => { for (const id of Object.keys(MEALS) as (keyof typeof ANCHORS)[]) expect(anchorOf(id), id).not.toBeNull(); });
  it('is as big as the real thing', () => { for (const a of [...Object.values(ANCHORS), ...Object.values(OPEN)]) if (a) { expect(a.long).toBeGreaterThan(0.03); expect(a.long).toBeLessThan(0.9); if ('at' in a) expect(Math.abs(a.at ?? 0)).toBeLessThan(0.45); } });
  it('is what you got more of, or else what you gave', () => {
    expect(changed([{ id: 'beans', n: 1 }], [{ id: 'beans', n: 1 }, { id: 'rounds', n: 6 }])).toBe('rounds'); expect(changed([{ id: 'beans', n: 1 }], [{ id: 'beans', n: 3 }])).toBe('beans');
    expect(changed([{ id: 'beans', n: 2 }], [{ id: 'beans', n: 1 }])).toBe('beans'); expect(changed([{ id: 'beans', n: 2 }], [{ id: 'beans', n: 1 }, { id: 'can', n: 1 }])).toBe('can'); expect(changed([], [])).toBeUndefined();
  });
});

describe('doing it', () => {
  const run = (u: Use, s: number) => { const done: string[] = []; for (let t = 0; t < s; t += 1 / 60) { const d = u.update(1 / 60); if (d) done.push(d); } return done; };
  it('gives you the thing while the hand is on it, and the hand comes back after', () => {
    const u = new Use(), { long, does } = doing('yank'); expect(u.start('search', 'yank')).toBe(true); expect(run(u, long * does - 0.05)).toEqual([]); expect(u.now?.what).toBe('search'); expect(run(u, 0.1)).toEqual(['search']); expect(u.now).toBeNull();
    u.holds('branch'); expect(u.deed).toMatchObject({ how: 'yank', item: 'branch' }); expect(reachAt('yank', u.deed!.k).shows).toBe(true); run(u, long); expect(u.deed).toBeNull();
  });
  it('shows what is done at once without holding you up', () => { const u = new Use(); u.touch('push'); expect(u.now).toBeNull(); expect(u.deed?.how).toBe('push'); expect(u.start('eat')).toBe(true); expect(u.deed).toBeNull(); });
  it('stops at once', () => { const u = new Use(); u.start('search', 'rummage'); run(u, 0.3); u.stop(); expect(u.deed).toBeNull(); expect(run(u, 3)).toEqual([]); });
  it('does not start a second thing', () => { const u = new Use(); u.start('search', 'drawer'); expect(u.start('search', 'take')).toBe(false); u.touch('push'); expect(u.deed?.how).toBe('drawer'); });
});

it('is seen by who plays with you', () => {
  const me = { x: 1, y: 2, z: 3, yaw: 0.5, pitch: 0, speed: 0, grounded: true, running: false, crouched: 0, prone: 0, lean: 0, climbing: null, gun: 'pistol', ammo: 9, aiming: false, reload: null, bash: null, shots: 0, down: false, use: null } as PlayerState;
  for (const how of DEED_IDS) { const there = unpack(JSON.parse(JSON.stringify(pack({ ...me, deed: { how, k: 0.5, item: 'branch' } })))); expect(there.deed?.how).toBe(how); expect(there.deed?.k).toBeCloseTo(0.5, 1); expect(there.deed?.item).toBe('branch'); }
  expect(unpack(pack(me)).deed).toBeUndefined(); expect(unpack(pack({ ...me, bash: 0.3, gun: 'hatchet', wood: true })).wood).toBe(true);
});
