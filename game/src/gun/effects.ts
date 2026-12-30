/** What a shot leaves behind: a streak, smoke, an empty case, dust or splinters, and a mark. From Zombie Siege (`src/render/effects.ts`), with every piece made while loading and used again. */
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Hit } from './cast';
import { glowTexture, paintTexture } from './paint';

type Bit = { object: THREE.Mesh | THREE.Sprite; v: THREE.Vector3; spin: number; life: number; total: number; pull: number; floor: number; size: number; opacity: number };
const SPEED = 140, UP = new THREE.Vector3(0, 1, 0), OUT = new THREE.Vector3(0, 0, 1);

export function createEffects(groundAt: (x: number, z: number, feet: number) => number) {
  const object = new THREE.Group(), bits: Bit[] = [];
  object.name = 'shots';
  /** A set of things used in turn, oldest first. */
  const pool = <T extends THREE.Object3D>(n: number, make: () => T) => {
    const all = Array.from({ length: n }, () => { const m = make(); m.visible = false; m.frustumCulled = false; object.add(m); return m; });
    let next = 0;
    return { all, take: () => { const m = all[next++ % n]; m.visible = true; return m; } };
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => () => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o; };
  const chip = new THREE.IcosahedronGeometry(0.02, 0), map = glowTexture();
  // a bullet mark, 9 cm across: the hole itself is a finger wide, round it the paint has chipped off and cracked
  const scar = paintTexture(128, 711, (g, size, random) => {
    g.clearRect(0, 0, size, size); g.translate(size / 2, size / 2);
    const ragged = (r: number, rough: number, color: string) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI * 2, q = r * (1 - rough + random() * rough * 2); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); };
    g.strokeStyle = 'rgba(20,18,15,0.5)'; g.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) { let a = random() * Math.PI * 2, r = 14; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); for (let k = 0; k < 3; k++) { r += 4 + random() * 7; a += (random() - 0.5) * 0.35; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
    ragged(27, 0.25, 'rgba(24,21,17,0.22)'); ragged(19, 0.24, 'rgba(158,149,133,0.75)'); ragged(13.5, 0.2, 'rgba(74,66,55,0.9)'); ragged(9.5, 0.14, 'rgba(9,8,7,1)');
  });
  const dust = pool(60, mesh(chip, new THREE.MeshStandardMaterial({ color: '#8d8881', roughness: 1 }))), splinters = pool(60, mesh(chip, new THREE.MeshStandardMaterial({ color: '#a48255', roughness: 1 }))), dirt = pool(60, mesh(chip, new THREE.MeshStandardMaterial({ color: '#3d3223', roughness: 1 })));
  const shards = pool(36, mesh(new THREE.TetrahedronGeometry(0.03, 0), new THREE.MeshStandardMaterial({ color: '#b9cbc9', roughness: 0.15, metalness: 0.1 })));
  const cases = pool(14, mesh(new THREE.CylinderGeometry(0.005, 0.0055, 0.022, 10), new THREE.MeshStandardMaterial({ color: '#c19a4e', metalness: 0.85, roughness: 0.29 })));
  // a shotgun shell shot empty: a red tube open at the end, and its brass head
  const empties = pool(6, mesh((() => {
    const tint = (g: THREE.BufferGeometry, color: string) => { const c = new THREE.Color(color), n = g.getAttribute('position').count; g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); return g; };
    return mergeGeometries([tint(new THREE.CylinderGeometry(0.0102, 0.0102, 0.052, 14, 1, true).translate(0, 0.009, 0), '#8f2a20'), tint(new THREE.CylinderGeometry(0.0094, 0.0094, 0.05, 14, 1, true).scale(-1, 1, 1).translate(0, 0.009, 0), '#3a1712'), tint(new THREE.CylinderGeometry(0.0105, 0.0114, 0.016, 14).translate(0, -0.025, 0), '#b8934c')])!;
  })(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 })));
  // a long brass case from the rifle
  const longs = pool(5, mesh(mergeGeometries([new THREE.CylinderGeometry(0.0055, 0.006, 0.04, 14).translate(0, -0.004, 0), new THREE.CylinderGeometry(0.004, 0.0055, 0.005, 14).translate(0, 0.0185, 0), new THREE.CylinderGeometry(0.004, 0.004, 0.009, 14, 1, true).translate(0, 0.0255, 0)])!, new THREE.MeshStandardMaterial({ color: '#c19a4e', metalness: 0.85, roughness: 0.29, side: THREE.DoubleSide })));
  const streaks = pool(16, mesh(new THREE.CylinderGeometry(0.004, 0.001, 0.5, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ebca8b').multiplyScalar(3), transparent: true, opacity: 0.6, depthWrite: false })));
  const marks = pool(80, mesh(new THREE.PlaneGeometry(0.09, 0.09), new THREE.MeshStandardMaterial({ map: scar, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })));
  const smokes = pool(28, () => new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })));
  const flights: { object: THREE.Mesh; v: THREE.Vector3; left: number; hit: Hit | null; /** One of many pellets. */ few: boolean }[] = [];

  const add = (o: Bit['object'], at: THREE.Vector3Like, v: THREE.Vector3, life: number, pull: number, size: number, floor = -Infinity, opacity = 1) => {
    const old = bits.findIndex((b) => b.object === o);
    if (old >= 0) bits.splice(old, 1);
    o.position.set(at.x, at.y, at.z); o.scale.setScalar(size);
    bits.push({ object: o, v, spin: 5 + Math.random() * 12, life, total: life, pull, floor, size, opacity });
  };
  const smoke = (at: THREE.Vector3Like, size: number, color: string, opacity: number) => {
    const s = smokes.take(), m = s.material;
    m.color.set(color); m.opacity = opacity; m.rotation = Math.random() * 6;
    add(s, at, new THREE.Vector3((Math.random() - 0.5) * 0.13, 0.16, 0), 0.65, -0.06, size, -Infinity, opacity);
  };
  const land = ({ at, normal: n, what, clean }: Hit, few: boolean) => {
    const from = what === 'wood' ? splinters : what === 'ground' ? dirt : dust, tint = what === 'wood' ? '#a48b67' : what === 'ground' ? '#6d5f4a' : '#b0aaa0', out = new THREE.Vector3(n.x, n.y, n.z);
    for (let i = 0; i < (few ? 4 : 10); i++) add(from.take(), at, out.clone().multiplyScalar(0.8 + Math.random() * 1.2).add(new THREE.Vector3((Math.random() - 0.5) * 2.5, Math.random() * 2, (Math.random() - 0.5) * 2.5)), 0.45, 9, 0.3 + Math.random());
    smoke(at, few ? 0.2 : 0.3, tint, 0.24);
    if (what === 'ground' || clean) return; // the grass hides it
    const m = marks.take(); m.scale.setScalar(few ? 0.7 : 1);
    m.position.set(at.x, at.y, at.z).addScaledVector(out, 0.012);
    m.quaternion.setFromUnitVectors(OUT, out); m.rotateZ(Math.random() * Math.PI * 2);
  };

  return {
    object,
    /** Show one of each, in front of the camera, so their shaders are ready before the first shot. */
    show(on: boolean, at: THREE.Vector3Like) { for (const p of [dust, splinters, dirt, shards, cases, empties, longs, streaks, marks, smokes]) { p.all[0].visible = on; p.all[0].position.set(at.x, at.y, at.z); } },
    shot(muzzle: THREE.Vector3, hits: { hit: Hit | null; end: THREE.Vector3Like }[], ejection: THREE.Vector3 | null, right: THREE.Vector3) {
      for (const { hit, end } of hits) {
        const s = streaks.take(), v = new THREE.Vector3(end.x, end.y, end.z).sub(muzzle), L = v.length();
        v.divideScalar(L || 1); s.position.copy(muzzle); s.quaternion.setFromUnitVectors(UP, v);
        const old = flights.findIndex((f) => f.object === s);
        if (old >= 0) flights.splice(old, 1);
        flights.push({ object: s, v: v.multiplyScalar(SPEED), left: L / SPEED, hit, few: hits.length > 1 });
      }
      if (ejection) add(cases.take(), ejection, right.clone().multiplyScalar(1.4 + Math.random()).add(new THREE.Vector3(0, 1.5 + Math.random(), 0)), 2.8, 9.8, 1, groundAt(ejection.x, ejection.z, ejection.y) + 0.008);
      smoke(muzzle, 0.13, '#a8b3b8', 0.16);
    },
    /** The empty shell a pump throws out to the side, or the long case out of a rifle. */
    empty(at: THREE.Vector3, right: THREE.Vector3, long = false) { const o = (long ? longs : empties).take(); o.quaternion.setFromUnitVectors(UP, new THREE.Vector3(-right.z, 0, right.x)); add(o, at, right.clone().multiplyScalar(1.7 + Math.random() * 0.6).add(new THREE.Vector3(0, 1.3 + Math.random() * 0.5, 0)), 3.2, 9.8, 1, groundAt(at.x, at.z, at.y) + 0.012); },
    /** A blow on a door or boards, or a window going: which way it flies, what off it, and how much of it. */
    knock(at: THREE.Vector3Like, way: THREE.Vector3Like, what: 'wood' | 'glass' | 'metal' | 'soft', much: number) {
      const glass = what === 'glass', floor = groundAt(at.x + way.x * 0.6, at.z + way.z * 0.6, at.y) + 0.01, n = Math.round((glass ? 30 : 12) * much), wide = glass ? 0.9 : 0.25;
      for (let i = 0; i < n; i++) { const o = { x: at.x - way.z * (Math.random() - 0.5) * wide, y: at.y + (Math.random() - 0.5) * wide, z: at.z + way.x * (Math.random() - 0.5) * wide }, v = 0.5 + Math.random() * 1.6; add((glass ? shards : what === 'wood' ? splinters : dust).take(), o, new THREE.Vector3(way.x * v + (Math.random() - 0.5), Math.random() * 1.2, way.z * v + (Math.random() - 0.5)), glass ? 1.6 : 0.9, 9.8, 0.4 + Math.random() * (glass ? 1.4 : 0.9), floor); }
      if (!glass) smoke(at, 0.2 + 0.2 * much, '#8f8069', 0.2 + 0.15 * much);
    },
    /** A bullet in a body: dark dust off the clothes, no blood until Chris decides how much. */
    body(at: THREE.Vector3Like) { smoke(at, 0.22, '#4a3f36', 0.4); smoke(at, 0.12, '#2a1d18', 0.45); },
    update(dt: number) {
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i];
        f.left -= dt;
        if (f.left > 0) { f.object.position.addScaledVector(f.v, dt); continue; }
        f.object.visible = false; flights.splice(i, 1);
        if (f.hit) land(f.hit, f.few);
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i], o = b.object;
        b.life -= dt;
        if (b.life <= 0) { o.visible = false; bits.splice(i, 1); continue; }
        b.v.y -= b.pull * dt; o.position.addScaledVector(b.v, dt);
        if (o.position.y < b.floor) { o.position.y = b.floor; b.v.y = Math.abs(b.v.y) * 0.27; b.v.x *= 0.62; b.v.z *= 0.62; b.spin *= 0.6; }
        if (o instanceof THREE.Sprite) { o.material.opacity = (b.opacity * b.life) / b.total; o.scale.setScalar(b.size * (1 + (1 - b.life / b.total) * 2)); }
        else { o.rotation.x += b.spin * dt; o.rotation.z += b.spin * 0.8 * dt; if (b.life < 0.3) o.scale.multiplyScalar(Math.exp(-dt * 8)); }
      }
    },
  };
}
