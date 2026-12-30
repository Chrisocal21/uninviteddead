/** Which of the forms each model of a tree or a bush takes, and what is its own: no two that stand side by side should be the same tree. */
import type { PlantKind } from '../species';
import { ALDER, BIRCH, MAPLE, WILLOW, type Habit as Broadleaf } from './broadleaf';
import { CEDAR, FIR, HEMLOCK, OLD, YOUNG, type Habit as Conifer } from './conifer';
import { HUCKLEBERRY, SALAL, SALMONBERRY, VINE_MAPLE, type Habit as Shrub } from './shrub';

const SAPLING = { crown: 0.05, reach: 0.34, shape: YOUNG, boughs: 22, snags: 0, gaps: 0, roots: 3, flare: 0.1, flutes: 0, wander: 0.05, moss: 0.2 } as const;
/** By variant: 0 and 1 are young, 2 to 5 grown, each taller than the one before. */
const HABITS: Partial<Record<PlantKind, readonly (Conifer | Broadleaf | Shrub)[]>> = {
  // Douglas fir: a pole in the shade of others, one that had room, two of the forest, an old one with a dead top, a ragged giant
  pine: [
    { ...FIR, crown: 0.36, reach: 0.13, shape: YOUNG, boughs: 60, snags: 16, gaps: 1, flare: 0.3 },
    { ...FIR, crown: 0.13, reach: 0.18, shape: YOUNG, boughs: 72, snags: 5, gaps: 0, low: [6, -6, 10], flare: 0.3 },
    FIR,
    { ...FIR, crown: 0.4, reach: 0.135, gaps: 3, lop: 0.3, boughs: 78 },
    { ...FIR, crown: 0.52, reach: 0.12, shape: OLD, boughs: 62, top: 'dead', snags: 18, gaps: 3, dead: 0.12, lop: 0.3 },
    { ...FIR, crown: 0.42, reach: 0.13, shape: OLD, boughs: 80, snags: 16, gaps: 3, dead: 0.08, lop: 0.2, wander: 0.35 },
  ],
  // western hemlock, and western redcedar
  spruce: [
    { ...HEMLOCK, crown: 0.09, reach: 0.21, boughs: 62, snags: 3, gaps: 0, flare: 0.25 },
    { ...CEDAR, crown: 0.06, reach: 0.19, boughs: 64, snags: 2, gaps: 0, flare: 0.6 },
    HEMLOCK,
    { ...HEMLOCK, crown: 0.36, reach: 0.16, gaps: 3, lop: 0.28, snags: 15, boughs: 74 },
    CEDAR,
    { ...CEDAR, crown: 0.24, reach: 0.145, shape: OLD, top: 'dead', gaps: 2, dead: 0.08, snags: 12, flare: 1.15, flutes: 0.12 },
  ],
  birch: [{ ...BIRCH, limbs: 18, crown: 0.24 }, { ...BIRCH, limbs: 16, crown: 0.2, scale: 1.4 }, BIRCH, { ...BIRCH, stems: 2, lean: 8 }, { ...BIRCH, crown: 0.42 }, { ...BIRCH, stems: 3, lean: 9, limbs: 32 }],
  // red alder, and bigleaf maple
  alder: [
    { ...ALDER, crown: 0.36, limbs: 20 },
    { ...MAPLE, stems: 3, crown: 0.24, limbs: 20, scale: 1.2, ferns: 0, moss: 0.8, mossy: 0.6 },
    ALDER,
    { ...ALDER, crown: 0.5, wide: 0.22, wander: 1.5, snags: 8 },
    MAPLE,
    { ...MAPLE, stems: 3, lean: 13, limbs: 30, ferns: 16 },
  ],
  willow: [{ ...WILLOW, stems: 5, limbs: 18, scale: 1.2 }, { ...WILLOW, stems: 4, limbs: 16, scale: 1.2 }, WILLOW, { ...WILLOW, lean: 28 }, { ...WILLOW, stems: 3 }, { ...WILLOW, stems: 5, limbs: 32 }],
  bush: [VINE_MAPLE, SALMONBERRY, SALMONBERRY, VINE_MAPLE, { ...VINE_MAPLE, stems: 7 }, { ...VINE_MAPLE, stems: 8, sprays: 7, rise: [76, -8] }],
  // huckleberry, and the next forest, knee to head high
  juniper: [HUCKLEBERRY, HUCKLEBERRY, { ...HEMLOCK, ...SAPLING }, { ...FIR, ...SAPLING, low: [14, 8, 22] }, { ...FIR, ...SAPLING, boughs: 26, low: [10, 4, 20] }, { ...HEMLOCK, ...SAPLING, boughs: 30, reach: 0.3 }],
  blueberry: Array(6).fill(SALAL) as Shrub[],
};
export function habitOf(kind: PlantKind, variant: number): Conifer | Broadleaf | Shrub {
  const h = HABITS[kind]?.[variant]; if (!h) throw new Error(`no habit for ${kind} ${variant}`); return h;
}
