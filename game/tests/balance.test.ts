/** Is there enough stuff in Concrete? Adds up what can be found in the town (searched places, wood pulled apart, the dead) and what the goals and one small house take. Reads the rules only, changes nothing. `BALANCE=1 npx vitest run tests/balance.test.ts` prints the tables that are in docs/BALANCE.md. */
import { describe, expect, it } from 'vitest';
import { cabin, townHouse } from '../src/build/house';
import { CAR, stripOf, stripStreet, together } from '../src/build/strip';
import { COSTS } from '../src/build/pieces';
import { total } from '../src/build/plans';
import { BOX_NEEDS } from '../src/camp/boxes';
import { RECIPES } from '../src/camp/craft';
import { LEVELS } from '../src/life/level';
import { FED, WATERED } from '../src/life/needs';
import { EVERY, sizeOf } from '../src/life/raid';
import { ITEMS, LIVES, Pockets, type Life, type Spot, type Stack } from '../src/loot/loot';
import { goodsIn, type Goods } from '../src/loot/shops';
import { chestPlaces } from '../src/world/camps';
import { carPlaces, isCar } from '../src/world/clutter';
import { CLUTTER, CONCRETE, KIT, OPEN, PLOTS } from '../src/world/concrete';
import { insideOf, roomPlaces } from '../src/world/inside';
import { COST } from '../src/world/ways';

const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// The town as main.ts builds it: the buildings you can go into, then the storeys of the houses made of the kit.
const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), storeys = KIT.flatMap((i) => townHouse(PLOTS[i]).rooms), rooms = [...insides, ...storeys];
// The first hammer and 12 nails are always in the cupboard of the house nearest where you start (main.ts).
const start = CONCRETE.viewpoints.at(-1)!.pos, near = insides.filter((s) => s.plan === 'house').sort((a, b) => Math.hypot(a.front.a.x - start.x, a.front.a.z - start.z) - Math.hypot(b.front.a.x - start.x, b.front.a.z - start.z))[0];
const toolbox = near.blocks.find((b) => b.spot === 'cupboard');
type Place = { spot: Spot; sure?: Stack[]; goods?: Goods };
const planOf = new Map(rooms.flatMap((s) => s.blocks.map((b) => [b, s.plan] as const)));
const places: Place[] = [
  ...roomPlaces(rooms).map(({ place }) => (place === toolbox ? { spot: place.spot!, sure: [{ id: 'hammer', n: 1 }, { id: 'nails', n: 12 }] as Stack[] } : { spot: place.spot!, goods: goodsIn(planOf.get(place)!, place) })),
  ...carPlaces(CLUTTER.items).map(({ place }) => ({ spot: place.spot })),
  ...chestPlaces().map(({ place }) => ({ spot: place.spot, sure: place.sure })),
];
// Everything that comes apart, once each: by the tool it takes, and what is in all of it.
const strips = [...CLUTTER.items.flatMap((i) => (isCar(i.kind) ? CAR.map((_, n) => stripStreet(i.kind, CAR.slice(0, n))) : [stripStreet(i.kind)])), ...rooms.flatMap((s) => s.blocks.map((b) => stripOf(b, s.plan)))].filter((s) => s !== null);
const parts = (only?: string) => together(strips.filter((s) => !only || s.tool === only).flatMap((s) => s.gives));

/** What we add up. */
type Sum = { plank: number; nails: number; foodPts: number; waterPts: number; medic: number; healPts: number; rounds: number; shells: number; hammer: number; hatchet: number };
const zero = (): Sum => ({ plank: 0, nails: 0, foodPts: 0, waterPts: 0, medic: 0, healPts: 0, rounds: 0, shells: 0, hammer: 0, hatchet: 0 });
const addIn = (t: Sum, all: Stack[]) => {
  for (const { id, n } of all) {
    const it = ITEMS[id] as { kind: string; feeds?: number; wets?: number; heals?: number };
    if (id === 'plank') t.plank += n; else if (id === 'nails') t.nails += n; else if (id === 'rounds') t.rounds += n; else if (id === 'shells') t.shells += n; else if (id === 'hammer') t.hammer += n; else if (id === 'hatchet') t.hatchet += n;
    if (it.kind === 'food' || it.kind === 'water') { t.foodPts += (it.feeds ?? 0) * n; t.waterPts += (it.wets ?? 0) * n; }
    if (it.kind === 'medic') { t.medic += n; t.healPts += (it.heals ?? 0) * n; }
  }
};
const KEYS = Object.keys(zero()) as (keyof Sum)[];
/** Every place searched once, `runs` times over: the average, and a bad run (one in ten is worse). */
function town(finds: number, short = 0, runs = 300): { mean: Sum; low: Sum } {
  const all: Sum[] = [];
  for (let r = 0; r < runs; r++) {
    const p = Object.assign(new Pockets(luck(1000 + r * 7919)), { plenty: finds }), t = zero();
    for (const q of places) addIn(t, q.sure ?? p.in(q.spot, short, 0, q.goods));
    all.push(t);
  }
  const mean = zero(), low = zero();
  for (const k of KEYS) { const v = all.map((s) => s[k]).sort((a, b) => a - b); mean[k] = v.reduce((a, b) => a + b, 0) / runs; low[k] = v[Math.floor(runs * 0.1)]; }
  return { mean, low };
}
/** What 100 of the dead have on them, on average. They keep coming, so this has no end. */
function dead(finds: number, short = 0, n = 40000): Sum {
  const p = Object.assign(new Pockets(luck(77)), { plenty: finds }), t = zero();
  for (let i = 0; i < n; i++) addIn(t, p.of(p.life() as Life, short));
  for (const k of KEYS) t[k] = (t[k] * 100) / n;
  return t;
}

