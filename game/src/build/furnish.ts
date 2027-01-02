/** Furniture and whatever else you make and put where you like: what there is, what it takes, what it does and where it can go. Pure rules, no drawing (`furnishView.ts` draws it). */
import type { Hit, Vec } from '../gun/cast';
import type { Pt } from '../land/valley/types';
import { Pack, type Stack } from '../loot/loot';
import { spanOf, type ThingName } from '../world/things';
import type { Cost } from './stuff';
import { hungOf, hungRow, type Hung } from '../camp/dryRack';
import { CANDLE, PLANTER, RAIN, TENT, SNARE } from '../camp/numbers';
import { trapOf, trapRow, type Trap } from '../camp/snare';
import { BOX, RIM, soilOf, type Soil } from '../farm/garden';

export const PAGES = ['Seats and beds', 'Tables', 'Storage', 'Fire and light', 'On the wall', 'Small things', 'Workshop', 'Outside'] as const;
export type Page = (typeof PAGES)[number];
/** Where it goes: on the floor, on a wall, under a ceiling, or on anything flat. */
export type Fit = 'floor' | 'wall' | 'ceiling' | 'small';
/** What makes a home of a house. Each kind of it counts once. */
export const COMFORTS = { bed: 'a bed', seat: 'a good seat', table: 'a table', fire: 'a stove', light: 'a lamp', rug: 'a rug', curtain: 'curtains', picture: 'something on the wall', plant: 'a plant', books: 'books', clock: 'a clock', play: 'a pastime' } as const;
export type Comfort = keyof typeof COMFORTS;
export type Furn = {
  name: string; page: Page; fit: Fit; cost: Cost; about: string;
  /** The model of it. Without one it is made in code (`furnishView.ts`). */ of?: ThingName; /** Against the model's own size: a lamp from a shop hangs too low in a house. */ scale?: number; /** Its model has its front on another side (radians). */ turn?: number;
  /** Its box (m): across, up from where it stands, and front to back. Things on a wall count up from their middle and have their back at 0, and a lamp hangs down from 0. */ x0: number; x1: number; y0: number; y1: number; z0: number; z1: number;
  /** How many places it has for what you store. */ holds?: number;
  /** What you can do at it. */ does?: 'bed' | 'stove' | 'clock' | 'seat' | 'prep' | 'craft';
  /** Made from the crafting page, not from the build menu. Its body is a model of its own (`camp/prepView.ts`), and only what stands on it is drawn with the furniture. */ made?: true;
  cosy?: Comfort;
  /** It gives light: where from (m: across, up and forward), how far it reaches, how bright it is, how big what shines is (m), and whether it needs your generator. */ lamp?: { at: readonly [number, number, number]; far: number; bright: number; size: number; tint: 'flame' | 'bulb'; wired?: true };
  /** Flat places small things can stand on, from the lowest (m). */ tops?: readonly number[];
  /** A rack for boxes: on each of its flat places stands one wide thing, or two that are no wider than half of it. They are pulled in there. */ bays?: true;
  /** A workbench: it makes a home of a place, and has more tabs than one (`camp/bench.ts`). How many places each has. */ tabs?: { upkeep: number; tools: number; small?: number };
  /** Found, and never made. */ found?: true;
  /** Metal: no mice get in. */ metal?: true;
  /** You can read from outside what is written on it: how high on its front the paper is (m). */ tag?: number;
  /** You walk over it. */ flat?: boolean;
  /** It is wood, for whatever hits it. */ wood?: boolean;
  /** It stands outdoors, with no roof over it. */ sky?: true;
  /** What you get when you take it apart, if that is not all that went in. */ back?: Cost;
};
type More = Partial<Pick<Furn, 'of' | 'scale' | 'turn' | 'holds' | 'does' | 'cosy' | 'lamp' | 'tops' | 'flat' | 'wood' | 'made' | 'bays' | 'tag' | 'tabs' | 'found' | 'metal' | 'sky' | 'back'>> & { /** Across, high and deep, when it is made in code. */ size?: [number, number, number] };
const box = (fit: Fit, more: More) => {
  if (more.of) { const s = Object.fromEntries(Object.entries(spanOf(more.of)).map(([k, v]) => [k, v * (more.scale ?? 1)])) as ReturnType<typeof spanOf>; return fit === 'wall' ? { ...s, z0: 0, z1: s.z1 - s.z0 } : s; }
  const [w, h, d] = more.size!; return { x0: -w / 2, x1: w / 2, y0: fit === 'wall' ? -h / 2 : fit === 'ceiling' ? -h : 0, y1: fit === 'wall' ? h / 2 : fit === 'ceiling' ? 0 : h, z0: fit === 'wall' ? 0 : -d / 2, z1: fit === 'wall' ? d : d / 2 };
};
const f = (name: string, page: Page, fit: Fit, cost: Cost, about: string, { size, ...more }: More): Furn => ({ name, page, fit, cost, about, ...box(fit, { size, ...more }), ...more });
const w = (plank: number, nails: number, more: Cost = {}): Cost => ({ plank, nails, ...more });

