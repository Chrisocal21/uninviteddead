/** What the menus offer and say. Pure rules, no page. The page is `menu.ts`. */
import { goodsOf, goodsText } from '../camp/recipes';
import { clockText } from '../life/needs';
import { dayText } from '../hud/rules';
import { PARTS, isMod } from '../gun/parts';
import { called, item, type Stack } from '../loot/loot';
import { left } from '../loot/wear';
import { isWhole } from '../loot/whole';

export type Item = 'play' | 'loose' | 'fresh' | 'load' | 'together' | 'invite' | 'alone' | 'settings' | 'keys' | 'credits' | 'quit';
/** `sure`: what the button says once you have pressed it, because pressing it again loses something. */
export type Entry = { id: Item; label: string; sure?: string };
export const PAGES = { map: 'Map', goals: 'Goals', gear: 'Pack', arms: 'Weapons', craft: 'Crafting', stash: 'Storage', mate: 'Companion', settings: 'Settings', keys: 'Controls', tools: 'Mods', credits: 'Credits', slots: 'Your games', who: 'A new game', together: 'Multiplayer' } as const;
export type Page = keyof typeof PAGES;
/** The tabs of the pause menu, left to right. A new one goes in here, in `PAGES`, and gets an empty section in `index.html`. */
const TABS: readonly Page[] = ['map', 'goals', 'gear', 'arms', 'craft', 'stash', 'mate', 'settings', 'keys', 'tools'], HOME: readonly Page[] = ['settings', 'keys', 'credits'];
/** `testing`: whoever plays may have the test tools. */
export const tabs = (testing: boolean): Page[] => TABS.filter((t) => t !== 'tools' || testing);
export const isPage = (id: string): id is Page => Object.hasOwn(PAGES, id);

/** The list. `started`: you have been in the world since the page opened, so this is the pause menu. */
export function entries(s: { started: boolean; saved: boolean; /** You have just come in by the road. */ came?: boolean; /** Closing it now loses nothing. */ safe?: boolean; /** You are in a room with somebody else, or will be. `far`: over the internet, so there is a link to hand on. */ room?: { far: boolean } | null }): Entry[] {
  const loose: Entry = { id: 'loose', label: 'I am stuck', sure: 'Move to the nearest free ground?' }, pages = HOME.map((id): Entry => ({ id: id as Item, label: PAGES[id] }));
  const invite: Entry[] = s.room?.far ? [{ id: 'invite', label: 'Copy the link for your friend' }] : [];
  if (s.room) return s.started ? [{ id: 'play', label: 'Resume' }, ...invite, loose, { id: 'alone', label: 'Leave the room', sure: 'Leave? Nothing in here is saved' }] : [{ id: 'play', label: 'Play' }, ...invite, { id: 'alone', label: 'Back to my own game' }, ...pages];
  if (s.started) return [{ id: 'play', label: 'Resume' }, loose, s.safe ? { id: 'quit', label: 'Save and quit' } : { id: 'quit', label: 'Quit to main menu', sure: s.saved ? 'Quit and go back to your last save?' : 'Quit? Nothing is saved yet' }];
  return [{ id: 'play', label: s.came ? 'Go on' : s.saved ? 'Continue' : 'New game' }, ...(s.saved ? [{ id: 'fresh', label: 'New game' }, { id: 'load', label: 'Load game' }] as Entry[] : []), { id: 'together', label: PAGES.together }, ...pages];
}
/** `hours` since the game began. */
export const when = (hours: number) => `${dayText(Math.floor(hours / 24) + 1)}, ${clockText(hours % 24)}`;
/** The line about your save, or nothing where there is nothing to say. */
export function saveLine(s: { started: boolean; hours: number | null; /** Hours in the game now. */ now: number; /** It keeps itself. */ safe?: boolean; /** It will again, once this is over. */ horde?: boolean }): string {
  const itself = 'The game saves itself every few minutes, and when you close it.';
  if (s.started && s.safe) return s.hours === null ? itself : `Last saved ${when(s.hours)}. ${itself}`;
  if (s.started && s.horde && s.hours !== null) return `Last saved ${when(s.hours)}. It saves again when the horde is over.`;
  if (s.hours === null) return s.started ? 'Not saved yet. Save at any bedroll or bed.' : '';
  if (!s.started) return `Your save: ${when(s.hours)}`;
  const ago = Math.floor(s.now - s.hours);
  return `Last saved ${when(s.hours)}${ago < 1 ? '' : `, ${ago} ${ago === 1 ? 'hour' : 'hours'} ago`}. Save at any bedroll or bed.`;
}
/** The next button up or down, going round at the ends. */
export const step = (at: number, by: number, of: number) => (at < 0 ? (by > 0 ? 0 : of - 1) : (at + by + of) % of);

