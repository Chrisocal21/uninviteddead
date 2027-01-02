/** Draws your storage boxes: the chest the camps have, with a paper label on the front. Every label is a strip of one picture, so any number of them cost one material. */
import { CanvasTexture, Group, Mesh, MeshStandardNodeMaterial, PlaneGeometry, SRGBColorSpace, type Object3D } from 'three/webgpu';
import { lidAt, LID } from '../world/chest';
import type { Stack } from '../loot/loot';
import { SIZE } from './boxes';

/** What can be written on: a storage box, or a piece of furniture that has a label. */
export type Tagged = { x: number; y: number; z: number; yaw: number; label?: string; pack?: { stacks: readonly Stack[] } };
/** How many labels there is room for. The ones after that stay blank. */
const SLOTS = 96;

const W = 384, H = 72, ACROSS = 3, DOWN = SLOTS / ACROSS, PAPER = { wide: 0.44, high: 0.0825 };
type Drawn = { g: Object3D; lid: Object3D | null; inside: Group; tag: Mesh; slot: number; label: string; held: string; t: number };
/** `fill`: lays these things in there. */
export function createBoxes(copy: (b: Tagged | null) => Object3D, fill: (into: Group, stacks: readonly Stack[]) => void, /** How high the paper is on its front, and how far out that front is (m). Null for a storage box. */ front: (b: Tagged | null) => { y: number; z: number } | null) {
  const object = new Group(), drawn = new Map<Tagged, Drawn>(), paper = document.createElement('canvas'), pen = paper.getContext('2d')!; object.name = 'boxes';
  paper.width = W * ACROSS; paper.height = H * DOWN; pen.fillStyle = '#d9cfb4'; pen.fillRect(0, 0, paper.width, paper.height);
  const picture = new CanvasTexture(paper); picture.colorSpace = SRGBColorSpace; picture.anisotropy = 4;
  const card = new MeshStandardNodeMaterial({ map: picture, roughness: 0.95 });
  const strip = (slot: number) => { const g = new PlaneGeometry(PAPER.wide, PAPER.high), uv = g.attributes.uv, c = slot % ACROSS, r = Math.floor(slot / ACROSS); for (let i = 0; i < uv.count; i++) uv.setXY(i, (c + uv.getX(i)) / ACROSS, 1 - (r + 1 - uv.getY(i)) / DOWN); return g; };
  const write = (slot: number, text: string) => {
    const x = (slot % ACROSS) * W, y = Math.floor(slot / ACROSS) * H; pen.save(); pen.beginPath(); pen.rect(x, y, W, H); pen.clip();
    pen.fillStyle = '#d9cfb4'; pen.fillRect(x, y, W, H); pen.strokeStyle = '#8d8060'; pen.lineWidth = 4; pen.strokeRect(x + 6, y + 6, W - 12, H - 12);
    pen.fillStyle = '#27221a'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; let size = 44; do pen.font = `600 ${size}px Georgia, serif`; while (pen.measureText(text).width > W - 36 && (size -= 2) > 15);
    pen.fillText(text, x + W / 2, y + H / 2 + 2); pen.restore(); picture.needsUpdate = true;
  };
  const make = (b: Tagged, slot: number, warm = false): Drawn => {
    const g = copy(warm ? null : b), inside = new Group(), tag = new Mesh(strip(slot), card); inside.visible = false; tag.receiveShadow = true; const at = front(warm ? null : b); tag.position.set(0, at?.y ?? 0.17, (at?.z ?? SIZE.deep / 2) + 0.002);
    g.add(inside, tag); g.position.set(b.x, b.y, b.z); g.rotation.y = b.yaw; object.add(g);
    return { g, lid: g.getObjectByName('lid') ?? null, inside, tag, slot, label: '', held: '', t: 0 };
  };
  const drop = (d: Drawn) => { object.remove(d.g); d.tag.geometry.dispose(); };
  let open: Tagged | null = null, warmed: Drawn | null = null;
  return {
    object,
    /** Draws these as they are now, and takes away the rest. */
    show(boxes: readonly Tagged[]) {
      for (const [b, d] of drawn) if (!boxes.includes(b)) { drop(d); drawn.delete(b); }
      for (const b of boxes) {
        let d = drawn.get(b); if (!d) { const used = new Set([...drawn.values()].map((k) => k.slot)); let slot = 0; while (used.has(slot)) slot++; d = make(b, slot); drawn.set(b, d); }
        d.g.position.y = b.y; d.g.position.x = b.x; d.g.position.z = b.z; d.g.rotation.y = b.yaw; const label = b.label ?? ''; d.tag.visible = label !== '' && d.slot < SLOTS; if (d.label !== label) { d.label = label; if (d.tag.visible) write(d.slot, label); }
      }
    },
    /** This one stands open, or none. */
    open(b: Tagged | null) { open = b; },
    /** Lids move behind the menu too. */
    update(dt: number) {
      for (const [b, d] of drawn) {
        if (b === open && b.pack) { const held = JSON.stringify(b.pack.stacks); if (held !== d.held) { d.held = held; fill(d.inside, b.pack.stacks); } }
        const was = d.t; d.t = b === open ? Math.min(3, d.t + dt) : Math.max(0, Math.min(d.t, LID.takes) - dt); if (was === d.t) continue;
        if (d.lid) d.lid.rotation.x = -lidAt(d.t); d.inside.visible = d.t > 0;
      }
    },
    /** One in view while the shaders are made. */
    warm(at: { x: number; y: number; z: number } | null) { if (warmed) drop(warmed); warmed = at && make({ ...at, yaw: 0 }, 0, true); },
  };
}
