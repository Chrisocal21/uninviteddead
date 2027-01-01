/**
 * Valley Landscape: a procedural northern valley for three.js and WebGPU.
 *
 * `createLandscape` builds everything (the land, water, forest, sky and light) and hands back an ordinary three.js scene and
 * camera to add your own things to. `valley` answers questions about the ground. Each frame, move the camera, then call
 * `update(dt)` and `render()`.
 */
import { BoxGeometry, Mesh, MeshStandardNodeMaterial, PerspectiveCamera, PointLight, Scene, SpotLight, type Light, type Object3D, type WebGPURenderer } from 'three/webgpu';
import { isLake, listenerPlace } from './audio/place';
import { createSoundscape, silentSoundscape, type Soundscape } from './audio/soundscape';
import { viewpointPose } from './camera/viewpoints';
import { GROUND_COVER_LAYER, createGroundCover, loadFlowerCards } from './plants/grass';
import { FADE, IMPOSTOR_LAYER, bakeImpostors, createImpostorLayer } from './plants/impostor';
import { createPlantMaterials, loadBarkSets, loadCards, setPlantLight, type PlantLight } from './plants/material';
import { solidTiles } from './plants/solid';
import { createWind, gustAt, setWind, updateWind, windUniforms, type WindState } from './plants/wind';
import { compileInTurn, compileTogether, type Compiler } from './render/compile';
import { BEAM } from '../player/torch';
import { setGrade } from './render/grade';
import { gpuDone } from './render/pacing';
import { createPost, type Post } from './render/post';
import type { Tier } from './render/quality';
import { createRenderer, type Backend } from './render/renderer';
import { loadValley } from './valley/cache';
import { placeShown } from './render/shown';
import type { GenStage } from './valley/generate';
import { VALLEY } from './valley/layout';
import { INSTANCE_STRIDE, TILE_SIZE, TRUNK_STRIDE, gridOf, tileStart, tilesOf, type Layout, type TileData, type ValleyData } from './valley/types';
import { createValley, type Valley } from './valley/valley';
import { createBackdrop } from './world/backdrop';
import { loadSkyline } from './world/skyline';
import { ValleyClock, elevationDeg, moonDirection, moonPhase, sunDirection } from './world/clock';
import { loadGroundSets } from './world/ground';
import { createLake } from './world/lake';
import { pooled, rained, skyHigh, skyLow } from './world/wet';
import { gloom, lightingAt, shaded, type LightState } from './world/lighting';
import { worldOf } from './world/quality';
import { createRiver } from './world/river';
import { createWaterSheet } from './world/water-sheet';
import { loadFar } from './valley/real';
import { sdPolygon } from './valley/geom';
import type { RiverSample } from './valley/generate/carve';
import { createIndoors, outdoors, type Indoors } from './world/indoors';
import { shadesOf } from './world/shade';
import { createSky } from './world/sky';
import { speakers } from './audio/device';
import { createTerrain } from './world/terrain';
import { paintWays, valleyTextures } from './world/textures';
import { MID_LAYER, NEAR_LAYER, VegetationTiles } from './world/tiles';

export { FreeFly, intentFrom, surfaceAt, toggleDown, type FlyIntent, type FlyWorld } from './camera/freefly';
export { Glide, viewpointPose } from './camera/viewpoints';
export { gpuDone, pacing, type Pacing } from './render/pacing';
export type { Tier } from './render/quality';
export type { Backend } from './render/renderer';
export { Input } from './shared/input';
export { remember, stored } from './shared/settings';
export { VALLEY } from './valley/layout';
export { generateValley, type GenStage } from './valley/generate';
export type { Biomes, Layout, Viewpoint, ValleyData } from './valley/types';
export type { Valley } from './valley/valley';
export { DEFAULT_SPEED, PRESETS, ValleyClock, elevationDeg, moonDirection, sunDirection } from './world/clock';
export { WORLD_QUALITY, worldOf } from './world/quality';
export type { Soundscape } from './audio/soundscape';