/** A save knows them by these names: never change one, only add. */
export const FURNISH = {
  bed: f('Bed', 'Seats and beds', 'floor', w(4, 6, { cloth: 4 }), 'Sleep here until morning, and save.', { size: [1.02, 0.95, 2.06], does: 'bed', cosy: 'bed', wood: true }),
  bed_double: f('Double bed', 'Seats and beds', 'floor', w(6, 8, { cloth: 7 }), 'Room for two, and two pillows to fight about.', { size: [1.6, 1.05, 2.1], does: 'bed', cosy: 'bed', wood: true }),
  cot: f('Folding cot', 'Seats and beds', 'floor', { scrap: 2, cloth: 2 }, 'Off the cold ground, and it takes next to nothing to make.', { size: [0.74, 0.42, 1.92], does: 'bed', cosy: 'bed' }),
  armchair: f('Armchair', 'Seats and beds', 'floor', w(2, 4, { cloth: 3 }), 'The best seat in the house.', { of: 'armchair_modern', does: 'seat', cosy: 'seat', wood: true }),
  lounge: f('Lounge chair', 'Seats and beds', 'floor', w(3, 4, { cloth: 3 }), 'Wide, low and hard to get out of.', { of: 'chair_lounge', does: 'seat', cosy: 'seat', wood: true }),
  rocker: f('Rocking chair', 'Seats and beds', 'floor', w(3, 5), 'Made for a porch and a long evening.', { of: 'rocker', does: 'seat', cosy: 'seat', wood: true }),
  chair_green: f('Padded chair', 'Seats and beds', 'floor', w(1, 3, { cloth: 1 }), 'From a waiting room, by the look of it.', { of: 'chair_green', does: 'seat', cosy: 'seat', wood: true }),
  chair_dining: f('Dining chair', 'Seats and beds', 'floor', w(1, 3), 'Goes with any table.', { of: 'chair_dining', does: 'seat', wood: true }),
  chair_painted: f('Painted chair', 'Seats and beds', 'floor', w(1, 3), 'Somebody took their time with the brush.', { of: 'chair_painted', does: 'seat', wood: true }),
  chair_school: f('School chair', 'Seats and beds', 'floor', w(1, 1, { scrap: 1 }), 'You have sat on one of these before.', { of: 'chair_school', does: 'seat', wood: true }),
  stool: f('Metal stool', 'Seats and beds', 'floor', { scrap: 2 }, 'For a workbench or a bar.', { of: 'stool_metal', does: 'seat' }),
  barber: f('Barber chair', 'Seats and beds', 'floor', { scrap: 4, cloth: 2, parts: 2 }, 'It still goes up and down.', { of: 'barber_chair', does: 'seat', cosy: 'seat' }),
  wheelchair: f('Wheelchair', 'Seats and beds', 'floor', { scrap: 3, cloth: 1, parts: 1 }, 'From the clinic. The wheels turn.', { of: 'wheelchair', does: 'seat' }),

  table: f('Dining table', 'Tables', 'floor', w(4, 6), 'Room for four, and for whatever you put on it.', { size: [1.6, 0.76, 0.86], cosy: 'table', tops: [0.76], wood: true }),
  table_round: f('High round table', 'Tables', 'floor', w(3, 5), 'Out of a bar. Stand round it.', { of: 'table_round', cosy: 'table', tops: [0.999], wood: true }),
  table_low: f('Coffee table', 'Tables', 'floor', w(2, 4), 'For your boots, when nobody is looking.', { of: 'table_long', cosy: 'table', tops: [0.545], wood: true }),
  table_side: f('Side table', 'Tables', 'floor', w(1, 3), 'Next to a chair, with a lamp on it.', { of: 'table_small', tops: [0.527], wood: true }),
  nightstand: f('Nightstand', 'Tables', 'floor', w(2, 3), 'Two drawers by the bed.', { size: [0.48, 0.56, 0.4], holds: 4, tops: [0.56], wood: true }),
  desk: f('Office desk', 'Tables', 'floor', w(4, 6, { scrap: 1 }), 'Wide enough for a map of the whole valley.', { of: 'desk_office', cosy: 'table', holds: 8, tops: [0.787], wood: true }),
  desk_school: f('School desk', 'Tables', 'floor', w(1, 2, { scrap: 1 }), 'There are initials cut into it.', { of: 'desk_school', holds: 2, tops: [0.883], wood: true }),
  counter: f('Kitchen counter', 'Tables', 'floor', w(4, 6), 'Put a few side by side: they line up by themselves.', { size: [1.2, 0.92, 0.62], holds: 10, tops: [0.92], wood: true }),

  wardrobe: f('Wardrobe', 'Storage', 'floor', w(6, 8), 'Two doors, and room for a coat for every weather.', { size: [1.16, 1.98, 0.6], holds: 20, tops: [1.98], wood: true }),
  dresser: f('Dresser', 'Storage', 'floor', w(4, 6), 'Six drawers. The top is good for a clock.', { size: [1.16, 0.88, 0.48], holds: 12, tops: [0.88], wood: true }),
  bookshelf: f('Bookshelf', 'Storage', 'floor', w(5, 6), 'Seven shelves. Put small things on them, and you see them there.', { of: 'bookshelf', holds: 14, cosy: 'books', tops: [0.107, 0.391, 0.671, 0.96, 1.276, 1.662, 2.062], wood: true }),
  cabinet: f('Tall cabinet', 'Storage', 'floor', w(8, 10), 'The biggest thing you can keep your things in.', { of: 'cabinet_old', holds: 28, tops: [0.911], wood: true }),
  cabinet_low: f('Painted cabinet', 'Storage', 'floor', w(4, 6), 'Holds the pans, or the first aid.', { of: 'cabinet_painted', holds: 14, tops: [1.181], wood: true }),
  shelves: f('Steel shelves', 'Storage', 'floor', { scrap: 5 }, 'Out of a garage. They carry anything.', { of: 'shelves_steel', holds: 18, tops: [0.131, 0.636, 1.143, 1.649, 2.128] }),
  shelves_bins: f('Shelves with bins', 'Storage', 'floor', w(2, 2, { scrap: 7 }), 'A bin for every kind of small part.', { of: 'shelves_bins', holds: 30, tops: [2.3] }),
  rack: f('Wire rack', 'Storage', 'floor', { scrap: 4 }, 'Light, open, and you can see what is on it.', { of: 'rack', holds: 12, tops: [0.43, 0.92, 1.41, 1.9] }),
  crate: f('Wood crate', 'Storage', 'floor', w(2, 4), 'It holds ten things and does not look like much.', { of: 'crate_wood', holds: 10, tops: [0.345], wood: true }),
  crate_fold: f('Folding crate', 'Storage', 'small', w(1, 2), 'Small enough for a shelf.', { of: 'crate_fold', holds: 6, wood: true }),
  toolbox: f('Toolbox', 'Storage', 'small', { scrap: 2 }, 'Six places, and it stands on a bench.', { of: 'toolbox', holds: 6 }),
  chest: f('Tool chest', 'Storage', 'floor', { scrap: 4, parts: 1 }, 'A drawer for each kind of tool.', { of: 'tool_chest', holds: 10, tops: [0.645] }),
  cart: f('Tool cart', 'Storage', 'floor', { scrap: 5, parts: 2 }, 'Twelve places on wheels.', { of: 'tool_cart', holds: 12, tops: [0.197, 0.9] }),
  drum_blue: f('Blue drum', 'Storage', 'floor', { scrap: 3 }, 'Keeps twelve things dry in any weather.', { of: 'drum_blue', holds: 12, tops: [0.86] }),
  drum_green: f('Green drum', 'Storage', 'floor', { scrap: 3 }, 'Keeps twelve things dry in any weather.', { of: 'drum_green', holds: 12, tops: [0.86] }),
  basket: f('Basket', 'Storage', 'small', { cloth: 1 }, 'Three places, for a table or a shelf.', { of: 'basket', holds: 3, wood: true }),
  medkit: f('First aid box', 'Storage', 'small', { scrap: 1 }, 'Four places. Keep the bandages in it.', { of: 'medical_box', holds: 4 }),
  wall_cabinet: f('Wall cabinet', 'Storage', 'wall', w(3, 4), 'Over the counter, with two doors.', { size: [0.92, 0.7, 0.34], holds: 8, wood: true }),
  firewood: f('Firewood rack', 'Storage', 'floor', w(2, 4), 'Twelve places, half full of split logs already.', { size: [1.5, 1.12, 0.46], holds: 12, wood: true }),

  stove: f('Wood stove', 'Fire and light', 'floor', { scrap: 6, stones: 4 }, 'Cast iron, with a pipe out through the wall. It burns branches.', { size: [0.66, 1.72, 0.62], does: 'stove', cosy: 'fire' }),
  barrel: f('Fire barrel', 'Fire and light', 'floor', { scrap: 3 }, 'For a yard or a drafty barn. It burns branches.', { of: 'barrel_stove', does: 'stove' }),
  oil_lamp: f('Oil lamp', 'Fire and light', 'small', { scrap: 1, cloth: 1 }, 'The oldest light in the house, and it needs no power.', { of: 'oil_lamp', cosy: 'light', lamp: { at: [0, 0.27, 0], far: 9, bright: 1.7, size: 0.1, tint: 'flame' } }),
  desk_lamp: f('Desk lamp', 'Fire and light', 'small', { scrap: 1, parts: 1 }, 'It bends to where you work.', { of: 'desk_lamp', cosy: 'light', turn: Math.PI, lamp: { at: [0, 0.71, 0.2], far: 6, bright: 1, size: 0.045, tint: 'bulb', wired: true } }),
  lamp_shop: f('Shop lamp', 'Fire and light', 'ceiling', { scrap: 2, parts: 1 }, 'Hangs over a table or a bench.', { of: 'lamp_shop', scale: 0.62, cosy: 'light', lamp: { at: [0, -0.8, 0], far: 9, bright: 1.6, size: 0.1, tint: 'bulb', wired: true } }),
  lamp_globe: f('Glass globe', 'Fire and light', 'ceiling', { scrap: 1, parts: 1 }, 'From the drugstore, or one just like it.', { of: 'lamp_globe', scale: 0.72, cosy: 'light', lamp: { at: [0, -0.555, 0], far: 8, bright: 1.4, size: 0.13, tint: 'bulb', wired: true } }),
  fan: f('Ceiling fan', 'Fire and light', 'ceiling', { scrap: 2, parts: 2 }, 'For the two warm weeks of the year.', { of: 'fan', scale: 0.86 }),
  lamp_post: f('Street lamp', 'Fire and light', 'floor', { scrap: 6, parts: 2 }, 'One corner of the street looks right again.', { of: 'lamp_post', lamp: { at: [0, 3.5, 0], far: 26, bright: 3, size: 0.14, tint: 'bulb', wired: true } }),

  shelf_wall: f('Wall shelf', 'On the wall', 'wall', w(1, 2), 'Small things stand on it.', { size: [1, 0.24, 0.26], tops: [0.12], wood: true }),
  mirror: f('Mirror', 'On the wall', 'wall', w(1, 2, { scrap: 1 }), 'You could use a wash.', { of: 'mirror', cosy: 'picture', wood: true }),
  frame: f('Picture', 'On the wall', 'wall', w(1, 1), 'Somebody else was proud of this once.', { of: 'frame', cosy: 'picture', wood: true }),
  quilt: f('Hanging quilt', 'On the wall', 'wall', w(1, 2, { cloth: 4 }), 'Keeps a draft out, and it is good to look at.', { size: [1.5, 1.3, 0.05], cosy: 'picture' }),
  curtains: f('Curtains', 'On the wall', 'wall', w(1, 2, { cloth: 3 }), 'For the inside of a window. Hang the rod a little over it.', { size: [1.7, 1.5, 0.12], cosy: 'curtain' }),
  clock_wall: f('Wall clock', 'On the wall', 'wall', { scrap: 1, parts: 1 }, 'Look at it and you know the time.', { of: 'wall_clock', does: 'clock', cosy: 'clock' }),
  dartboard: f('Dartboard', 'On the wall', 'wall', w(1, 1), 'There are more holes round it than in it.', { of: 'dartboard', cosy: 'play', wood: true }),
  coat_rack: f('Coat hooks', 'On the wall', 'wall', w(1, 3, { cloth: 1 }), 'By the door, where they belong.', { size: [0.9, 0.62, 0.14], wood: true }),

  rug_red: f('Red rug', 'Small things', 'floor', { cloth: 3 }, 'Wool, with a border. A room looks lived in with one.', { size: [2.2, 0.012, 1.5], cosy: 'rug', flat: true }),
  rug_blue: f('Blue rug', 'Small things', 'floor', { cloth: 3 }, 'Wool, with a border. A room looks lived in with one.', { size: [2.2, 0.012, 1.5], cosy: 'rug', flat: true }),
  rug_green: f('Green runner', 'Small things', 'floor', { cloth: 2 }, 'Long and narrow, for a hall or beside a bed.', { size: [2.4, 0.012, 0.8], cosy: 'rug', flat: true }),
  mat: f('Doormat', 'Small things', 'floor', { cloth: 1 }, 'Wipe your boots.', { size: [0.8, 0.016, 0.5], flat: true }),
  plant: f('House plant', 'Small things', 'floor', { stones: 1, cloth: 1 }, 'Green all winter.', { of: 'plant', cosy: 'plant' }),
  books: f('Row of books', 'Small things', 'small', { cloth: 1 }, 'Field guides, a cookbook and three westerns.', { of: 'books_row', cosy: 'books' }),
  clock_mantel: f('Mantel clock', 'Small things', 'small', w(1, 1, { parts: 1 }), 'Look at it and you know the time.', { of: 'mantel_clock', does: 'clock', cosy: 'clock', wood: true }),
  tv: f('Old television', 'Small things', 'small', { scrap: 1, parts: 2 }, 'Nothing is on.', { of: 'tv_old', cosy: 'play' }),
  boombox: f('Boombox', 'Small things', 'small', { scrap: 1, parts: 2 }, 'There is still a tape in it.', { of: 'boombox', cosy: 'play' }),
  microwave: f('Microwave', 'Small things', 'small', { scrap: 2, parts: 1 }, 'It fills the space on the counter where one should be.', { of: 'microwave' }),
  pot: f('Cooking pot', 'Small things', 'small', { scrap: 1 }, 'For the stove.', { of: 'pot' }),
  bottles: f('Bottles', 'Small things', 'small', { stones: 1 }, 'Three of them, all empty.', { size: [0.3, 0.33, 0.16] }),
  register: f('Cash register', 'Small things', 'small', { scrap: 2, parts: 1 }, 'For a shop of your own.', { of: 'register' }),
  broom: f('Broom', 'Small things', 'floor', w(1, 1), 'Lean it in a corner.', { of: 'broom', flat: true, wood: true }),

  workbench: f('Shop bench', 'Workshop', 'floor', w(5, 8), 'A solid top, and ten places on the shelf under it.', { size: [1.9, 0.92, 0.72], holds: 10, tops: [0.92], wood: true }),
  vice: f('Vice', 'Workshop', 'small', { scrap: 2, parts: 1 }, 'For the corner of a bench.', { of: 'vice' }),
  drill: f('Drill press', 'Workshop', 'small', { scrap: 4, parts: 3 }, 'Heavy. It stands on a bench.', { of: 'drill_press' }),
  sawhorse: f('Sawhorse', 'Workshop', 'floor', w(2, 4), 'Two of them and a board make a table.', { size: [1.1, 0.78, 0.6], tops: [0.78], wood: true }),
  hand_truck: f('Hand truck', 'Workshop', 'floor', { scrap: 3, parts: 1 }, 'Leans where you leave it.', { of: 'hand_truck' }),
  chalkboard: f('Chalkboard', 'Workshop', 'floor', w(2, 3), 'For the plan. Everybody needs a plan.', { of: 'chalkboard', wood: true }),
  propane: f('Propane tank', 'Workshop', 'floor', { scrap: 2 }, 'Empty, so do not worry.', { of: 'propane', tops: [0.55] }),
  tires: f('Stack of tires', 'Workshop', 'floor', { parts: 2 }, 'Four of them, worn smooth.', { of: 'tires', tops: [0.81] }),
  tire: f('Tire', 'Workshop', 'floor', { parts: 1 }, 'Lying flat.', { of: 'tire', tops: [0.2] }),

  sandbags: f('Sandbags', 'Outside', 'floor', { cloth: 2, stones: 4 }, 'Stops bullets, and you can shoot over it.', { size: [1.72, 0.78, 0.46], tops: [0.78] }),
  fence: f('Picket fence', 'Outside', 'floor', w(2, 4), 'Two meters of it. The next one lines up with it.', { size: [2, 1, 0.09], wood: true }),
  bench: f('Painted bench', 'Outside', 'floor', w(3, 5), 'Two shelves for pots and boots.', { of: 'bench_painted', tops: [0.207, 0.651], wood: true }),
  chair_garden: f('Garden chair', 'Outside', 'floor', { scrap: 2 }, 'Iron, and a little rusty.', { of: 'chair_garden', does: 'seat' }),
  table_garden: f('Garden table', 'Outside', 'floor', { scrap: 2 }, 'Goes with the chair.', { of: 'table_garden', tops: [0.727] }),
  planter_low: f('Low planter', 'Outside', 'floor', w(2, 4), 'Something green under the window.', { of: 'planter_low', cosy: 'plant', wood: true }),
  planter_tall: f('Tall planter', 'Outside', 'floor', w(3, 5), 'Something green by the door.', { of: 'planter_tall', cosy: 'plant', wood: true }),
  trash: f('Trash can', 'Outside', 'floor', { scrap: 2 }, 'Ten places. Nobody looks in there.', { of: 'trash_can', holds: 10 }),
  mailbox: f('Mailbox', 'Outside', 'floor', w(1, 2, { scrap: 1 }), 'The flag is down. No mail today.', { size: [0.24, 1.24, 0.5], wood: true }),
  sacks: f('Feed sacks', 'Outside', 'floor', { cloth: 2, stones: 1 }, 'A soft step up.', { of: 'sacks', tops: [0.16] }),
  prep: f('Prep table', 'Tables', 'floor', w(4, 6, { scrap: 3, stones: 1 }), 'A board, a hand grinder, a mortar and a bowl: everything food goes through before the fire.', { size: [1.74, 0.9, 1.06], does: 'prep', wood: true, made: true }),
  craft_table: f('Crafting table', 'Tables', 'floor', w(6, 10, { scrap: 5, parts: 2 }), 'A heavy top, a vice, and drawers down one side.', { size: [1.86, 0.9, 0.82], does: 'craft', wood: true, made: true }),
  stick_basket: f('Stick basket', 'Storage', 'small', { branch: 8, rope: 2 }, 'Six places. Two of them go side by side on a rack.', { size: [0.42, 0.3, 0.36], holds: 6, tag: 0.16, wood: true, made: true }),
  stick_crate: f('Stick crate', 'Storage', 'small', { branch: 12, rope: 3 }, 'Twelve places, and the wind goes through.', { size: [0.8, 0.38, 0.48], holds: 12, tag: 0.2, wood: true, made: true }),
  wood_box: f('Wood box', 'Storage', 'small', w(8, 8), 'Eighteen places under a lid.', { size: [0.8, 0.36, 0.49], holds: 18, tag: 0.17, wood: true, made: true }),
  storage_rack: f('Storage rack', 'Storage', 'floor', { log: 4, rope: 4 }, 'Three boxes, or six baskets, and it fits under any ceiling.', { size: [1.04, 1.5, 0.56], tops: [0.14, 0.66, 1.18], bays: true, wood: true, made: true }),
  home_bench: f('Workbench', 'Workshop', 'floor', w(12, 20), 'It makes a home of a place, and keeps it up.', { size: [1.8, 1.96, 0.72], does: 'craft', holds: 8, tabs: { upkeep: 6, tools: 8 }, tag: 0.72, wood: true, made: true }),
  big_bench: f('Big workbench', 'Workshop', 'floor', w(16, 30, { scrap: 12, parts: 4 }), 'Somebody spent every evening at this one.', { size: [2.6, 2.06, 0.76], does: 'craft', holds: 16, tabs: { upkeep: 12, tools: 16, small: 10 }, tag: 0.76, wood: true, made: true, found: true }),
  big_crate: f('Big crate', 'Storage', 'floor', { scrap: 14 }, 'Steel, and dented all over. Nothing gets in there.', { size: [1.5, 0.84, 0.74], holds: 36, tag: 0.42, tops: [0.84], metal: true, made: true, found: true }),
  footlocker: f('Footlocker', 'Storage', 'small', w(3, 6, { scrap: 1 }), 'An old wooden one, with somebody else\'s number on it.', { size: [0.84, 0.38, 0.42], holds: 16, tag: 0.17, wood: true, made: true, found: true }),
  log_stool: f('Log stool', 'Seats and beds', 'small', { log: 1 }, 'One round off a tree. It does not wobble much.', { size: [0.42, 0.43, 0.42], does: 'seat', wood: true, made: true }),
  tent: f('Tent', 'Seats and beds', 'floor', TENT, 'Old canvas, patched more than once. Two of you fit in there.', { size: [2.4, 1.6, 2.4], made: true }),
  drying_rack: f('Drying rack', 'Storage', 'floor', { branch: 4, rope: 2 }, 'Meat, fish, hides, herbs, boiled rags and wood dry on it, faster beside a fire.', { size: [1.72, 1.2, 0.82], made: true }),
  empty_barrel: f('Empty barrel', 'Storage', 'floor', { scrap: 1 }, 'Blue plastic, and nothing in it any more. It makes a rain barrel.', { size: [0.58, 0.9, 0.58], made: true }),
  rain_barrel: f('Rain barrel', 'Storage', 'floor', { whole_empty_barrel: 1, parts: 1, cloth: 1 }, 'It fills when it rains, fastest at the edge of a roof. You can drink out of it.', { size: [0.62, 0.9, 0.7], made: true }),
  planter_box: f('Planter box', 'Outside', 'floor', PLANTER.needs, 'Soil in a wooden frame. Whatever you have seeds of grows in it.', { size: [BOX, RIM, BOX], wood: true, made: true, sky: true, back: PLANTER.back }),
  snare: f('Snare', 'Outside', 'floor', SNARE.needs, 'A loop of rope between two sticks. Rabbits run into it at night and in the morning.', { size: [0.5, 0.46, 0.2], made: true, sky: true, flat: true }),
  candle: f('Candle', 'Fire and light', 'small', { tallow: 1, fiber: 1 }, 'Tallow and a twisted wick. It burns for a night.', { size: [0.1, 0.13, 0.1], made: true, back: {}, lamp: { at: [0, 0.15, 0], far: 5, bright: 0.8, size: 0.035, tint: 'flame' } }),
} as const satisfies Record<string, Furn>;
export type FurnId = keyof typeof FURNISH;
export const FURN_IDS = Object.keys(FURNISH) as FurnId[];
export const furn = (id: FurnId): Furn => FURNISH[id];
export const onPage = (p: Page) => FURN_IDS.filter((id) => furn(id).page === p && !furn(id).made);

