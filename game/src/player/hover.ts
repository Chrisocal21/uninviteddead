/** Flying for a look round, from the mod menu: when you are back on your feet. Pure rules. */
import { EYE } from './walker';

/** How far you are lifted when it starts (m), and how near your feet come to the ground before you walk (m). */
export const LIFT = 3, NEAR = 0.12;
/** Standing again: the ground, a floor or a roof is right under you and you are not on the way up. Never on deep water. `eye`: how high you see from. */
export const lands = (s: { eye: number; /** Up or down (m/s). */ rise: number; floor: number; deep: boolean }) => !s.deep && s.rise <= 0.05 && s.eye - EYE - s.floor < NEAR;
