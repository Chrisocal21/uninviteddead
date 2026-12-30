/** Every recorded move that all people share. `tools/assets/moves.py` bakes them into one file, `animations/humanoid.glb`; where each came from is in `animations/registry.json`. Any body can wear any of them: see `mover.ts`. */
export const CLIPS = [
  'idle', 'listen', 'talk', 'look', 'breath', // standing and talking
  'walk', 'run', 'crouch', 'crouch_left', 'crouch_right', 'climb_left', 'climb_right', 'vault', 'carry', 'step_down', // getting about
  'arms_folded', 'lean', 'beckon', 'point', // standing about, and telling somebody without a word
  'lie', 'get_up', 'warm', 'sit', 'rise', // resting; `rise` backwards is sitting down on the ground
  'pick', 'plant', 'hoe', 'water', 'brow', 'bench', // work
  'feed', 'crawl', // the dead
  'stance', 'hit', 'kick', 'shove', 'die', 'die_back', 'die_front', // fighting and falling
  'jab', 'cross', 'chop', 'hack', 'cut', 'cut_back', 'block', // blows: `player/moves.ts` says when each lands
] as const;
export type Clip = (typeof CLIPS)[number];

const SIDES = ['Left', 'Right'] as const;
/** The bones a move turns, parents first. */
export const BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...SIDES.flatMap((s) => [`${s}Shoulder`, `${s}Arm`, `${s}ForeArm`, `${s}Hand`, `${s}UpLeg`, `${s}Leg`, `${s}Foot`, `${s}ToeBase`] as const)] as const;
export type Bone = (typeof BONES)[number];
const PARENT = Object.fromEntries([['Spine', 'Hips'], ['Spine1', 'Spine'], ['Spine2', 'Spine1'], ['Neck', 'Spine2'], ['Head', 'Neck'], ...SIDES.flatMap((s) => [[`${s}Shoulder`, 'Spine2'], [`${s}Arm`, `${s}Shoulder`], [`${s}ForeArm`, `${s}Arm`], [`${s}Hand`, `${s}ForeArm`], [`${s}UpLeg`, 'Hips'], [`${s}Leg`, `${s}UpLeg`], [`${s}Foot`, `${s}Leg`], [`${s}ToeBase`, `${s}Foot`]])]) as Partial<Record<Bone, Bone>>;

/** What other makers call these bones: the raider's 22, and the 13 of the townsfolk. A body with one bone for its whole back wears the top of ours on it, so its arms go along. */
const L = (s: string) => s[0];
const NAMES: ((b: Bone) => string | null)[] = [
  (b) => `mixamorig${b}`, (b) => `mixamorig:${b}`,
  (b) => { const m = /^(Left|Right)(.+)$/.exec(b); if (!m) return { Hips: 'Hips', Spine: 'Spine', Spine2: 'Chest', Neck: 'Neck', Head: 'Head' }[b as string] ?? null; const k = { Shoulder: 'Clavicle', Arm: 'UpperArm', ForeArm: 'Forearm', Hand: 'Hand', UpLeg: 'Thigh', Leg: 'Shin', Foot: 'Foot', ToeBase: 'Toe' }[m[2]]; return k ? `${k}_${L(m[1])}` : null; },
  (b) => { const m = /^(Left|Right)(.+)$/.exec(b); if (!m) return { Hips: 'Hips', Spine2: 'Spine', Head: 'Head' }[b as string] ?? null; const k = { Arm: 'UpperArm', ForeArm: 'Forearm', UpLeg: 'Thigh', Leg: 'Shin', Foot: 'Foot' }[m[2]]; return k ? `${k}${L(m[1])}` : null; },
];
/** Must be there for a body to move like a person. */
const NEEDS: Bone[] = ['Hips', 'Head', ...SIDES.flatMap((s) => [`${s}Arm`, `${s}ForeArm`, `${s}UpLeg`, `${s}Leg`, `${s}Foot`] as Bone[])];

/** Which of ours each bone of this body is, going by all its names. Bones it does not have are null. */
export function namesIn(has: (name: string) => boolean): (string | null)[] {
  for (const say of NAMES) { const got = BONES.map((b) => { const n = say(b); return n && has(n) ? n : null; }); if (NEEDS.every((b) => got[BONES.indexOf(b)])) return got; }
  throw new Error('these are not the bones of a person we know');
}
/** For each bone a body has: the nearest one above it that it has too (-1: none), and which of our turns it has to make by itself, its missing parents' first. */
export function chains(have: boolean[]): ({ up: number; turns: number[] } | null)[] {
  return BONES.map((b, i) => { if (!have[i]) return null; const turns = [i]; let up = PARENT[b]; while (up && !have[BONES.indexOf(up)]) { turns.unshift(BONES.indexOf(up)); up = PARENT[up]; } return { up: up ? BONES.indexOf(up) : -1, turns }; });
}
