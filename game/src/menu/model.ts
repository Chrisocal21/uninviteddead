/** The map you open, in 3D: the town in small with every tree and roof, 24 km of fine land round it, and the whole territory beyond. Drawn by the game's own renderer while the menu is up. */
import { BufferAttribute, BufferGeometry, Color, ConeGeometry, DataTexture, Group, InstancedMesh, LinearFilter, Matrix4, Mesh, MeshLambertNodeMaterial, PerspectiveCamera, RedFormat, SRGBColorSpace, Sphere, Texture, UnsignedByteType, Vector3, type DirectionalLight, type Scene, type WebGPURenderer } from 'three/webgpu';
import { color, fog, length, luminance, mix, mx_noise_float, positionGeometry, positionWorld, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
import { breather } from '../land/util/breather';
import { FAR_REACH, loadFar, unzip, unpackRows } from '../land/valley/real';
import { FOG } from './fog';
import { BUILT, REGION, tall, type Area, type View } from './region';

const NEAR = REGION.near;
/** Further away than this the town in small is not drawn (m). */
const TOWN_SEEN = 24000;
/** How little shows through where you have not been, 0 to 1. */
const DARK = 0.88;
/** From `a` to `b` in even steps of about `step`, without the last. */
const run = (a: number, b: number, step: number) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n); };
const smooth = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Heights in rows, read between the samples. */
const reader = (h: Float32Array, nx: number, nz: number, x0: number, x1: number, z0: number, z1: number) => (x: number, z: number) => {
  const i = Math.min(nx - 1.001, Math.max(0, ((x - x0) / (x1 - x0)) * (nx - 1))), j = Math.min(nz - 1.001, Math.max(0, ((z - z0) / (z1 - z0)) * (nz - 1))), a = Math.floor(i), b = Math.floor(j), u = i - a, v = j - b, at = b * nx + a;
  return (h[at] * (1 - u) + h[at + 1] * u) * (1 - v) + (h[at + nx] * (1 - u) + h[at + nx + 1] * u) * v;
};

