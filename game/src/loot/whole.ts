/**
 * Whatever you put down yourself, picked up whole: one thing in your pack, by its own name, and it weighs what went into it. A list by itself, so `loot.ts` can have it.
 * What you do with it is in `camp/whole.ts`. A save knows them by these names: never change one, only add at the end.
 */
const NAMES = {
  box: ['Storage box', 16.2], fire: ['Campfire', 12.8], cans: ['Cans on a string', 1],
  bed: ['Bed', 17.7], bed_double: ['Double bed', 27], cot: ['Folding cot', 4.8], armchair: ['Armchair', 9.3], lounge: ['Lounge chair', 13.3], rocker: ['Rocking chair', 12.1], chair_green: ['Padded chair', 4.5], chair_dining: ['Dining chair', 4.1], chair_painted: ['Painted chair', 4.1], chair_school: ['School chair', 6], stool: ['Metal stool', 4], barber: ['Barber chair', 10], wheelchair: ['Wheelchair', 7],
  table: ['Dining table', 16.1], table_round: ['High round table', 12.1], table_low: ['Coffee table', 8.1], table_side: ['Side table', 4.1], nightstand: ['Nightstand', 8.1], desk: ['Office desk', 18.1], desk_school: ['School desk', 6], counter: ['Kitchen counter', 16.1],
  wardrobe: ['Wardrobe', 24.2], dresser: ['Dresser', 16.1], bookshelf: ['Bookshelf', 20.1], cabinet: ['Tall cabinet', 32.2], cabinet_low: ['Painted cabinet', 16.1], shelves: ['Steel shelves', 10], shelves_bins: ['Shelves with bins', 22], rack: ['Wire rack', 8], crate: ['Wood crate', 8.1], crate_fold: ['Folding crate', 4], toolbox: ['Toolbox', 4], chest: ['Tool chest', 8.6], cart: ['Tool cart', 11.2], drum_blue: ['Blue drum', 6], drum_green: ['Green drum', 6], basket: ['Basket', 0.4], medkit: ['First aid box', 2], wall_cabinet: ['Wall cabinet', 12.1], firewood: ['Firewood rack', 8.1],
  stove: ['Wood stove', 24], barrel: ['Fire barrel', 6], oil_lamp: ['Oil lamp', 2.4], desk_lamp: ['Desk lamp', 2.6], lamp_shop: ['Shop lamp', 4.6], lamp_globe: ['Glass globe', 2.6], fan: ['Ceiling fan', 5.2], lamp_post: ['Street lamp', 13.2],
  shelf_wall: ['Wall shelf', 4], mirror: ['Mirror', 6], frame: ['Picture', 4], quilt: ['Hanging quilt', 5.6], curtains: ['Curtains', 5.2], clock_wall: ['Wall clock', 2.6], dartboard: ['Dartboard', 4], coat_rack: ['Coat hooks', 4.5],
  rug_red: ['Red rug', 1.2], rug_blue: ['Blue rug', 1.2], rug_green: ['Green runner', 0.8], mat: ['Doormat', 0.4], plant: ['House plant', 3.4], books: ['Row of books', 0.4], clock_mantel: ['Mantel clock', 4.6], tv: ['Old television', 3.2], boombox: ['Boombox', 3.2], microwave: ['Microwave', 4.6], pot: ['Cooking pot', 2], bottles: ['Bottles', 3], register: ['Cash register', 4.6], broom: ['Broom', 4],
  workbench: ['Shop bench', 20.2], vice: ['Vice', 4.6], drill: ['Drill press', 9.8], sawhorse: ['Sawhorse', 8.1], hand_truck: ['Hand truck', 6.6], chalkboard: ['Chalkboard', 8.1], propane: ['Empty propane tank', 4], tires: ['Stack of tires', 1.2], tire: ['Tire', 0.6],
  sandbags: ['Sandbags', 12.8], fence: ['Picket fence', 8.1], bench: ['Painted bench', 12.1], chair_garden: ['Garden chair', 4], table_garden: ['Garden table', 4], planter_low: ['Low planter', 8.1], planter_tall: ['Tall planter', 12.1], trash: ['Trash can', 4], mailbox: ['Mailbox', 6], sacks: ['Feed sacks', 3.8],
  prep: ['Prep table', 25.1], craft_table: ['Crafting table', 35.4],
  stick_basket: ['Stick basket', 17], stick_crate: ['Stick crate', 25.5], wood_box: ['Wood box', 32.2], storage_rack: ['Storage rack', 62], home_bench: ['Workbench', 48.4], big_bench: ['Big workbench', 91], big_crate: ['Big crate', 28], footlocker: ['Footlocker', 14.1], log_stool: ['Log stool', 15], tent: ['Tent', 28], empty_barrel: ['Empty barrel', 18], rain_barrel: ['Rain barrel', 19], drying_rack: ['Drying rack', 9], planter_box: ['Planter box', 24.2], snare: ['Snare', 4.5], candle: ['Candle', 0.4],
} as const satisfies Record<string, readonly [name: string, lb: number]>;
export type WholeName = keyof typeof NAMES;
export type WholeId = `whole_${WholeName}`;
export type WholeItem = { name: string; kind: 'gear'; lb: number };
const each = <T,>(of: (n: WholeName) => T) => Object.fromEntries((Object.keys(NAMES) as WholeName[]).map((n) => [`whole_${n}`, of(n)])) as Record<WholeId, T>;
export const WHOLE = each((n): WholeItem => ({ name: NAMES[n][0], kind: 'gear', lb: NAMES[n][1] }));
export const isWhole = (id: string): id is WholeId => Object.hasOwn(WHOLE, id);
/** Too big for one hand, every one of them. */
export const NO_HAND = each(() => null);
/** What it was like when you picked it up, and is again when you put it down: what is written on it, and a lamp somebody had put out. And how many blows a tool has behind it (`wear.ts`). */
export type Kept = { label?: string; off?: true; worn?: number; /** So many more blows there is tallow on it. */ grease?: number; /** A candle: how many hours it still burns. */ wax?: number; /** A rain barrel sealed with pitch. */ tight?: true };