/** The camera's field of view (degrees). */
const CAMERA_FOV = 55;
/** Haze added deep in the woods, per metre: it hides about a quarter at 130 m. */
const WOODS_MIST = 0.0036;
/** Used while loading only: nothing in the game is on it. */
const SPECK_LAYER = 30;
/** The lake's mirror shows the forest only within this many metres of the shore (beyond, the lake is a sliver on screen). */
const MIRROR_PLANTS = 400;

/** The steps of loading, in order: making the land (skipped when it is in the browser's cache), then the rest. */
export type LoadStage = GenStage | 'textures' | 'trees' | 'shaders';

/** Ground somebody has built on. It is gravel, unless it says otherwise. */
export type Bare = {
  x0: number; z0: number; x1: number; z1: number; /** Which of it, if not the whole box. */ inside?(x: number, z: number): boolean;
  /** The outline of its gravel, if not the whole box. False: trodden dirt. */ gravel?: { x: number; z: number }[] | false;
  /** Where the bushes go too, if that is further out. */ bushes?(x: number, z: number): boolean;
  /** Only the trees and the brush are cleared: the grass stays. */ grass?: true;
};
export type LandscapeOptions = {
  canvas: HTMLCanvasElement;
  /** The quality tier (default High). */
  tier?: Tier;
  /** The woods everybody in a room has, whatever their tier (default no). */
  same?: boolean;
  /** Draw with WebGL 2 even if the browser has WebGPU (default no). */
  older?: boolean;
  /** The valley to make (default `VALLEY`). Its `size` must be an odd number of 64 m tiles. Copy `VALLEY` and change `seed` for different detail on the same shape. */
  layout?: Layout;
  /** Ground somebody has built on since the land was made: no grass or small plants there. The land itself stays as it was. */
  bare?: Bare[];
  /** Asphalt and slabs that came after the land was made: only painted on it, which moves nothing. */
  paint?: { tar: { x: number; z: number }[][]; slabs: { x: number; z: number }[][] };
  /** Height samples along each side (default: one every 0.78 m). */
  grid?: number;
  /** Called with 0 as each step of loading starts, and with 1 as a step of making the land ends. */
  onProgress?: (stage: LoadStage, frac: number) => void;
};

export type Landscape = {
  renderer: WebGPURenderer;
  backend: Backend;
  post: Post;
  /** Add your own objects here. Things on layer 0 are drawn, cast shadows and show in the lake. */
  scene: Scene;
  /** Move this each frame, before `update`. It starts at the layout's last viewpoint. */
  camera: PerspectiveCamera;
  /** Ask about the ground: height, normal, water, biomes, trunks. */
  valley: Valley;
  /** The raw generated maps. */
  data: ValleyData;
  /** The time of day. */
  clock: ValleyClock;
  layout: Layout;
  tier: Tier;
  /** Was the land read from the browser's cache rather than made fresh? */
  cached: boolean;
  wind: WindState; /** Rain: set from outside. */ weather: { falls: number; wet: number; pools: number };
  /** The light that shines through leaves. Plants of your own can glow with it too, and it follows the clock. */
  plantLight: PlantLight;
  /** Advance time, wind and water and fit the plants to the camera. Call once a frame, after moving the camera. */
  update(dt: number): void;
  /** Wear the grass off this ground now, or let it come back. Nothing is saved: say it again on each visit. */
  wear(place: Bare, on: boolean): void;
  /** Take away the tree that stands here, for good (Uninvited Dead): nothing left but its stump, `stub` high, or not even that. `keep`: hand it over, to be moved. */
  fell(x: number, z: number, stub: number, keep: boolean): { object: Object3D | null; height: number; r: number } | null;
  /** A tree that was felled grows there again, `k` of its full size: no more than its stump at 0. */
  grow(x: number, z: number, k: number, stub: number): void;
  /** Draw the frame. */
  render(): void;
  /** Match the canvas's size on the page. Call when it changes. */
  resize(): void;
  /** The fire's lamp. Move it and turn it up or down; never hide it or take it away. */
  lamp: PointLight;
  /** The beam you point: your flashlight. The same rule. */
  beam: SpotLight;
  /** Trees keep their full shape at least this far out (m, from their foot): from high up a crown can be near while its foot is far. 0 for play. */
  shapes(least: number): void;
  /** Start on the shaders of what you have just added, while you make the rest. `warm` waits for them; later on, wait for them yourself. */
  soon(...added: Object3D[]): Promise<void>;
  /** Get everything the camera sees now ready to draw, and draw it once, so the first real frame does not stall. Call after adding objects. */
  warm(/** How far it is. */ tell?: (part: 'light' | 'rest', frac: number) => void): Promise<void>;
  /** The light in rooms (Uninvited Dead). */
  indoors: Indoors;
  /** Every plant, by tile (Uninvited Dead). */
  tiles: readonly TileData[];
  /** Go straight to this hour of the day (0..24), with the light snapped to it. */
  setHour(hour: number): void;
  /**
   * Compile every shader the opening view did not need, in the background (about 4 s). Until it is done, plants in those
   * shaders appear a moment late, but no frame stalls.
   */
  compileRest(): Promise<void>;
};

