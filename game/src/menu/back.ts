/** Esc is a back button (Chris, Dec 30, 2026): one step back each time, and the menu only when there is nothing left to step out of. Pure rules, no page. */
export type Layers = {
  /** The wheel of orders or weapons. */ wheel?: boolean; /** The question at the edge of the map. */ question?: boolean; /** The small menu on your companion. */ talk?: boolean; /** The phone, and its camera. */ phone?: boolean;
  /** You are building. */ building?: boolean; /** The truck's parts are open. */ fitting?: boolean; /** The pause menu, on whatever tab. */ menu?: boolean;
};
export type Back = 'game' | 'wheel' | 'question' | 'talk' | 'phone' | 'building' | 'fitting' | 'pause';
/** What the next Esc steps out of. `game`: out of the menu. `pause`: nothing was open, so it opens the menu. */
export const back = (l: Layers): Back => (l.menu ? 'game' : l.wheel ? 'wheel' : l.question ? 'question' : l.talk ? 'talk' : l.phone ? 'phone' : l.building ? 'building' : l.fitting ? 'fitting' : 'pause');

/** Browser shortcuts that would take you out of the game in the middle of it: Ctrl with W shuts the tab, with N opens a window. Those with Shift are left alone, so the developer tools still open. */
export const strays = (e: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; code: string }) => e.ctrlKey && !e.metaKey && !e.shiftKey && !/^(Control|Meta)/.test(e.code);