/** One that stands somewhere. Its front looks along `yaw` (sin, cos). What holds things has a pack, and a label like any storage box. */
export type Placed = { id: FurnId; x: number; y: number; z: number; yaw: number; pack?: Pack; label?: string; name?: string; /** A stove: the hour its fire goes out. */ until?: number; /** A lamp somebody put out. */ off?: true; /** Don't pull: a crafting table takes nothing out of it. */ shut?: true; /** Rain in it, in bottles. */ rain?: number; /** Sealed with pitch: it holds more. */ tight?: true; /** What hangs on a drying rack. */ dry?: Hung[]; /** A candle: how many hours it still burns. */ wax?: number; /** What is in a planter box. */ soil?: Soil; /** A workbench's other tabs, and how much of a load of upkeep is used up (0 to 1, and -1 for one in town that nobody has used yet). */ more?: More_; /** A snare, and how it is. */ trap?: Trap };
/** What is in the other tabs of a workbench. */
export type More_ = { upkeep: Pack; tools: Pack; small?: Pack; due: number };
export type KeptMore = { upkeep?: Stack[]; tools?: Stack[]; small?: Stack[]; due?: number };
export type KeptThing = { id: FurnId; x: number; y: number; z: number; yaw: number; label?: string; stacks?: Stack[]; until?: number; off?: true; shut?: true; rain?: number; tight?: true; dry?: [string, number][]; wax?: number; soil?: Soil; trap?: number[]; more?: KeptMore };
/** How many can stand in one town. */
export const MOST = 240;
export const thingOf = (id: FurnId, s: { x: number; y: number; z: number; yaw: number }, label = '', stacks: Stack[] = [], until = 0, off = false, shut = false, more: KeptMore = {}, was: { rain?: number; tight?: boolean; dry?: unknown; wax?: number; soil?: unknown; trap?: unknown } = {}): Placed => {
  const p: Placed = { id, x: s.x, y: s.y, z: s.z, yaw: s.yaw }, { holds, name, does, lamp, tabs } = furn(id); if (does === 'stove') p.until = until; if (id === 'rain_barrel') { if (was.tight) p.tight = true; if (was.rain && was.rain > 0) p.rain = Math.min(was.tight ? RAIN.holds : RAIN.leaky, was.rain); } if (id === 'drying_rack') { const on = hungOf(was.dry); if (on.length) p.dry = on; } if (id === 'planter_box') p.soil = soilOf(was.soil); if (id === 'snare') p.trap = trapOf(was.trap); if (id === 'candle') p.wax = was.wax && was.wax > 0 ? Math.min(CANDLE.burns, was.wax) : CANDLE.burns; if (lamp && off) p.off = true; if (holds) { p.pack = new Pack(holds); p.label = label; p.name = name; for (const k of stacks) p.pack.add(k); if (shut) p.shut = true; }
  if (tabs) { const fill = (n: number, all: Stack[] = []) => { const q = new Pack(n); for (const k of all) q.add(k); return q; }; p.more = { upkeep: fill(tabs.upkeep, more.upkeep), tools: fill(tabs.tools, more.tools), ...(tabs.small ? { small: fill(tabs.small, more.small) } : {}), due: (more.due ?? 0) < 0 ? -1 : Math.min(1, more.due ?? 0) }; }
  return p;
};
const cm = (v: number) => Math.round(v * 1000) / 1000;
/** And out of a save again, just as it was. */
export const unkept = (t: KeptThing): Placed => thingOf(t.id, t, t.label, t.stacks, t.until, t.off, t.shut, t.more, t);
export const keepThings = (all: Placed[]): KeptThing[] => all.map(({ id, x, y, z, yaw, pack, label, until, off, shut, rain, tight, dry, wax, soil, trap, more }) => ({ id, x: cm(x), y: cm(y), z: cm(z), yaw: cm(yaw), ...(label ? { label } : {}), ...(pack?.stacks.length ? { stacks: pack.stacks } : {}), ...(until ? { until } : {}), ...(off ? { off } : {}), ...(shut ? { shut } : {}), ...(rain ? { rain: cm(rain) } : {}), ...(tight ? { tight } : {}), ...(dry?.length ? { dry: hungRow(dry, 10) } : {}), ...(wax ? { wax: cm(wax) } : {}), ...(soil && (soil.crop || soil.wet) ? { soil: { ...soil } } : {}), ...(trap ? { trap: trapRow(trap) } : {}), ...(more && keptMore(more) ? { more: keptMore(more) } : {}) }));
/** What is in the other tabs, if there is anything. */
export const keptMore = (m: More_): KeptMore | undefined => { const out: KeptMore = {}; for (const t of ['upkeep', 'tools', 'small'] as const) if (m[t]?.stacks.length) out[t] = m[t].stacks; if (m.due) out.due = Math.round(m.due * 1e4) / 1e4; return Object.keys(out).length ? out : undefined; };
/** Every pack that belongs to it. */
export const packsOf = (p: Placed): Pack[] => [p.pack, p.more?.upkeep, p.more?.tools, p.more?.small].filter((k): k is Pack => !!k);