/** The streams, one list each, without the stretch the lake's own sheet already covers. */
function splitCourses(river: RiverSample[], layout: Layout): RiverSample[][] {
  const out: RiverSample[][] = [];
  river.forEach((r, k) => {
    if (k === 0 || r.s < river[k - 1].s) out.push([]);
    out[out.length - 1].push(r);
  });
  return out.map((c, i) => (layout.streams?.[i].fromLake ? c.filter((r) => sdPolygon(r, layout.lake.outline) > 26) : c));
}

/** How far inside the gravel's edge the soil under it ends (m). */
const IN = 1.2;
/** The land with these places worn bare. The land that was made, which the browser keeps, is not touched. */
function trample(d: ValleyData, places: NonNullable<LandscapeOptions['bare']>): ValleyData {
  if (!places.length) return d;
  const m = d.water.mapGrid, cell = d.size / (m - 1), node = (v: number) => (v + d.size / 2) / cell, cover = d.cover.slice(), biomes = d.biomes.slice(), bare = places.filter((p) => !p.grass);
  const on = (x: number, z: number) => bare.some((p) => x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1 && (!p.inside || p.inside(x, z)));
  for (const p of places) for (let j = Math.round(node(p.z0)); j <= Math.round(node(p.z1)); j++) for (let i = Math.round(node(p.x0)); i <= Math.round(node(p.x1)); i++) {
    const x = i * cell - d.size / 2, z = j * cell - d.size / 2, at = j * m + i;
    if (p.grass) { // a wood that was cleared: grass comes up where the leaves lay, more and more in from its edge
      const s = at * 6, k = Math.min(1, Math.max(0, Math.min(x - p.x0, p.x1 - x, z - p.z0, p.z1 - z) / 6)), was = Math.round(biomes[s] * k);
      biomes[s] -= was; biomes[s + 1] = Math.min(255, biomes[s + 1] + was);
    } else if (!p.inside || p.inside(x, z)) if (p.gravel === false || [[IN, 0], [-IN, 0], [0, IN], [0, -IN]].every(([a, b]) => on(x + a, z + b))) cover[at] = 0; // the bare soil stops short of the gravel's edge, so no rim of it shows
  }
  const tiles = d.tiles.map((t) => {
    const x = tileStart(d.size, t.tx), z = tileStart(d.size, t.tz), here = places.filter((p) => p.x0 < x + TILE_SIZE && p.x1 > x && p.z0 < z + TILE_SIZE && p.z1 > z);
    if (!here.length) return t;
    const data = t.plants.data.slice(), built = (x: number, z: number) => here.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && (!p.inside || p.inside(x, z)));
    for (let i = 0; i < data.length; i += INSTANCE_STRIDE) if (built(data[i], data[i + 2])) data[i + 1] -= 100;
    // and nothing left to bump into where a rock or a trunk was
    const trunks = Float32Array.from(Array.from({ length: t.trunks.length / TRUNK_STRIDE }, (_, k) => t.trunks.subarray(k * TRUNK_STRIDE, (k + 1) * TRUNK_STRIDE)).filter((k) => !built(k[0], k[1])).flatMap((k) => [...k]));
    return { ...t, trunks, plants: { ...t.plants, data } };
  });
  return { ...d, cover, biomes, tiles };
}

