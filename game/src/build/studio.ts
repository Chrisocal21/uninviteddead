/** The pictures in the build menu: each is taken the first time somebody looks at it, with the game's own renderer, and kept. */
import { Box3, DirectionalLight, Group, HemisphereLight, Mesh, OrthographicCamera, Scene, Vector3, type Object3D, type WebGPURenderer } from 'three/webgpu';
import { snap } from '../hud/snap';

/** Its name, and how to make it when it is wanted. `flat`: it fills its square to the edge. */
export type Shot = { key: string; make(): Object3D; flat?: boolean; /** How strong the light is on it, against the usual. */ lit?: number };
/** How big one is (pixels), and how many are taken together. */
const SMALL = 160, BIG = 384, TOGETHER = 12, WIDE = 4;

export function createStudio(renderer: WebGPURenderer) {
  const scene = new Scene(), shelf = new Group(), key = new DirectionalLight('#fff1dc', 6), rim = new DirectionalLight('#c4d6e6', 4), front = new DirectionalLight('#ffffff', 2); key.position.set(-3, 5, 4); rim.position.set(4, 2, -1); front.position.set(0, 0.5, 5);
  const sky = new HemisphereLight('#dfe6ea', '#6a6154', 2.2); scene.add(shelf, key, rim, front, sky);
  const kept = new Map<string, HTMLCanvasElement>(), asked = new Map<string, HTMLCanvasElement[]>(), box = new Box3(), size = new Vector3(), mid = new Vector3(), v = new Vector3(); let queue: { shot: Shot; big: boolean }[] = [], busy: Promise<void> | null = null;
  const lights: [{ intensity: number }, number][] = [[key, 6], [rim, 4], [front, 2], [sky, 2.2]];
  const nameOf = (shot: Shot, big: boolean) => `${big ? 'big ' : ''}${shot.key}`;
  const paint = (to: HTMLCanvasElement, from: HTMLCanvasElement) => { to.width = from.width; to.height = from.height; to.getContext('2d')!.drawImage(from, 0, 0); };
  const take = async (list: Shot[], big: boolean) => {
    const wide = big ? 1 : WIDE, rows = Math.ceil(list.length / wide), cell = big ? BIG : SMALL;
    for (const [l, much] of lights) l.intensity = much * (list[0].flat ? 0.36 : 0.62) * (list[0].lit ?? 1); // something flat has the light full on it
    list.forEach((shot, i) => { // each to fill its square
      const o = shot.make(), one = new Group(); one.add(o); one.updateMatrixWorld(true); box.makeEmpty();
      o.traverseVisible((m) => { const p = m instanceof Mesh && m.geometry.getAttribute('position'); if (p) for (let k = 0; k < p.count; k++) box.expandByPoint(v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld)); });
      box.getSize(size); box.getCenter(mid); const k = (shot.flat ? 1 : 0.93) / Math.max(size.x, size.y, 1e-6); one.scale.setScalar(k); one.position.set((i % wide) + 0.5 - mid.x * k, rows - 0.5 - Math.floor(i / wide) - mid.y * k, -mid.z * k); shelf.add(one);
    });
    const camera = new OrthographicCamera(0, wide, rows, 0, 0.1, 20); camera.position.z = 10; camera.updateMatrixWorld();
    try {
      const [shot] = await snap(renderer, scene, [camera], wide * cell, rows * cell);
      list.forEach((s, i) => { const c = document.createElement('canvas'), name = nameOf(s, big); c.width = c.height = cell; c.getContext('2d')!.putImageData(shot, -(i % wide) * cell, -Math.floor(i / wide) * cell); kept.set(name, c); for (const to of asked.get(name) ?? []) paint(to, c); asked.delete(name); });
    } finally { shelf.traverse((m) => { if (m instanceof Mesh) m.geometry.dispose(); }); shelf.clear(); }
  };
  const work = async () => { while (queue.length) { const { big, shot: { flat, lit } } = queue[0], now = queue.filter((q) => q.big === big && !q.shot.flat === !flat && q.shot.lit === lit).slice(0, big ? 1 : TOGETHER); queue = queue.filter((q) => !now.includes(q)); await take(now.map((q) => q.shot), big); } };
  const run = () => (busy ??= Promise.resolve().then(work).catch((e: unknown) => console.error(e)).finally(() => { busy = null; if (queue.length) void run(); }));
  return {
    /** Takes these ahead of time. */
    ready: (shots: Shot[]) => { for (const shot of shots) if (!kept.has(shot.key)) queue.push({ shot, big: false }); return run(); },
    /** Draws it on `to`, now or as soon as there is one. */
    show(to: HTMLCanvasElement, shot: Shot, big = false) {
      const name = nameOf(shot, big), have = kept.get(name); if (have) return paint(to, have); const small = big && kept.get(shot.key); if (small) paint(to, small);
      const list = asked.get(name); if (list) { list.push(to); return; } asked.set(name, [to]); if (!big || !queue.some((q) => q.big)) queue.push({ shot, big }); else queue = queue.map((q) => { if (!q.big) return q; asked.delete(nameOf(q.shot, true)); return { shot, big }; }); // only the last one you pointed at
      void run();
    },
  };
}
export type Studio = ReturnType<typeof createStudio>;