/** How far from your running generator electric lamps still have power (m). */
export const WIRED = 40;
/** Does it shine? `power`: your generator, while it runs. */
export const shines = (p: Placed, power: Pt | null): boolean => { const { lamp } = furn(p.id); return !!lamp && !p.off && (!lamp.wired || (!!power && Math.hypot(p.x - power.x, p.z - power.z) < WIRED)); };
/** Where its light comes from. */
export const lightAt = (p: Placed): Vec => { const [u, y, v] = furn(p.id).lamp!.at; return { ...spotAt(p, u, v), y: p.y + y }; };
/** Those that shine, the nearest first. */
export const shining = (all: Placed[], from: Pt, power: Pt | null, far = 60): Placed[] => all.filter((p) => shines(p, power) && Math.hypot(p.x - from.x, p.z - from.z) < far).sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z));

/** A spot on the map: `u` along its front, `v` out in front of it. */
export const spotAt = (p: { x: number; z: number; yaw: number }, u: number, v: number): Pt => ({ x: p.x + u * Math.cos(p.yaw) + v * Math.sin(p.yaw), z: p.z - u * Math.sin(p.yaw) + v * Math.cos(p.yaw) });
const inside = (p: { x: number; z: number; yaw: number }, x: number, z: number) => { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw); return { u: dx * c - dz * s, v: dx * s + dz * c }; };
export const round = (p: { id: FurnId; x: number; z: number; yaw: number }, spare = 0): Pt[] => { const { x0, x1, z0, z1 } = furn(p.id); return [[x0 - spare, z0 - spare], [x1 + spare, z0 - spare], [x1 + spare, z1 + spare], [x0 - spare, z1 + spare]].map(([u, v]) => spotAt(p, u, v)); };
/** Something to bump into, or null: you walk over a rug and under a lamp. */
export const solidOf = (p: Placed) => { const q = furn(p.id); return q.flat || p.id === 'tent' /* you walk in, and only its sides stop you (`camp/tent.ts`) */ || q.fit === 'ceiling' || (q.fit === 'wall' && q.z1 < 0.2) || q.x1 - q.x0 < 0.12 ? null : { points: round(p), y0: p.y + q.y0, y1: p.y + Math.min(q.y1, 2.2), wood: !!q.wood, ...(q.bays ? { /** You look right through it at what stands in there. */ wire: true } : {}) }; };