/** Build the landscape. Needs the textures from `public/assets` served at the site's base URL. One per page. */
export async function createLandscape(o: LandscapeOptions): Promise<Landscape> {
  const { canvas, tier = 'high', layout = VALLEY, grid = gridOf(layout.size) } = o, quality = worldOf(tier, o.same);
  if (tilesOf(layout.size) * TILE_SIZE !== layout.size || tilesOf(layout.size) % 2 === 0) throw new Error(`createLandscape: layout.size must be an odd number of ${TILE_SIZE} m tiles (it is ${layout.size})`);
  const say = o.onProgress ?? (() => {});

  const stones = (o.bare ?? []).flatMap((p) => (p.grass || p.gravel === false ? [] : [p.gravel ?? [{ x: p.x0, z: p.z0 }, { x: p.x1, z: p.z0 }, { x: p.x1, z: p.z1 }, { x: p.x0, z: p.z1 }]]));
  const ways = paintWays({ ...layout, lots: [...(layout.lots ?? []), ...stones], tar: o.paint?.tar, walks: [...(layout.walks ?? []), ...(o.paint?.slabs ?? []).map((points) => ({ half: 0, points, solid: true as const }))] }); ways.ready.catch(() => {}); // `warm` waits for it
  const redRock = layout.real ? Promise.resolve(null) : loadSkyline(), hills = layout.real ? loadFar(layout.real.base) : Promise.resolve(null);
  const ground = loadGroundSets(tier); // photo textures download and decode while the land is made
  const plantTex = Promise.all([ground.then(() => loadBarkSets()), loadCards(tier === 'high' ? 512 : 256), loadFlowerCards(tier === 'high' ? 256 : 128)]); // bark after the ground: one decode at a time
  const [{ renderer, backend }, { data: made, cached }] = await Promise.all([createRenderer(canvas, tier, o.older), loadValley(layout, grid, say)]), data = trample({ ...made, tiles: solidTiles(made.tiles, made.plantModels, quality.treeDensity) }, o.bare ?? []);
  say('textures', 0);
  const sets = await ground;
  const [barks, cards, flowers] = await plantTex;
  const valley = createValley(data);

  const scene = new Scene();
  const camera = new PerspectiveCamera(CAMERA_FOV, 1, 0.1, 16000);
  const post = createPost(renderer, scene, camera, tier);

  const tex = valleyTextures(data, ways);
  const terrain = createTerrain(tex, tier, sets, layout);
  const skyline = await redRock;
  scene.add(terrain.object, createBackdrop(data, layout.seed, tier, skyline, await hills));
  if (skyline) scene.add(skyline.object);

  const clock = new ValleyClock();
  const indoors = createIndoors(renderer), sky = createSky(scene, renderer, tier, tex, indoors);
  // the water (after the sky: it mirrors the sky's environment map)
  const lake = layout.real ? null : createLake(data, tex, tier, scene, { level: layout.lake.level, outlines: [layout.lake.outline] });
  const rivers = layout.real ? [createWaterSheet(data, tex, scene)] : layout.streams ? splitCourses(data.river, layout).map((c) => createRiver(data, tex, tier, scene, c)) : [createRiver(data, tex, tier, scene)];
  const pools = layout.marsh && createLake(data, tex, 'low', scene, { level: layout.marsh.level, outlines: layout.marsh.pools.map((p) => p.outline), skirt: 3 });
  if (lake) scene.add(lake.object);
  scene.add(...rivers.map((r) => r.object));
  if (pools) scene.add(pools.object);
  // the mirror draws the mid plants and the far forest's impostors only when the lake is near enough to show them
  const lakeDistance = (x: number, z: number) => layout.lake.outline.reduce((m, p) => Math.min(m, Math.hypot(p.x - x, p.z - z)), Infinity);
  lake?.mirrorLayers((cam) => (lakeDistance(cam.position.x, cam.position.z) < MIRROR_PLANTS ? 1 | (1 << MID_LAYER) | (1 << IMPOSTOR_LAYER) : 1));

  // the vegetation, swaying in one shared wind
  const wind = createWind(), windU = windUniforms();
  const plants = createPlantMaterials(cards, barks, windU, tier, sets);
  const veg = new VegetationTiles(data, data.plantModels, plants, quality);
  scene.add(veg.object);
  say('trees', 0);
  // the far forest: every tree's impostor, baked from the mid trees now that their materials exist (`warm` waits for the pictures)
  const bake = bakeImpostors(renderer, data.plantModels, plants, quality.impostorSize);
  const far = createImpostorLayer(data, bake, quality, plants, tier === 'high'); scene.add(far.object);
  camera.layers.enable(NEAR_LAYER);
  camera.layers.enable(MID_LAYER);
  camera.layers.enable(IMPOSTOR_LAYER);
  // the ground cover: grass, wildflowers, reeds and lily pads, placed on the GPU around the camera (no shadows cast, no mirror)
  const cover = createGroundCover(tex, windU, quality, { ground: sets, light: plants.light, flowers, old: layout.overgrown?.age });
  scene.add(cover.object);
  camera.layers.enable(GROUND_COVER_LAYER);
  // Shadow casters by cascade (about 0–75, 75–154, 154–260 and 260–600 m on High): near plants (within ~60 m) in the first
  // two, mid plants (from ~60 m) in the middle two, the impostors (from ~210 m) in the last two. Layer 0 (the land, and
  // anything you add) in all of them. (The last had the mid plants as well: 5 million triangles for shadows that end before it begins.)
  const NEAR = 1 << NEAR_LAYER, MID = 1 << MID_LAYER, IMP = 1 << IMPOSTOR_LAYER;
  sky.cascadeLayers([1 | NEAR, 1 | NEAR | MID, 1 | MID | IMP, 1 | IMP].map((m, c) => m | shadesOf(c))); // and what only throws a shadow

  outdoors(scene); // whatever the land is made of never needs the light of a room

  const start = viewpointPose(layout.viewpoints[layout.viewpoints.length - 1], valley);
  camera.position.set(start.pos.x, start.pos.y, start.pos.z);
  camera.rotation.set(start.pitch, start.yaw, 0, 'YXZ');

  /** `falls`: how hard it rains, 0 to 1. `wet`: how wet everything is, and `pools`: how much of it stands in puddles. */
  const weather = { falls: 0, wet: 0, pools: 0 };
  let mist = 0; // how far into the woods the air is, eased
  let waterTime = 0; // seconds the water has run
  /** Light the world for the clock's current time; `dt = Infinity` snaps the exposure and environment (after a jump). */
  const light = (dt: number): LightState => {
    const hour = clock.hour, sun = sunDirection(hour), moon = moonDirection(clock.hours);
    const state = lightingAt(hour, sun, moon, moonPhase(clock.hours), Math.max(gloom(clock.hours), weather.falls * 1.05));
    if (weather.falls) { state.stars *= Math.max(0.12, 1 - weather.falls * 3); state.fogDensity *= 1 + 1.6 * weather.falls; }
    rained.value = weather.wet; pooled.value = weather.pools;
    if (weather.wet) { skyHigh.value.set(state.skyColor).multiplyScalar(state.hemiIntensity / Math.PI); skyLow.value.set(state.fogColor).lerp(skyHigh.value, 0.5); }
    if (layout.real) { // under the trees the damp air closes in
      const { x, y, z } = camera.position, over = y - valley.heightAt(x, z), deep = valley.biomeAt(x, z).forest * Math.min(1, Math.max(0, 1 - (over - 12) / 25));
      mist += (deep - mist) * (1 - Math.exp(-dt / 2.5));
      state.fogDensity += WOODS_MIST * mist; shaded(state, sun, mist);
    }
    sky.update(state, sun, moon, camera, clock.hours, dt);
    setGrade(post.grade, sky.grade); // the grade eases with the exposure (in the sky), into the post's uniforms
    if (Number.isFinite(dt)) waterTime += dt;
    lake?.update(waterTime, state, wind);
    setPlantLight(plants.light, state);
    for (const r of rivers) r.update(waterTime, state);
    pools?.update(waterTime, state, wind);
    return state;
  };

  const resize = () => {
    let w = canvas.clientWidth, h = canvas.clientHeight;
    if (w === 0 || h === 0) {
      if (canvas.width > 0) return; // hidden: keep the last size
      [w, h] = [1280, 720]; // loaded while hidden: draw at a sensible size anyway
    }
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();

  const update = (dt: number) => {
    clock.update(dt);
    camera.updateMatrixWorld();
    plants.fade.eye.value.copy(camera.position); // the trees' mid/far cross-fade follows the camera
    far.see(camera.position);
    terrain.update(camera);
    updateWind(wind, dt, layout.seed);
    setWind(windU, wind);
    veg.update(camera, dt);
    cover.update(camera);
    light(dt);
  };
  update(0);
  light(Infinity);

  // The only two lamps in the game (Uninvited Dead): out, until something burns or you turn on your flashlight. They are here before anything compiles, and never
  // hidden, added or taken away after: that would build every lit material again.
  const lamp = new PointLight('#ff8a3c', 0, 15, 1.8);
  scene.add(lamp);
  const beam = new SpotLight(BEAM.color, 0, BEAM.far, BEAM.wide, BEAM.soft, BEAM.thins);
  scene.add(beam, beam.target);

  // what the opening view shows starts compiling now, and goes on while the caller adds its own things: `warm` waits for it
  say('shaders', 0);
  const compiler: Compiler = { compileAsync: (o, c, s) => post.into(() => renderer.compileAsync(o, c, s as Scene)) }; // three takes the target before it first waits
  const land = compileTogether(compiler, scene, camera), early: Promise<void>[] = [];
  land.catch(() => {}); // reported by `warm`

  /**
   * Draw the shadow passes and nothing else, by showing the camera a single speck. Their shaders can only be made by drawing
   * them, one after another: asked for first, the chip works through them while the others are written (8 s less on the laptop).
   */
  const shadowsOnly = () => {
    const speck = new Mesh(new BoxGeometry(0.01, 0.01, 0.01), new MeshStandardNodeMaterial()), lights: Object3D[] = [], { mask } = camera.layers;
    scene.traverse((o) => { if ((o as Light).isLight) lights.push(o); });
    speck.receiveShadow = true; speck.frustumCulled = false;
    speck.position.copy(camera.position);
    speck.layers.set(SPECK_LAYER);
    for (const l of lights) l.layers.enable(SPECK_LAYER);
    camera.layers.set(SPECK_LAYER);
    scene.add(speck);
    try { post.render(); } finally {
      scene.remove(speck);
      camera.layers.mask = mask;
      for (const l of lights) l.layers.disable(SPECK_LAYER);
      speck.geometry.dispose();
      speck.material.dispose();
    }
  };

  const wear = (p: Bare, on: boolean) => {
    const { mapGrid: m } = tex, cell = data.size / (m - 1), node = (n: number) => (n + data.size / 2) / cell, px = tex.biomeB;
    for (let j = Math.round(node(p.z0)); j <= Math.round(node(p.z1)); j++) for (let i = Math.round(node(p.x0)); i <= Math.round(node(p.x1)); i++) {
      if (!p.inside || p.inside(i * cell - data.size / 2, j * cell - data.size / 2)) px[(j * m + i) * 4 + 3] = on ? 0 : data.cover[j * m + i];
    }
    tex.biomes.needsUpdate = true;
    for (const t of data.tiles) { // the bushes there go under, and come back up
      const x = tileStart(data.size, t.tx), z = tileStart(data.size, t.tz), { data: d } = t.plants; if (p.x1 < x || p.x0 > x + TILE_SIZE || p.z1 < z || p.z0 > z + TILE_SIZE) continue;
      for (let i = 0; i < d.length; i += INSTANCE_STRIDE) if (d[i] > p.x0 && d[i] < p.x1 && d[i + 2] > p.z0 && d[i + 2] < p.z1 && d[i + 1] < -90 !== on && (!(p.bushes ?? p.inside) || (p.bushes ?? p.inside)!(d[i], d[i + 2]))) d[i + 1] += on ? -100 : 100;
    }
  };

  const stood: { k: Float32Array; i: number; x: number; z: number; r: number; top: number }[] = [];
  const fell = (x: number, z: number, stub: number, keep: boolean) => {
    const got = veg.fell(x, z, keep); let r = 0; if (got) far.hide(x, z);
    for (const { trunks: k } of data.tiles) for (let i = 0; i < k.length; i += TRUNK_STRIDE) if (Math.abs(k[i] - x) < 0.06 && Math.abs(k[i + 1] - z) < 0.06) {
      r = k[i + 2]; if (!stood.some((t) => t.k === k && t.i === i)) stood.push({ k, i, x: k[i], z: k[i + 1], r, top: k[i + 3] }); if (stub > 0) k[i + 3] = valley.heightAt(x, z) + stub; else k[i] = k[i + 1] = 1e6;
    }
    return got && { ...got, r };
  };
  const grow = (x: number, z: number, size: number, stub: number) => {
    if (!veg.grow(x, z, size)) return; far.grow(x, z, size);
    for (const t of stood) if (Math.abs(t.x - x) < 0.06 && Math.abs(t.z - z) < 0.06) { t.k[t.i] = t.x; t.k[t.i + 1] = t.z; t.k[t.i + 2] = size > 0 ? t.r * size : t.r; t.k[t.i + 3] = size > 0 ? t.top : valley.heightAt(x, z) + stub; }
  };

  return {
    fell, grow, wear, lamp, beam, indoors, renderer, backend, post, scene, camera, valley, data, clock, layout, tier, cached, wind, weather, plantLight: plants.light, update, resize,
    render() {
      placeShown(scene);
      scene.matrixWorldAutoUpdate = false; // done: three need not do it again for every pass
      try { post.render(); } finally { scene.matrixWorldAutoUpdate = true; }
    },
    shapes(least) { const to = veg.shapes(least); if (to !== null) plants.fade.start.value = to - FADE; },
    async soon(...added) {
      const all = added.map((o) => { const p = compileTogether(compiler, o, camera, scene); p.catch(() => {}); early.push(p); return p; }); await Promise.allSettled(all); // `warm` reports what went wrong
    },
    async warm(tell = () => {}) {
      tell('light', 0);
      update(0);
      light(Infinity);
      await Promise.all([land, bake.done, ways.ready, ...early]);
      tell('rest', 0);
      shadowsOnly();
      await compileInTurn(compiler, scene, camera, (frac) => tell('rest', frac * 0.9));
      post.render(); // what is left: the pipeline's own quads
      await gpuDone(renderer)?.();
    },
    tiles: data.tiles,
    setHour(hour) {
      clock.jumpTo(hour);
      light(Infinity);
    },
    compileRest: () => veg.compile(() => cover.compile(() => sky.withNight(() => compileTogether(compiler, scene, camera)))).then(() => {}),
  };
}

export type Ambience = {
  sound: Soundscape;
  /** Mix the sound for the camera; a failure is reported once and never stops the frame. */
  update(dt: number): void;
  /** Browsers only let sound play after a press: call this from a click or key handler. */
  resume(): Promise<void>;
};

/** The valley's ambient sound (wind, birds, crickets, the lake and the river), following the camera and the hour. */
export function createAmbience(land: Landscape): Ambience {
  // sound is a nicety: if the browser cannot make any, the valley goes on in silence
  const audio = speakers(); let sound: Soundscape;
  try {
    sound = audio ? createSoundscape(audio) : silentSoundscape();
  } catch (e) {
    console.warn('sound: the valley will be silent', e);
    sound = silentSoundscape();
  }
  const { camera, clock, valley, wind } = land;
  const place = listenerPlace(valley, land.layout.real ? () => false : isLake(valley, land.layout.lake.level));
  let failed = false;
  return {
    sound,
    update(dt) {
      try {
        const { x, y, z } = camera.position, hour = clock.hour;
        sound.update({ pos: { x, y, z }, hour, sunElevation: elevationDeg(sunDirection(hour)), gust: gustAt(wind, x, z), strength: wind.strength, ...place(x, y, z) }, dt);
      } catch (e) {
        if (!failed) console.warn('sound: the mix failed this frame', e);
        failed = true;
      }
    },
    resume: async () => {
      await audio?.resume();
    },
  };
}
