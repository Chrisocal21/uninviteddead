/**
 * The pieces of meat and skin you take off an animal: how long each really is, where its model goes once there is one, and its grip points.
 * They are named as in docs/ASSET_ANCHORS.md: where a hand holds it, where the second one does, which side lies on the grate, and where it hangs on the rack.
 * A model that has empty nodes with these names brings its own, and they count instead. Pure facts, no drawing (`jointsView.ts` makes the plain shapes).
 */
export type JointId = 'leg' | 'ribs' | 'rabbit' | 'pelt';
/** From its middle, in metres, as it lies there: along it, up, and across. */
type Pt3 = readonly [number, number, number];
export type Joint = { /** Under public/assets, without `.glb`. Put the model there and the game takes it at the next build: nothing else has to be changed. */ file: string; /** Its longest side (m). */ long: number; grip: Pt3; /** For the other hand. */ second: Pt3 | null; /** The middle of the side it lies on. */ place: Pt3; hang: Pt3 };
export const JOINTS: Record<JointId, Joint> = {
  // the shin, under the thigh, the flat side of the thigh, and the tendon at the shin
  leg: { file: 'food/deer_leg', long: 0.5, grip: [0.19, 0, 0], second: [-0.12, -0.05, 0], place: [-0.11, -0.055, 0], hang: [0.24, 0, 0] },
  // the middle of the thick upper edge, the other end of it, the bones, and between two of them at that edge
  ribs: { file: 'food/deer_ribs', long: 0.27, grip: [0, 0, -0.085], second: [0.11, 0, -0.085], place: [0, -0.022, 0], hang: [0.018, 0, -0.09] },
  // both hind legs, its back, and the hind legs again
  rabbit: { file: 'food/skinned_rabbit', long: 0.27, grip: [0.1, 0, 0], second: null, place: [-0.02, -0.035, 0], hang: [0.13, 0, 0] },
  // the neck, the tail, the skin side, and the neck again
  pelt: { file: 'food/rabbit_pelt', long: 0.3, grip: [0.13, 0, 0], second: [-0.13, 0, 0], place: [0, -0.006, 0], hang: [0.145, 0, 0] },
};
export const JOINT_IDS = Object.keys(JOINTS) as JointId[];
export const isJoint = (id: string): id is JointId => Object.hasOwn(JOINTS, id);
/** The names a model gives them. */
export const ANCHOR_NODES = { grip: 'anchor_grip_main', second: 'anchor_grip_offhand', place: 'anchor_place', hang: 'anchor_hang' } as const;