/** What it says under a roof. */
export const NO_SKY = 'It needs open sky. Try it outside';
/** How far apart its middle and a wall are when it stands against it, if the wall faces `n`. */
const deep = (q: Furn, yaw: number, n: { x: number; z: number }) => { const c = Math.cos(yaw), s = Math.sin(yaw), a = n.x * c - n.z * s, b = n.x * s + n.z * c; return Math.max(-(a > 0 ? q.x0 : q.x1) * a, 0) + Math.max(-(b > 0 ? q.z0 : q.z1) * b, 0); };
/** The world as whoever puts something down needs to know it. */
export type Around = {
  cast(o: Vec, d: Vec, far: number): Hit | null;
  /** The floor or the ground here that somebody at `feet` stands on. */ floor(x: number, z: number, feet: number): number;
  /** The highest flat top here no higher than `most`, floors too. */ top(x: number, z: number, most: number): number;
  /** Out of the walls and of what stands there: where a spot is pushed to, or null. */ push(x: number, z: number, r: number, feet: number): Pt | null;
  /** The ceiling over it, or Infinity. */ over(x: number, z: number, feet: number): number;
  /** Middles of the doorways this near. */ doors(x: number, z: number, r: number): Pt[];
  wet(x: number, z: number): boolean;
};
export type Spot = { x: number; y: number; z: number; yaw: number; /** Why it cannot stand there. */ no: string | null };
/** How far away you can put something, how near a wall pulls it in, and how much room a doorway keeps (m). */
export const REACH = 5, PULL = 0.34, WAY = 0.72;
export const TURN = Math.PI / 12;
/** The nearest quarter turn to `yaw` of something that stands square to `to`. */
const square = (yaw: number, to: number) => to + Math.round((yaw - to) / (Math.PI / 2)) * (Math.PI / 2);
const GAP = 0.012, flatOf = (d: Vec) => { const l = Math.hypot(d.x, d.z) || 1; return { x: d.x / l, y: 0, z: d.z / l }; };
const yawOf = (n: { x: number; z: number }) => Math.atan2(n.x, n.z);