/** Land over these lines, without the cells `skip` leaves out. `drop`: how far its outer edge hangs down, so no gap shows. `rest`: called between its rows. */
async function land(xs: number[], zs: number[], h: (x: number, z: number) => number, at: (x: number, z: number) => [number, number], skip: (x: number, z: number) => boolean, drop: number, rest: () => Promise<void>): Promise<BufferGeometry> {
  const nx = xs.length, nz = zs.length, rim = 2 * (nx + nz), pos = new Float32Array((nx * nz + rim) * 3), uvs = new Float32Array((nx * nz + rim) * 2), idx: number[] = [];
  const put = (i: number, x: number, y: number, z: number) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; const [u, v] = at(x, z); uvs[i * 2] = u; uvs[i * 2 + 1] = v; };
  for (const [j, z] of zs.entries()) { xs.forEach((x, i) => { const v = j * nx + i; put(v, x, h(x, z), z); if (i < nx - 1 && j < nz - 1 && !skip((x + xs[i + 1]) / 2, (z + zs[j + 1]) / 2)) idx.push(v, v + nx, v + 1, v + 1, v + nx, v + nx + 1); }); await rest(); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('uv', new BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  // the edge, going round
  const round = [...xs.map((_, i) => i), ...zs.map((_, j) => j * nx + nx - 1), ...xs.map((_, i) => nz * nx - 1 - i), ...zs.map((_, j) => (nz - 1 - j) * nx)], n = g.getAttribute('normal'), first = nx * nz;
  round.forEach((v, k) => { put(first + k, pos[v * 3], pos[v * 3 + 1] - drop, pos[v * 3 + 2]); n.setXYZ(first + k, n.getX(v), n.getY(v), n.getZ(v)); const b = round[(k + 1) % rim], c = first + ((k + 1) % rim); idx.push(v, b, first + k, b, c, first + k); });
  g.setIndex(idx); g.boundingSphere = AROUND; return g;
}

/** Around all of it, so nobody has to work it out from every corner. */
const AROUND = new Sphere(new Vector3(), 2e5);
export type MapModel = { /** Get its shaders ready, a little at a time, before it is first drawn. */ warm(v: View): Promise<void>; /** The height of the land there, as drawn (m). */ heightAt(x: number, z: number): number; /** What is open and what is still dark (`fog.ts`). */ cover(open: Uint8Array): void; /** Draws it. */ render(v: View, picked: Area | null, w: number, h: number): void; /** Where a spot on the land is in the window, 0 to 1 across and down, or null behind you. */ spot(x: number, z: number, up?: number): { x: number; y: number } | null };
/** `town`: the small scene the round map was photographed from, with its lights. `ground`: how high its land is. `mid`: where its middle is, and how far across it is. */
export async function createMapModel(renderer: WebGPURenderer, town: Scene, ground: (x: number, z: number) => number, mid = { x: 0, z: 0, size: BUILT }): Promise<MapModel> {
  const HALF = mid.size / 2, rest = breather(), picture = async (f: string) => { const t = new Texture(await createImageBitmap(await (await fetch(REGION.base + f)).blob(), { colorSpaceConversion: 'none' })); t.needsUpdate = true; t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; }, [nx, nz] = REGION.grid;
  const [wideMap, nearMap, hills, rows] = await Promise.all([picture('region.webp'), picture('near.webp'), loadFar(REGION.base), unzip(`${REGION.base}region.dat`)]);
  const wide = reader(unpackRows(rows, nx, nz, 1, 0), nx, nz, REGION.west, REGION.east, REGION.north, REGION.south), fine = reader(hills.h, hills.grid, hills.grid, -FAR_REACH, FAR_REACH, -FAR_REACH, FAR_REACH);
  const { x: X, z: Z } = mid, from = (x: number, z: number) => Math.max(Math.abs(x - X), Math.abs(z - Z)), here = (x: number, z: number) => ground(inside(x - X), inside(z - Z));
  const inside = (v: number) => Math.min(HALF, Math.max(-HALF, v));
  /** Every part meets the next at the same height. */
  const near = (x: number, z: number) => { const out = Math.max(Math.abs(x), Math.abs(z)), k = smooth(NEAR - 1800, NEAR, out), t = 1 - smooth(HALF, HALF + 260, from(x, z)); let y = fine(x, z); if (k) y += (wide(x, z) - y) * k; if (t) y += (here(x, z) - y) * t; return y; };
  const heightAt = (x: number, z: number) => { const out = Math.max(Math.abs(x), Math.abs(z)); return from(x, z) <= HALF ? here(x, z) : out < NEAR ? near(x, z) : wide(x, z); };

  // what cannot be reached yet is duller. The area you chose has its full color.
  const pick = uniform(new Vector3(0, 0, 0)), paint = (map: Texture) => { const m = new MeshLambertNodeMaterial(), c = texture(map, uv()).rgb, p = positionGeometry.xz, k = smoothstep(pick.z.mul(1.06), pick.z.mul(0.96), length(p.sub(vec2(pick.x, pick.y)))); m.colorNode = mix(mix(vec3(luminance(c)), c, 0.62).mul(0.8), c, k); return m; };
  const group = new Group(), detail = new Group(), small = new Group(), nearPaint = paint(nearMap), P = REGION.nearPicture * 2, U = REGION.east - REGION.west, V = REGION.south - REGION.north;
  for (const o of [...town.children]) if ((o as Mesh).isMesh) small.add(o); else if ((o as DirectionalLight).isDirectionalLight) { o.position.x += X; o.position.z += Z; (o as DirectionalLight).target.position.set(X, 0, Z); group.add((o as DirectionalLight).target); }
  small.position.set(X, 0, Z); detail.add(small);
  const lines = (m: number) => [...run(-NEAR, m - HALF, 64), ...run(m - HALF, m + HALF, 64), ...run(m + HALF, NEAR, 64), NEAR], within = (r: number) => (x: number, z: number) => Math.abs(x) < r && Math.abs(z) < r, nearAt = (x: number, z: number): [number, number] => [x / P + 0.5, z / P + 0.5];
  const ring = new Mesh(await land(lines(X), lines(Z), near, nearAt, (x, z) => from(x, z) < HALF, 220, rest), nearPaint), square = (m: number) => [...run(m - HALF, m + HALF, 64), m + HALF], core = new Mesh(await land(square(X), square(Z), near, nearAt, () => false, 0, rest), nearPaint);
  const wx = [...run(REGION.west, -NEAR, 333), ...run(-NEAR, NEAR, 333), ...run(NEAR, REGION.east, 333), REGION.east], wz = [...run(REGION.north, -NEAR, 333), ...run(-NEAR, NEAR, 333), ...run(NEAR, REGION.south, 333), REGION.south];
  const all = new Mesh(await land(wx, wz, wide, (x, z) => [(x - REGION.west) / U, (z - REGION.north) / V], within(NEAR), 700, rest), paint(wideMap));
  // woods past the edge of town, so it does not end in a square of trees
  const trees: number[] = []; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90000 && trees.length < 34000 * 3; i++) { if (i % 500 === 0) await rest(); const x = X + (rnd() - 0.5) * 7000, z = Z + (rnd() - 0.5) * 7000, out = from(x, z); if (out < HALF + 6 || rnd() < smooth(2200, 3500, out)) continue; const y = near(x, z), steep = Math.hypot(near(x + 25, z) - y, near(x, z + 25) - y) / 25; if (steep > 0.05 && steep < 1.2) trees.push(x, y, z); }
  const woods = new InstancedMesh(new ConeGeometry(0.19, 1, 6, 1, true).translate(0, 0.5, 0), new MeshLambertNodeMaterial({ flatShading: true }), trees.length / 3), m = new Matrix4(), dark = new Color('#33452f'), pale = new Color('#4b5b3e'), c = new Color();
  for (let i = 0; i < woods.count; i++) { if (i % 1000 === 0) await rest(); const s = 24 + rnd() * 18; woods.setMatrixAt(i, m.makeScale(s, s, s).setPosition(trees[i * 3], trees[i * 3 + 1] - 1, trees[i * 3 + 2])); woods.setColorAt(i, c.copy(dark).lerp(pale, rnd())); }
  woods.frustumCulled = false; detail.add(woods); group.add(detail, ring, core, all); town.add(group); town.background = new Color('#0d1416');
  // where you have not been: dark smoke over the land. You can just make out that there are mountains
  const open_ = new DataTexture(new Uint8Array(FOG.across * FOG.down), FOG.across, FOG.down, RedFormat, UnsignedByteType); open_.minFilter = open_.magFilter = LinearFilter; open_.needsUpdate = true;
  { const p = positionWorld.xz, at = p.sub(vec2(FOG.x, FOG.z)).div(vec2(FOG.across * FOG.step, FOG.down * FOG.step)), k = texture(open_, at).r, puffs = mx_noise_float(p.div(170)), banks = mx_noise_float(p.div(1500));
    town.fog = null; town.fogNode = fog(mix(color('#1b1b19'), color('#4a4943'), puffs.mul(0.3).add(banks.mul(0.55)).add(0.4).clamp(0, 1)), smoothstep(0.75, 0.2, k.add(puffs.mul(k).mul(k.oneMinus()).mul(1.4))).mul(DARK)); }
  for (const o of town.children) { const s = (o as unknown as Partial<DirectionalLight>).shadow; if (s) { s.mapSize.set(2048, 2048); /* fine enough from this high up, and 100 MB less than for the round map */ s.autoUpdate = false; s.needsUpdate = true; } }

  const camera = new PerspectiveCamera(35, 1, 1, 1e6), look = new Vector3(), v3 = new Vector3(); let up = 1;
  /** Stand the camera where this view is from. */
  const aim = (v: View, picked: Area | null, w: number, h: number) => {
    up = tall(v.far); group.scale.y = up; detail.visible = v.far < TOWN_SEEN; core.visible = !detail.visible;
    if (picked) pick.value.set(picked.x, picked.z, picked.r); else pick.value.set(X, Z, HALF);
    look.set(v.x, heightAt(v.x, v.z) * up, v.z); const flat = Math.cos(v.pitch) * v.far;
    camera.position.set(look.x + Math.sin(v.yaw) * flat, look.y + Math.sin(v.pitch) * v.far, look.z + Math.cos(v.yaw) * flat);
    const under = heightAt(camera.position.x, camera.position.z) * up + v.far * 0.05; if (camera.position.y < under) camera.position.y = under; // never inside a mountain
    camera.near = v.far * 0.03; camera.far = v.far * 3 + 300000; camera.aspect = w / h; camera.updateProjectionMatrix(); camera.lookAt(look); camera.updateMatrixWorld();
  };
  return {
    heightAt, cover(open) { (open_.image.data as Uint8Array).set(open); open_.needsUpdate = true; },
    async warm(v) { aim(v, null, 16, 9); detail.visible = core.visible = true; await renderer.compileAsync(town, camera); },
    render(v, picked, w, h) {
      aim(v, picked, w, h);
      const light = renderer.toneMappingExposure; renderer.toneMappingExposure = 1; try { renderer.render(town, camera); } finally { renderer.toneMappingExposure = light; }
    },
    spot(x, z, over = 0) { v3.set(x, (heightAt(x, z) + over) * up, z).project(camera); return v3.z > 1 || v3.z < -1 ? null : { x: v3.x / 2 + 0.5, y: 0.5 - v3.y / 2 }; },
  };
}
