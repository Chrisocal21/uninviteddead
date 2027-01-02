/** All of Concrete as the animals know it, without a browser: its ground, its water, its woods, its houses and its streets. For tests. */
import { readFileSync } from 'node:fs';
import type { Place } from '../src/animals/herds';
import { sampleHeight } from '../src/land/valley/generate/shape';
import { gradeStreets } from '../src/land/valley/generate/streets';
import { sdPolygon } from '../src/land/valley/geom';
import { loadReal } from '../src/land/valley/real';
import type { Pt, Road } from '../src/land/valley/types';
import { AREA } from '../src/world/concrete';
import { groundsOf } from '../src/world/grounds';
import { street } from '../src/world/plots';
import { walls } from '../src/world/solid';

export async function concreteLand() {
  globalThis.fetch = (async (u: string) => new Response(readFileSync(`public${u}`))) as unknown as typeof fetch;
  const { layout, plots, clutter, sites } = AREA, real = layout.real!, half = layout.size / 2, roads = layout.roads! as Road[];
  const land = await loadReal(real.base, real.river, layout.size, real.inner, real.filled); gradeStreets(land.g, layout, land.water);
  const M = land.water.mapGrid, cell = layout.size / (M - 1), node = (x: number, z: number) => Math.max(0, Math.min(M - 1, Math.round((z + half) / cell))) * M + Math.max(0, Math.min(M - 1, Math.round((x + half) / cell)));
  const heightAt = (x: number, z: number) => sampleHeight(land.g, x, z), things = clutter.items.filter((i) => i.kind !== 'paper').map((i) => i.points), made = groundsOf(sites ?? [], things, []).solids(heightAt);
  const outlines: Pt[][] = [...plots.map((q) => q.p), ...made.solids.map((s) => s.points), ...made.hard.map((s) => s.points), ...things], wallPush = walls(outlines);
  const wet = (x: number, z: number) => land.water.kind[node(x, z)] > 0, place: Place = { heightAt, waterDepthAt: (x, z) => { const l = land.water.level[node(x, z)]; return wet(x, z) ? Math.max(0.5, l - heightAt(x, z)) : 0; }, trunksNear: () => [], inside: (x, z, m = 0) => Math.max(Math.abs(x), Math.abs(z)) <= half - m, biomeAt: (x, z) => ({ forest: land.woods[node(x, z)] / 255 }) as ReturnType<Place['biomeAt']>, wallPush };
  /** How steep it is there, over a few metres. */
  const steep = (x: number, z: number, e = 2) => Math.hypot(heightAt(x + e, z) - heightAt(x - e, z), heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
  /** How far it is to the nearest house (m), below 0 inside one. */
  const house = (x: number, z: number) => { let d = 999; for (const q of plots) if (Math.hypot(q.p[0].x - x, q.p[0].z - z) < 150) d = Math.min(d, sdPolygon({ x, z }, q.p)); return d; };
  return { place, half, wet, steep, house, /** How far it is to the edge of the nearest street (m), below 0 on it. */ road: (x: number, z: number) => street({ x, z }, roads).d, street: (x: number, z: number) => street({ x, z }, roads), forest: (x: number, z: number) => land.woods[node(x, z)] / 255 };
}