const OWN: Partial<Record<Stack['id'], string>> = { pelt: 'Dry it on a rack.', dryPelt: 'Two of them make a rawhide.', antlers: 'Nobody needs these yet. They look good, though.', fertilizer: 'Dig it in where something grows, and it grows faster.', river: 'Boil it at a campfire before you drink it.', bottle: 'Fill it at the river.', log: 'Cut it into planks with a hatchet.', stoneaxe: 'For trees, and to hit with.', pickaxe: 'Swing it at a rock for stones.', rod: 'Stand at deep water to fish.', fishline: 'Does for a fishing rod what four plant fiber do.', rope: 'Holds together most of what you make at camp.', rag: 'Two of them make a rough bandage.', shirt: 'Tear it up for rags.', jeans: 'Tear them up for rags.', jacket: 'Tear it up for rags.',
  fat: 'Melt it to tallow in a pan, or make sausage with it.', tallow: 'To fry in, and for pemmican, candles and blades.', salt: 'For camp salt, hardtack and meat you want to keep.', saltBlock: 'Break it up on the page for making things.', pepper: 'Goes into camp salt in the place of dried herbs.', campSalt: 'You can put it on any meat or fish when you cook it.', stewMix: 'With water and any meat it is a stew.', sausage: 'Fry it, put it in beans, or hang it on a drying rack.', salted: 'Hang it on a drying rack.', dryCorn: 'Crush it to cornmeal, or parch it in a dry pan.', cornmeal: 'For mush, corn cakes, hardtack and fried trout.', firTips: 'Two of them make a mug of tea.' };
/** What a thing in your pack is good for, in one line. */
export function about({ id, n, kept, mix }: Stack, key: { eat: string; medicine: string }): string {
  const { heals, feeds, wets, kind } = item(id), good = [heals && `${heals} health`, feeds && `${feeds} food`, wets && `${wets} water`].filter(Boolean).join(', '), name = `${called({ id, mix })}${n > 1 ? `, ${n} of them` : ''}`;
  if (isMod(id)) return `${name}. ${PARTS[id].about} It goes on with the Weapons tab.`;
  const meal = goodsText(goodsOf(id, mix));
  if (good) return `${name}. Gives back ${good}.${meal ? ` ${meal}.` : ''} ${heals ? key.medicine : key.eat} uses the best one for you.`;
  const why: Partial<Record<typeof kind, string>> = { ammo: 'Reloading takes these.', seeds: 'Plant them in a garden.', makings: 'For making things at camp.', gear: 'Lay it out to sleep and save.', part: 'Bolts on to a truck.', melee: 'To hit with.', tool: 'Starts a truck without its key, quicker.' };
  const good_ = left({ id, n, kept }), much = good_ === null ? '' : good_ >= 1 ? ' As good as new.' : good_ < 0.15 ? ' It is about to break.' : ` ${Math.round(good_ * 100)} percent of it is left.`, slick = kept?.grease ? ` Greased for ${kept.grease} more blows.` : '';
  return `${name}.${id === 'raw' || id === 'fish' ? ' Cook it at a campfire.' : id === 'leg' || id === 'ribs' || id === 'rabbit' ? ` Roast it whole${id === 'rabbit' ? '' : ' on a grate'}, dry it on a rack, or cut it into steaks with a knife.` : OWN[id] ? ` ${OWN[id]}` : isWhole(id) ? ' Pick it to put it down.' : why[kind] ? ` ${why[kind]}` : ''}${much}${slick}`;
}
