import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BONES, CLIPS, chains, namesIn } from '../src/body/clips';

const AT = 'public/assets/animations', glb = (f: string) => { const b = readFileSync(f); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as { nodes: { name?: string }[]; animations?: { name: string }[]; meshes?: unknown[]; images?: unknown[] }; };
const registry = JSON.parse(readFileSync(`${AT}/registry.json`, 'utf8')) as { shared: Record<string, { source: string; clip: string; from_s: number; to_s: number }>; sources: Record<string, { from: string; clips: Record<string, { seconds: number }> }>; bodies: Record<string, { rig: string }> };
const names = (f: string) => new Set(glb(`public/assets/${f}.glb`).nodes.map((n) => n.name ?? ''));

describe('the shared moves', () => {
  it('has every one in one small file', () => {
    const j = glb(`${AT}/humanoid.glb`); expect(j.animations!.map((a) => a.name).sort()).toEqual([...CLIPS].sort());
    expect(statSync(`${AT}/humanoid.glb`).size).toBeLessThan(700_000);
  });
  it('knows where each came from', () => {
    expect(Object.keys(registry.shared).sort()).toEqual([...CLIPS].sort());
    for (const m of Object.values(registry.shared)) { const c = registry.sources[m.source].clips[m.clip]; expect(m.to_s).toBeGreaterThan(m.from_s); expect(m.to_s).toBeLessThan(2 * c.seconds + 0.01); /* a loop may go on over its end */ }
  });
  it('lists every source file, and those hold nothing but moves', () => {
    const files = readdirSync(`${AT}/source`, { recursive: true }).map((f) => String(f).replaceAll('\\', '/')).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4));
    expect(files.sort()).toEqual(Object.keys(registry.sources).sort());
    for (const f of files) { const j = glb(`${AT}/source/${f}.glb`); expect(j.meshes ?? j.images).toBeUndefined(); expect(j.animations!.map((a) => a.name).sort()).toEqual(Object.keys(registry.sources[f].clips).sort()); expect(registry.sources[f].from).toBeTruthy(); }
  });
});

describe('any body can wear them', () => {
  it('knows the bones of every person in the game folder', () => {
    for (const [f, b] of Object.entries(registry.bodies)) {
      expect(existsSync(`public/assets/${f}.glb`)).toBe(true); if (b.rig === 'animal') continue;
      const has = names(f), got = namesIn((n) => has.has(n)).filter(Boolean).length; expect([f, got]).toEqual([f, { humanoid_52: 22, humanoid_28: 22, raider_22: 21, townsfolk_13: 13 }[b.rig]]);
    }
    expect(() => namesIn((n) => names('animals/deer').has(n))).toThrow();
  });
  it('makes a bone do the turns of those it lacks above it', () => {
    const at = (k: string) => (BONES as readonly string[]).indexOf(k), all = chains(BONES.map(() => true));
    expect(all.every((c, i) => c!.turns.length === 1 && c!.turns[0] === i)).toBe(true); expect(all[at('LeftArm')]!.up).toBe(at('LeftShoulder'));
    const has = names('people/mechanic'), few = chains(namesIn((n) => has.has(n)).map(Boolean));
    expect(few[at('Spine')]).toBeNull(); expect(few[at('Spine2')]).toEqual({ up: 0, turns: [at('Spine'), at('Spine1'), at('Spine2')] }); // its one back bone is the top of ours
    expect(few[at('LeftArm')]).toEqual({ up: at('Spine2'), turns: [at('LeftShoulder'), at('LeftArm')] }); expect(few[at('Head')]!.turns).toEqual([at('Neck'), at('Head')]);
  });
});