/** On a shelf of something you put up: the one your look comes to first. */
function onShelf(eye: Vec, d: Vec, far: number, all: Placed[]): { t: number; y: number; p: Placed } | null {
  let best: { t: number; y: number; p: Placed } | null = null;
  for (const p of all) {
    const q = furn(p.id); if (!q.tops || Math.hypot(p.x - eye.x, p.z - eye.z) > far + 1.6) continue; const depth = q.z1 - q.z0;
    for (let t = 0.3; t < Math.min(far, best?.t ?? far); t += 0.03) {
      const { u, v } = inside(p, eye.x + d.x * t, eye.z + d.z * t); if (u < q.x0 + 0.02 || u > q.x1 - 0.02 || v < q.z0 || v > q.z1) continue;
      const h = eye.y + d.y * t - p.y, i = q.tops.findLastIndex((y) => y <= h + 0.02); if (i < 0 || (q.tops[i + 1] ?? Infinity) - h < 0.03) continue;
      const y = q.tops[i]; if (h - y < 0.035 || (i < q.tops.length - 1 && v < q.z1 - depth * 0.45)) { best = { t, y: p.y + y, p }; break; }
    }
  }
  return best;
}
/** In a rack things stand in the middle of their place, their front to its front. */
function pulledIn(q: Furn, host: Placed, s: Spot) { const h = furn(host.id), W = h.x1 - h.x0, { u } = inside(host, s.x, s.z), to = spotAt(host, q.x1 - q.x0 > W / 2 ? 0 : (u < 0 ? -W : W) / 4, 0); s.x = to.x; s.z = to.z; s.yaw = host.yaw; if (Math.min(...h.tops!.flatMap((y) => (host.y + y > s.y + 0.02 ? [host.y + y] : [])), s.y + 9) - s.y < q.y1 + 0.04) s.no = 'It is too high for that'; if (q.x1 - q.x0 > W) s.no = 'It is too wide for that'; }
/** Pushes something out of whatever it stands in, or says that it does not fit. */
function fits(id: FurnId, s: Spot, w: Around): boolean {
  const q = furn(id), feet = s.y + (q.fit === 'small' ? 0.06 : 0.14), W = q.x1 - q.x0, D = q.z1 - q.z0; if (q.flat) return true;
  const line = (step: number) => { const out: [number, number][] = []; for (const [len, side] of [[W, 0], [D, 1]] as const) { const n = Math.max(1, Math.ceil(len / step)); for (let i = 0; i <= n; i++) { const a = i / n; if (side) out.push([q.x0, q.z0 + D * a], [q.x1, q.z0 + D * a]); else out.push([q.x0 + W * a, q.z0], [q.x0 + W * a, q.z1]); } } return out; }, few = line(0.6), many = line(0.11);
  const worst = (at: [number, number][]) => { let far = 0.004, by: Pt | null = null; for (const [u, v] of at) { const a = spotAt(s, u, v), b = w.push(a.x, a.z, 0.004, feet); if (b) { const m = Math.hypot(b.x - a.x, b.z - a.z); if (m > far) { far = m; by = { x: b.x - a.x, z: b.z - a.z }; } } } return by; };
  let moved = 0; for (let i = 0; i < 7; i++) { const by = worst(few); if (!by) break; s.x += by.x; s.z += by.z; moved += Math.hypot(by.x, by.z); if (moved > 0.9) return false; }
  return !worst(many) && !w.push(s.x, s.z, 0.02, feet);
}

/** Beside what you look at, in one row with it, their backs in line: on the half you look at first. A seat goes to a table instead, and faces it. */
function beside(id: FurnId, h: Placed, eye: Vec, d: Vec, t: number, w: Around): Spot | null {
  const q = furn(id), o = furn(h.id), { u, v } = inside(h, eye.x + d.x * t, eye.z + d.z * t), out: Spot[] = [], add = (a: number, b: number, yaw: number) => { const p = spotAt(h, a, b); out.push({ x: p.x, y: h.y, z: p.z, yaw, no: null }); };
  if (q.does === 'seat') {
    if (!o.tops || o.page === 'Seats and beds' || o.y1 > 1.25) return null; const mid = (lo: number, hi: number, at: number, half: number) => (hi - lo < 2 * half ? (lo + hi) / 2 : Math.min(hi - half, Math.max(lo + half, at))), half = q.x1, far = q.z1 + GAP;
    for (const [, k] of ([[o.z1 - v, 0], [v - o.z0, 1], [o.x1 - u, 2], [u - o.x0, 3]] as [number, number][]).sort((a, b) => a[0] - b[0])) { if (k === 0) add(mid(o.x0, o.x1, u, half), o.z1 + far, h.yaw + Math.PI); else if (k === 1) add(mid(o.x0, o.x1, u, half), o.z0 - far, h.yaw); else if (k === 2) add(o.x1 + far, mid(o.z0, o.z1, v, half), h.yaw - Math.PI / 2); else add(o.x0 - far, mid(o.z0, o.z1, v, half), h.yaw + Math.PI / 2); }
  } else { const b = o.z0 - q.z0, right = () => add(o.x1 - q.x0 + 0.004, b, h.yaw), left = () => add(o.x0 - q.x1 - 0.004, b, h.yaw); if (u > (o.x0 + o.x1) / 2) { right(); left(); } else { left(); right(); } }
  for (const s of out) { const was = { x: s.x, z: s.z }; if (fits(id, s, w) && Math.hypot(s.x - was.x, s.z - was.z) < 0.08) return s; } return null;
}

