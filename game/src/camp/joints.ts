/**
 * The pieces of meat and skin you take off an animal: how long each really is, and where its model is. The models are Chris's, made ready by `tools/assets/meat_parts.py`:
 * each lies the way it lies on a grate, the long way from left to right, and has its grip points in it, named as in docs/ASSET_ANCHORS.md. Pure facts; `jointsView.ts` lays and hangs them.
 */
export type JointId = 'leg' | 'ribs' | 'rabbit' | 'pelt';
/** `file`: under public/assets, without `.glb`. `long`: its longest side (m). */
export const JOINTS: Record<JointId, { file: string; long: number }> = { leg: { file: 'food/deer_leg', long: 0.75 }, ribs: { file: 'food/deer_ribs', long: 0.4 }, rabbit: { file: 'food/skinned_rabbit', long: 0.45 }, pelt: { file: 'food/rabbit_pelt', long: 0.4 } };
export const JOINT_IDS = Object.keys(JOINTS) as JointId[];
export const isJoint = (id: string): id is JointId => Object.hasOwn(JOINTS, id);
/** Where a hand holds it, where the other one does, the side it lies on, and where it hangs: its own up points up then. */
export const ANCHOR_NODES = { grip: 'anchor_grip_main', second: 'anchor_grip_offhand', place: 'anchor_place', hang: 'anchor_hang' } as const;
