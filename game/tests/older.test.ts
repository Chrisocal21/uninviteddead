/** Browsers without WebGPU: pictures come back with the bottom row first, and nobody says when the graphics chip is done. */
import { describe, expect, it } from 'vitest';
import { dull, turnOver } from '../src/hud/rows';
import { gpuDone, pacing } from '../src/land/render/pacing';

describe('a picture with its bottom row first', () => {
  const rows = (...of: number[]) => Uint8ClampedArray.from(of.flatMap((r) => Array<number>(8).fill(r))); // two dots wide
  it('is turned over', () => { expect(turnOver(rows(1, 2, 3), 2, 3)).toEqual(rows(3, 2, 1)); expect(turnOver(rows(1, 2, 3, 4), 2, 4)).toEqual(rows(4, 3, 2, 1)); expect(turnOver(rows(7), 2, 1)).toEqual(rows(7)); });
  it('is as it was when turned over twice', () => { const px = Uint8ClampedArray.from({ length: 6 * 5 * 4 }, (_, i) => (i * 37) % 256); expect(turnOver(turnOver(px.slice(), 6, 5), 6, 5)).toEqual(px); });
});

describe('a duller picture', () => {
  it('loses color and light, and leaves what is see-through alone', () => { const px = dull(Uint8ClampedArray.from([200, 100, 40, 255, 90, 90, 90, 7]), 0.5, 0.8), [r, g, b] = px; expect(r - b).toBeCloseTo((200 - 40) * 0.5 * 0.8, -1); expect(r).toBeGreaterThan(g); expect([...px.slice(3)]).toEqual([255, 72, 72, 72, 7]); });
  it('stays as it was when nothing is asked', () => { const px = Uint8ClampedArray.from([12, 200, 90, 255]); expect(dull(px.slice(), 1, 1)).toEqual(px); });
});

describe('knowing when the graphics chip is done, without WebGPU', () => {
  /** `after`: how many looks until the fence is reached. `lost`: it never is. */
  const chip = (after: number, lost = false) => { let looks = 0; const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, TIMEOUT_EXPIRED: 2, CONDITION_SATISFIED: 3, WAIT_FAILED: 4, open: 0, fenceSync: () => { gl.open++; return {}; }, flush: () => {}, deleteSync: () => { gl.open--; }, clientWaitSync: () => (++looks < after ? 2 : lost ? 4 : 3), looks: () => looks }; return gl; };
  it('waits for the fence and takes it away again', async () => { const gl = chip(3); await gpuDone({ backend: { gl } })!(); expect(gl.looks()).toBe(3); expect(gl.open).toBe(0); });
  it('says so when the chip is gone', async () => { const gl = chip(2, true); await expect(gpuDone({ backend: { gl } })!()).rejects.toThrow('lost'); expect(gl.open).toBe(0); });
  it('asks WebGPU where there is one, and nobody where there is neither', async () => { let asked = 0; await gpuDone({ backend: { device: { queue: { onSubmittedWorkDone: async () => { asked++; } } } } })!(); expect(asked).toBe(1); expect(gpuDone({ backend: {} })).toBeNull(); });
  it('counts the work and not the wait for the screen, so a fast computer is seen on a slow screen', async () => {
    let clock = 1000; const got: number[] = [], p = pacing({ renderer: { getPixelRatio: () => 1, setPixelRatio: () => {} }, min: 0.5, done: async () => { clock += 5; }, now: () => clock });
    p.measure((_, cost) => got.push(cost)); p.frame(1 / 60, clock); await new Promise((r) => setTimeout(r)); expect(got).toHaveLength(1); expect(got[0]).toBeCloseTo(0.005);
  });
});