/** Where something goes for whoever looks along `d` from `eye`. `turn`: steps you turned it. `loose`: nothing pulls it in. `all`: what stands there already. `me`: where you stand. Null: you look at nothing it could go on. */
export function spotFor(id: FurnId, eye: Vec, d: Vec, turn: number, loose: boolean, w: Around, all: Placed[], me: { x: number; y: number; z: number }): Spot | null {
  const q = furn(id), hit = w.cast(eye, d, REACH), feet = me.y + 0.6, seen = flatOf(d), back = { x: -seen.x, y: 0, z: -seen.z }, facing = Math.round(yawOf(back) / TURN) * TURN + turn * TURN;
  const said = (s: Omit<Spot, 'no'>, no: string | null = null): Spot => ({ ...s, no });
  if (q.fit === 'wall') {
    if (!hit || hit.what === 'ground' || Math.abs(hit.normal.y) > 0.1) return null; const n = hit.normal, yaw = yawOf(n), side = { x: Math.cos(yaw), z: -Math.sin(yaw) }; let y = hit.at.y;
    if (!loose) for (const p of all) if (furn(p.id).fit === 'wall' && Math.abs(Math.sin((p.yaw - yaw) / 2)) < 0.02 && Math.abs(p.y - y) < 0.1 && Math.hypot(p.x - hit.at.x, p.z - hit.at.z) < 3) { y = p.y; break; } // level with the next one
    const spot = { x: hit.at.x + n.x * GAP, y, z: hit.at.z + n.z * GAP, yaw }, under = w.floor(spot.x + n.x * 0.2, spot.z + n.z * 0.2, feet);
    const on = (u: number, h: number) => { const far = w.cast({ x: hit.at.x + n.x * 0.25 + side.x * u, y: y + h, z: hit.at.z + n.z * 0.25 + side.z * u }, { x: -n.x, y: 0, z: -n.z }, 0.31); return !!far && far.what !== 'ground'; }, k = q.cosy === 'curtain' ? 0.96 : 0.9;
    if (y + q.y0 < under + 0.05) return said(spot, 'Too low'); if (q.cosy !== 'curtain' && ![[-k, -k], [k, -k], [k, k], [-k, k]].every(([a, b]) => on(a * q.x1, b * q.y1))) return said(spot, 'It needs more wall');
    if (q.cosy === 'curtain' && ![-k, k].every((a) => on(a * q.x1, q.y1 * 0.9))) return said(spot, 'The rod needs wall at both ends');
    const clash = all.some((p) => { const o = furn(p.id); if (o.fit !== 'wall' || Math.abs(Math.sin((p.yaw - yaw) / 2)) > 0.1) return false; const { u, v } = inside(spot, p.x, p.z); return Math.abs(v) < 0.2 && Math.abs(u) < q.x1 + o.x1 - 0.01 && y + q.y1 > p.y + o.y0 + 0.01 && y + q.y0 < p.y + o.y1 - 0.01; }); return said(spot, clash ? 'Something hangs there already' : null);
  }
  if (q.fit === 'ceiling') {
    const top = w.over(eye.x, eye.z, me.y + 0.5), t = d.y > 0.08 && Number.isFinite(top) ? Math.min(REACH, (top - eye.y) / d.y) : hit ? Math.min(REACH, hit.distance) - 0.05 : 2.5, x = eye.x + d.x * t, z = eye.z + d.z * t, over = w.over(x, z, me.y + 0.5), spot = { x, y: over, z, yaw: facing };
    if (!Number.isFinite(over) || (hit && hit.what !== 'ground' && hit.distance < t - 0.05)) return said({ ...spot, y: Number.isFinite(over) ? over : eye.y + 0.8 }, 'It needs a ceiling'); if (all.some((p) => furn(p.id).fit === 'ceiling' && Math.hypot(p.x - x, p.z - z) < 0.3 && Math.abs(p.y - over) < 0.3)) return said(spot, 'Something hangs there already'); return said(spot);
  }
  if (q.fit === 'small') {
    const far = hit ? hit.distance : REACH; let t = far, y = hit?.what === 'ground' ? w.top(hit.at.x, hit.at.z, hit.at.y + 0.1) : NaN; const shelf = onShelf(eye, d, far + 0.25, all);
    for (let s = 0.3; s < far + 0.02; s += 0.04) { const h = eye.y + d.y * s, top = w.top(eye.x + d.x * s, eye.z + d.z * s, h + 0.09); if (top >= h && top - h < 0.12) { t = s; y = top; break; } }
    const on = shelf && (shelf.t <= t || !Number.isFinite(y)) ? shelf : null; if (on) { t = on.t; y = on.y; } if (!Number.isFinite(y)) return null;
    const host = on?.p ?? (loose ? null : all.find((p) => furn(p.id).tops?.some((h) => Math.abs(p.y + h - y) < 0.01) && farFrom(p, { x: eye.x + d.x * t, z: eye.z + d.z * t }) < 0.01)), s = said({ x: eye.x + d.x * t, y, z: eye.z + d.z * t, yaw: host && !loose ? square(yawOf(back), host.yaw) + turn * TURN : facing }), rack = on && furn(on.p.id).bays ? on.p : null; if (rack) pulledIn(q, rack, s); const r = Math.max(q.x1, q.z1);
    if (all.some((p) => { const o = furn(p.id); return o.fit === 'small' && Math.abs(p.y - y) < 0.2 && Math.hypot(p.x - s.x, p.z - s.z) < (r + Math.max(o.x1, o.z1)) * 0.72; })) s.no = 'Something stands there already'; else if (!shelf && !s.no && !fits(id, s, w)) s.no = 'No room for it here'; else if (w.wet(s.x, s.z) && y < w.floor(s.x, s.z, y) + 0.02) s.no = 'It would get wet there';
    return s;
  }
  // on the floor: in a row with what you look at, or with its back to the wall you look at or to one close behind it
  const near_ = loose || q.flat || turn % 24 ? null : pointedAt(all.filter((p) => furn(p.id).fit === 'floor' && !furn(p.id).flat), eye, d, REACH), row = near_ && near_.t < (hit?.distance ?? REACH) + 0.05 ? beside(id, near_.p, eye, d, near_.t, w) : null;
  let wall = hit && hit.what !== 'ground' && Math.abs(hit.normal.y) < 0.1 ? hit.normal : null, at: Pt = hit ? { x: hit.at.x, z: hit.at.z } : { x: eye.x + d.x * 3.2, z: eye.z + d.z * 3.2 }, yaw = facing;
  const y0 = w.floor(at.x + (wall?.x ?? 0) * 0.1, at.z + (wall?.z ?? 0) * 0.1, feet);
  if (!wall && !loose && !q.flat) { const near = w.cast({ x: at.x, y: y0 + 0.45, z: at.z }, seen, deep(q, facing, back) + PULL); if (near && near.what !== 'ground' && Math.abs(near.normal.y) < 0.1) { wall = near.normal; at = { x: near.at.x, z: near.at.z }; } }
  if (!wall && !loose) { const near = w.cast({ x: at.x, y: y0 + (q.flat ? 0.3 : 0.95), z: at.z }, seen, 6) ?? w.cast({ x: at.x, y: y0 + 0.95, z: at.z }, { x: seen.z, y: 0, z: -seen.x }, 4); if (near && (near.what === 'wall' || (near.what === 'wood' && Number.isFinite(w.over(at.x, at.z, y0 + 0.5)))) && Math.abs(near.normal.y) < 0.1) yaw = square(yawOf(back), yawOf(near.normal)) + turn * TURN; } // square to the room
  if (wall && loose) at = { x: at.x + wall.x * (deep(q, yaw, wall) + GAP), z: at.z + wall.z * (deep(q, yaw, wall) + GAP) };
  else if (wall) { yaw = yawOf(wall) + turn * TURN; const k = deep(q, yaw, wall) + GAP; at = { x: at.x + wall.x * k, z: at.z + wall.z * k }; }
  const s = row ?? said({ x: at.x, y: w.floor(at.x, at.z, feet), z: at.z, yaw });
  if (!row && !loose && !q.flat && turn % 6 === 0) for (const way of [1, -1]) { // its side to the next thing, or to the wall round the corner
    const half = way > 0 ? q.x1 : -q.x0, along = { x: Math.cos(yaw) * way, y: 0, z: -Math.sin(yaw) * way }, near = w.cast({ x: s.x, y: s.y + Math.min(0.45, q.y1 * 0.6), z: s.z }, along, half + 0.22); if (!near || near.what === 'ground' || Math.abs(near.normal.x * along.x + near.normal.z * along.z) < 0.98) continue;
    const by = near.distance - half - 0.004; s.x += along.x * by; s.z += along.z * by; break;
  }
  if (w.wet(s.x, s.z)) s.no = 'It would get wet there'; else if (!fits(id, s, w)) s.no = 'No room for it here'; else if (q.sky && Number.isFinite(w.over(s.x, s.z, s.y + 0.5))) s.no = NO_SKY;
  const feet_ = round({ id, ...s }).map((p) => w.floor(p.x, p.z, s.y + 0.4)); s.y = w.floor(s.x, s.z, s.y + 0.3); if (!s.no && Math.max(...feet_) - Math.min(...feet_) > 0.34) s.no = 'The floor is not level here';
  if (!q.flat && !s.no) { const m = inside(s, me.x, me.z); if (Math.abs(me.y - s.y) < 1.7 && m.u > q.x0 - 0.27 && m.u < q.x1 + 0.27 && m.v > q.z0 - 0.27 && m.v < q.z1 + 0.27) s.no = 'You are standing there'; }
  if (!q.flat && !s.no && w.doors(s.x, s.z, 2.4).some((p) => { const { u, v } = inside(s, p.x, p.z); return Math.hypot(Math.max(q.x0 - u, 0, u - q.x1), Math.max(q.z0 - v, 0, v - q.z1)) < WAY; })) s.no = 'Too close to the door';
  return s;
}

