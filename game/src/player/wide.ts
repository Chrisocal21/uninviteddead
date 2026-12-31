/** How wide you see: the slider in Settings. The camera wants the angle from top to bottom (degrees), players know the one from side to side. Pure rules, no page. */
export const WIDE = { usual: 68, least: 56, most: 84 } as const;
/** What was kept, as far as it makes sense. */
export const wideOf = (v: unknown): number => (typeof v === 'number' && v >= WIDE.least && v <= WIDE.most ? v : WIDE.usual);
/** Side to side on a usual screen, in whole degrees. */
export const across = (tall: number) => Math.round((Math.atan((Math.tan((tall * Math.PI) / 360) * 16) / 9) * 360) / Math.PI);
/** While you aim, 0 to 1: over the sights everybody sees the same, `closer` than usual by that much, or they would not line up. */
export const aimed = (tall: number, closer: number, k: number) => tall + (WIDE.usual - closer - tall) * k;