// What it takes.
const goals = { boards: { plank: 4 * COST.board.plank, nails: 4 * COST.board.nails }, box: { plank: BOX_NEEDS.plank, nails: BOX_NEEDS.nails }, rod: { plank: 0, nails: RECIPES.rod.needs.nails ?? 0 }, build: { plank: COSTS.wall.plank, nails: COSTS.wall.nails } };
const goalsAll = Object.values(goals).reduce((s, c) => ({ plank: s.plank + c.plank, nails: s.nails + c.nails }), { plank: 0, nails: 0 });
const small = cabin({ x: 0, z: 0 }, 0, 0), house = total(small);
const kinds = small.reduce<Record<string, number>>((m, p) => ({ ...m, [p.kind]: (m[p.kind] ?? 0) + 1 }), {});
/** A day: 16 hours awake, 8 asleep at 0.4 of the need. Points out of 100. */
const day = 16 + 8 * 0.4, foodDay = (day * 100) / FED, waterDay = (day * 100) / WATERED;
/** The dead in the first 10 hordes, one every fifth night, each bigger than the last. */
const horde10 = Array.from({ length: 10 }, (_, t) => sizeOf(t)).reduce((a, b) => a + b, 0);

describe('is there enough stuff in Concrete', () => {
  const normal = town(LEVELS.normal.finds);
  it('has places to search, things to take apart and a sure hammer', () => {
    expect(places.length).toBeGreaterThan(50);
    const all = new Map(parts().map((g) => [g.id, g.n])); for (const [id, n] of [['plank', 1000], ['nails', 1000], ['scrap', 300], ['cloth', 100], ['parts', 100]] as const) expect(all.get(id) ?? 0, id).toBeGreaterThan(n);
    expect(toolbox).toBeTruthy();
    expect(normal.low.hammer).toBeGreaterThanOrEqual(1);
  });
  it('prints the tables for docs/BALANCE.md', () => {
    if (!process.env.BALANCE) return;
    const f = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1)), out: string[] = [];
    const bySpot = places.reduce<Record<string, number>>((m, q) => ({ ...m, [q.spot]: (m[q.spot] ?? 0) + 1 }), {});
    out.push(`Places to search: ${places.length} (${Object.entries(bySpot).map(([k, v]) => `${k} ${v}`).join(', ')})`);
    out.push(`Buildings: ${insides.length} open, ${KIT.length} kit houses with ${storeys.length} storeys. Things that come apart: ${strips.length} (${['hammer', 'wrench', 'screwdriver', 'blade', 'hands'].map((t) => `${t} ${strips.filter((s) => s.tool === t).length}`).join(', ')})`);
    for (const t of [undefined, 'hammer', 'wrench', 'screwdriver', 'blade', 'hands']) out.push(`Out of it${t ? ` with ${t}` : ''}: ${parts(t).map((g) => `${g.id} ${g.n}`).join(', ')}`);
    const fences = strips.filter((s) => s.name === 'fence'); out.push(`Fences: ${fences.length}`);
    for (const [name, l] of Object.entries(LEVELS)) { const { mean, low } = town(l.finds), d = dead(l.finds); out.push(`${name}: ` + KEYS.map((k) => `${k} ${f(mean[k])}/${f(low[k])}/${f(d[k])}`).join(', ')); }
    for (const [name, l] of Object.entries(LEVELS)) { const { mean, low } = town(l.finds, 1), d = dead(l.finds, 1); out.push(`${name}, out of rounds the whole time: rounds ${f(mean.rounds)}/${f(low.rounds)}/${f(d.rounds)}, shells ${f(mean.shells)}/${f(low.shells)}/${f(d.shells)}`); }
    out.push(`Goals: ${JSON.stringify(goals)} all ${JSON.stringify(goalsAll)}`);
    out.push(`Small house (2x2 cabin): ${JSON.stringify(kinds)} = ${JSON.stringify(house)}`);
    out.push(`Per day: food ${f(foodDay)} pts, water ${f(waterDay)} pts. 50 days: food ${f(foodDay * 50)}, water ${f(waterDay * 50)}. Horde dead to night 50: ${horde10} (every ${EVERY} nights)`);
    out.push(`Lives: ${Object.keys(LIVES).join(', ')}. Log gives ${RECIPES.planks.gives.n} planks.`);
    console.log(out.join('\n'));
    expect(out.length).toBeGreaterThan(0);
  });
});