/** The one you look at, from near enough. What stands in a rack comes before the rack. */
export function pointedAt(all: Placed[], eye: Vec, d: Vec, far = 4.5): { p: Placed; t: number } | null {
  let best: { p: Placed; t: number } | null = null, at = Infinity;
  for (const p of all) {
    if (Math.hypot(p.x - eye.x, p.z - eye.z) > far + 1.5) continue; const q = furn(p.id), o = inside(p, eye.x, eye.z), e = inside(p, eye.x + d.x, eye.z + d.z), from = [o.u, eye.y - p.y, o.v], way = [e.u - o.u, d.y, e.v - o.v], lo = [q.x0, q.y0, q.z0], hi = [q.x1, q.y1, q.z1]; let a = 0, b = far;
    for (let i = 0; i < 3; i++) { const spare = Math.max(0.015, (0.06 - (hi[i] - lo[i])) / 2), l = lo[i] - spare, h = hi[i] + spare; if (Math.abs(way[i]) < 1e-9) { if (from[i] < l || from[i] > h) { a = 1; b = 0; } continue; } const t0 = (l - from[i]) / way[i], t1 = (h - from[i]) / way[i]; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); }
    const key = q.bays ? b : a; if (a <= b && key < at) { best = { p, t: a }; at = key; }
  }
  return best;
}
/** What small things and things on a wall do when what held them up is gone: how far each comes down, or that it is gone with it. `held`: is there still a wall behind it, or a ceiling over it. */
export function settled(p: Placed, w: Around): 'stays' | 'falls' | number {
  const q = furn(p.id); if (q.fit === 'wall') { const n = { x: Math.sin(p.yaw), z: Math.cos(p.yaw) }, h = w.cast({ x: p.x + n.x * 0.2, y: p.y + (q.cosy === 'curtain' ? q.y1 * 0.9 : 0), z: p.z + n.z * 0.2 }, { x: -n.x, y: 0, z: -n.z }, 0.3), side = spotAt(p, q.x1 * 0.9, 0.2), k = h ?? w.cast({ x: side.x, y: p.y + q.y1 * 0.9, z: side.z }, { x: -n.x, y: 0, z: -n.z }, 0.3); return k && k.what !== 'ground' ? 'stays' : 'falls'; }
  if (q.fit === 'ceiling') return Math.abs(w.over(p.x, p.z, p.y - 1.9) - p.y) < 0.12 ? 'stays' : 'falls'; return 'stays';
}

/** How far a spot is from the edge of one, on the map (m). */
export const farFrom = (p: Placed, at: Pt) => { const q = furn(p.id), { u, v } = inside(p, at.x, at.z); return Math.hypot(Math.max(q.x0 - u, 0, u - q.x1), Math.max(q.z0 - v, 0, v - q.z1)); };
/** What somebody opens: the one they look at, or the nearest one they face. `seen`: is there nothing in the way of looking at it? */
export function storeBy(all: Placed[], at: { x: number; y: number; z: number; yaw: number }, eye: Vec, d: Vec, seen: (t: number) => boolean): Placed | null {
  const mine = all.filter((p) => p.pack && Math.hypot(p.x - at.x, p.z - at.z) < 3.4), by = pointedAt(mine, eye, d, 2.3); if (by && seen(by.t)) return by.p;
  let best: Placed | null = null, near = 0.8; for (const p of mine) { const far = farFrom(p, at), x = p.x - at.x, z = p.z - at.z, off = Math.hypot(x, z); if (far < near && Math.abs(p.y - at.y) < 1.2 && off > 0.01 && (-Math.sin(at.yaw) * x - Math.cos(at.yaw) * z) / off > 0.8) { near = far; best = p; } } return best;
}
/** One you can sleep in, if you stand at it. */
export const bedBy = (all: Placed[], at: Vec, reach = 1) => all.find((p) => furn(p.id).does === 'bed' && Math.abs(p.y - at.y) < 0.9 && farFrom(p, at) < reach) ?? null;

/** What a room of the town has of it already. */
const FOUND: Record<string, Comfort> = { bed: 'bed', sofa: 'seat', armchair: 'seat', table: 'table', desk: 'table', books: 'books', plant: 'plant' };
export const townComfort = (s: { plan: string; blocks: readonly { what: string; gone?: boolean }[] }): Comfort[] => [...new Set<Comfort>([...s.blocks.flatMap((b) => (b.gone ? [] : FOUND[b.what] ?? [])), ...(s.plan === 'house' ? (['rug', 'curtain', 'picture'] as const) : [])])];
/** The kinds of comfort round a spot. */
export const comfortAt = (all: Placed[], at: { x: number; y: number; z: number }, more: Iterable<Comfort> = [], reach = 11): Set<Comfort> => { const out = new Set<Comfort>(more); for (const p of all) { const { cosy } = furn(p.id); if (cosy && Math.hypot(p.x - at.x, p.z - at.z) < reach && Math.abs(p.y - at.y) < 4.5) out.add(cosy); } return out; };
/** How long a night there leaves you rested (hours). Rested, running takes less out of you and you heal faster. */
export const restedFor = (kinds: number) => Math.round(3 + 1.25 * kinds);
