import { describe, expect, it } from 'vitest';
import { Kit, LAYERS, PACK, pictureAt } from '../src/world/kit';

const at = (k: Kit, i: number) => { const a = k.geometry().getAttribute('_layer'); return { picture: pictureAt(a.getX(i)), high: a.getY(i) * PACK.tall + PACK.low, under: a.getZ(i) * PACK.under, inside: a.getW(i) }; };

describe('the carpenter', () => {
  it('writes down which picture, how high, how far under the top, and whether it is a room', () => {
    const k = new Kit(); k.top = 3; k.face([[0, -0.6, 0], [2, -0.6, 0], [2, 2.4, 0], [0, 2.4, 0]], { layer: 'siding' });
    k.top = null; k.indoors = true; k.face([[0, 0, 0], [2, 0, 0], [2, 2.4, 0], [0, 2.4, 0]], { layer: 'paper3' });
    const [low, high, room] = [at(k, 0), at(k, 2), at(k, 6)];
    expect(low.picture).toBe(LAYERS.indexOf('siding')); expect(low.high).toBeCloseTo(-0.6, 2); expect(low.under).toBeCloseTo(3.6, 2); expect(low.inside).toBe(0);
    expect(high.high).toBeCloseTo(2.4, 2); expect(high.under).toBeCloseTo(0.6, 2);
    expect(room.picture).toBe(LAYERS.indexOf('paper3')); expect(room.under).toBeCloseTo(PACK.under, 3); expect(room.inside).toBe(1);
  });
  it('tips what came loose round the end that holds, whichever way the wall looks', () => {
    for (const yaw of [0, 0.7, Math.PI / 2]) {
      const k = new Kit(); k.at(5, 1, -3, yaw); k.slab(0, 0.2, 0, 0.2, 0, 0.05, { layer: 'wood' }); const since = k.points, old = k.geometry().getAttribute('position').getY(0);
      k.slab(1, 3, 2, 2.4, 0, 0.05, { layer: 'wood' }); k.tip(since, [1, 2.4, 0], [0, 0, 1], -Math.PI / 6); const g = k.geometry(), p = g.getAttribute('position'), n = g.getAttribute('normal'), a = k.spot(1 + 2 * Math.cos(Math.PI / 6), 2.4 - 1, 0.05);
      expect(p.getY(0)).toBe(old); const [x, y, z] = [p.getX(since + 2), p.getY(since + 2), p.getZ(since + 2)]; expect(x).toBeCloseTo(a.x, 4); expect(y).toBeCloseTo(a.y, 4); expect(z).toBeCloseTo(a.z, 4); expect(n.getX(since)).toBeCloseTo(Math.sin(yaw), 1); expect(n.getZ(since)).toBeCloseTo(Math.cos(yaw), 1);
    }
  });
  it('keeps every picture apart', () => {
    LAYERS.forEach((layer, i) => { const k = new Kit(); k.face([[0, 0, 0], [1, 0, 0], [1, 1, 0]], { layer }); expect(at(k, 0).picture).toBe(i); });
  });
  it('sends only numbers the graphics card reads as they are', () => {
    // three r186 widens 16-bit numbers that are not `normalized`, half floats too, and then reads them wrong
    const k = new Kit(); for (let i = 0; i < 90; i++) k.box(i, 0, 0, 1, 1, 1, { layer: 'brick' });
    const g = k.geometry(); for (const [name, a] of Object.entries(g.attributes)) { if (!(a.array instanceof Float32Array)) expect(a.normalized, name).toBe(true); expect((a.array.BYTES_PER_ELEMENT * a.itemSize) % 4, name).toBe(0); expect(a.count, name).toBe(90 * 24); }
    expect(g.index!.count).toBe(90 * 36);
  });
});
