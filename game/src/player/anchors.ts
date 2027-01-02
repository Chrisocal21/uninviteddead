/** Where a hand takes hold of each thing you can carry: how big it really is, which part goes in the hand, and how it is then held up. Pure facts, no drawing. */
import type { ItemId } from '../loot/loot';
import { NO_HAND } from '../loot/whole';

/** `round`: the fist closes round it. `palm`: it lies in the open hand. `flat`: the fingers under its edge and the thumb on top. `top`: it hangs from a handle, a strap or its rim. */
export type Way = 'round' | 'palm' | 'flat' | 'top';
export type Anchor = {
  way: Way; /** Its longest side (m). */ long: number;
  /** `round`: how far up it the palm goes from its middle, as a share of its length. */ at?: number; /** `round`: its other end up. */ flip?: boolean;
  /** The others: how the model is turned to stand the way it is held, up being up and ahead being away from you (radians). */ turn?: [number, number, number];
  /** `top`: the place itself, from its middle, as a share of its size: right, up, back. */ spot?: [number, number, number]; /** Half as thick as it is there (m), across the palm and along the fingers. */ half?: [number, number];
  /** Pitch, yaw and roll of the thing as it is held (radians). A pitch below 0 points its top away from you. */ tilt?: [number, number, number];
};
const round = (long: number, at = -0.1, more: Partial<Anchor> = {}): Anchor => ({ way: 'round', long, at, ...more }), palm = (long: number, more: Partial<Anchor> = {}): Anchor => ({ way: 'palm', long, ...more }), flat = (long: number, more: Partial<Anchor> = {}): Anchor => ({ way: 'flat', long, ...more });
const packet = flat(0.115, { turn: [-Math.PI / 2, 0, 0], tilt: [0.85, 0.1, 0] }), can20 = { way: 'top', long: 0.42, turn: [0, Math.PI, 0], spot: [0.12, 0.49, 0], half: [0.012, 0.014], tilt: [0, -1.25, 0] } satisfies Anchor, bottle = round(0.22, -0.12);
/** Your phone. It is always on you and never in the pack, so it is not one of the things. */
export const PHONE: { /** Where the middle of the palm goes, from the middle of its back: right and up (m). */ at: [number, number]; /** As others see you hold it. */ tilt: [number, number, number] } = { at: [-0.022, -0.035], tilt: [-0.35, 0, 0] };
export const ANCHORS = {
  riflerounds: palm(0.08), rifle: null, rounds: palm(0.055), shells: palm(0.075), nails: palm(0.085), berries: palm(0.06), huckle: palm(0.055), baneberry: round(0.12, 0.1), oyster: palm(0.12), nettle: round(0.3, -0.25), cattail: round(0.26, 0), bait: palm(0.17), fertilizer: flat(0.3), parts: palm(0.075), stones: palm(0.1), strawberry: palm(0.045, { turn: [1.3, 0, 0.3] }), stew: palm(0.15),
  fat: palm(0.12), tallow: palm(0.08), salt: palm(0.09), saltBlock: null, pepper: palm(0.08), dryVeg: palm(0.1), dryBerries: palm(0.07), dryCorn: round(0.18, -0.2), cornmeal: palm(0.1), firTips: palm(0.12), campSalt: palm(0.08), stewMix: palm(0.13), sausage: palm(0.17), friedSausage: palm(0.16), pemmican: palm(0.12), salted: palm(0.12), saltJerky: palm(0.15), drySausage: palm(0.17), hardtack: palm(0.09), parched: palm(0.08), trailMix: palm(0.11), boneBroth: palm(0.15), rabbitStew: palm(0.15), jerkySoup: palm(0.15), campBeans: palm(0.15), mush: palm(0.15), firTea: round(0.09, -0.12), cornCakes: palm(0.18), friedTrout: palm(0.18), panBread: palm(0.18), sausagePotatoes: palm(0.18),
  flour: palm(0.1), dough: palm(0.16), bread: palm(0.16), skewer: palm(0.24), skewers: palm(0.24), redSkewers: palm(0.24), burger: palm(0.13), hunterStew: palm(0.15), mushroomSoup: palm(0.15), tomatoSoup: palm(0.15), cubes: palm(0.12), chopped: palm(0.09), ground: palm(0.13), rub: palm(0.1), patty: palm(0.12), patties: palm(0.12), pink: palm(0.12), nettleSoup: palm(0.15), mushrooms: palm(0.18), cattailCakes: palm(0.18), venison: palm(0.18), plankFish: palm(0.24), chowder: palm(0.15), chili: palm(0.15), beanSoup: palm(0.15), cobbler: palm(0.15), berryTea: round(0.09, -0.12), coffee: round(0.09, -0.12), grounds: round(0.13), hash: palm(0.18), fishCakes: palm(0.18), potatoes: palm(0.18), scorched: palm(0.18), burnt: palm(0.18), roastCorn: round(0.18, -0.2),
  beans: round(0.11), can: round(0.11), soda: round(0.122, -0.08), energyDrink: round(0.157, -0.1), beer: round(0.122, -0.08), water: round(0.24, -0.14), bottle, river: bottle, pills: round(0.085), bandage: round(0.09, 0), rough: round(0.09, 0), crackers: round(0.15, -0.16),
  jerky: round(0.15, -0.22), candy: round(0.14, -0.2), corn: round(0.2, -0.24), carrot: round(0.19, -0.2, { flip: true }), potato: round(0.1), tomato: round(0.075, 0), onion: round(0.09, 0), lettuce: palm(0.17), fiber: round(0.3, 0.29), rope: palm(0.2), rag: palm(0.16),
  cornSeed: packet, carrotSeed: packet, potatoSeed: packet, tomatoSeed: packet, onionSeed: packet, lettuceSeed: packet, strawberrySeed: packet, nettleSeed: packet, yarrowSeed: packet, yarrow: round(0.26, -0.25), yarrowWrap: round(0.09, 0), broth: palm(0.15), vegBroth: palm(0.15), salad: palm(0.15),
  raw: flat(0.17), cooked: flat(0.15), leg: round(0.75, -0.32, { tilt: [-0.45, 0.35, 0.25] }), ribs: flat(0.4), rabbit: round(0.45, 0.3, { tilt: [0.1, 0.6, 0.05] }), pelt: flat(0.4), dryPelt: flat(0.4), antlers: null, roastLeg: palm(0.16), roastRibs: flat(0.4), roastRabbit: flat(0.45), grilled: round(0.46, -0.38, { tilt: [-0.15, 0.35, 0.15] }), fish: round(0.36, 0.33, { flip: true, tilt: [0.1, 0.9, 0.05] }),
  branch: round(0.7, -0.16, { tilt: [-0.75, 0.3, 0.42] }),
  gas: can20, gascan: can20, propaneTank: { way: 'top', long: 0.46, spot: [0, 0.46, 0], half: [0.012, 0.014] }, kit: { way: 'top', long: 0.25, spot: [0, 0.485, 0], half: [0.006, 0.012] },
  knife: round(0.3, -0.3), hammer: round(0.33, -0.27), bat: round(0.84, -0.33, { tilt: [-0.85, 0.3, 0.5] }), wrench: round(0.42, -0.26), screwdriver: round(0.22, -0.3), crowbar: round(0.56, -0.28),
  hunting: round(0.28), stone: round(0.24), hatchet: round(0.36), stoneaxe: round(0.45), pickaxe: round(0.5), fireaxe: round(0.87, -0.1, { tilt: [-0.85, 0.3, 0.5] }),
  dotSight: palm(0.045), whiteSight: palm(0.035), muffler: round(0.13), brake: palm(0.038), gunLight: palm(0.072), railWeight: palm(0.06), longMag: round(0.165), tapedMags: round(0.14), clothWrap: palm(0.075), rubberSleeve: palm(0.065), handStop: palm(0.07), buttPad: flat(0.115), shellLoops: palm(0.1), shellCard: flat(0.095),
  cordWrap: palm(0.08), wristLoop: palm(0.09), whetstone: flat(0.15), backWeight: palm(0.06), gunBlue: round(0.1), steelWool: palm(0.075), greenPaint: round(0.1), whitePaint: round(0.1), burlap: palm(0.08), rustWater: round(0.11), fishline: palm(0.07),
  // too big or too floppy for one hand: these go straight to the pack, and the empty hand shows the move
  slottedBarrels: null, pump: null, shotgun: null, longHandle: null, revolver: null, target: null, generator: null, log: null, plank: null, scrap: null, cloth: null, rod: null, bedroll: null, sleepbag: null, tarp: null, skillet: null, cookpot: null, grate: null, dried: palm(0.16), driedFish: palm(0.22), hide: null, rawhide: null, herbs: null, drywood: null, wetRags: null, sap: null, pitch: null, bones: null, hare: null, bullbar: null, rambar: null, hoodrack: null, roofrack: null, shirt: null, jacket: null, jeans: null, boots: null, cap: null, gloves: null, ...NO_HAND,
} satisfies Record<ItemId, Anchor | null>;
/** Out of its box, or with its lid up. */
export const OPEN: Partial<Record<ItemId, Anchor>> = { water: round(0.21, -0.1), soda: round(0.122, -0.08), energyDrink: round(0.157, -0.1), beer: round(0.122, -0.08), beans: round(0.15, -0.2), crackers: flat(0.052), candy: round(0.13, -0.24) };
export const anchorOf = (id: ItemId): Anchor | null => ANCHORS[id];
/** How it is held up when nothing else is said. */
export const TILT: Record<Way, [number, number, number]> = { round: [0.08, 0.35, 0.12], palm: [0.12, 0.35, 0], flat: [0.2, 0.3, 0], top: [0, -0.75, 0] };
