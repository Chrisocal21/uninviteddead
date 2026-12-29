export type Tier = 'low' | 'medium' | 'high';
export const TIERS: readonly Tier[] = ['low', 'medium', 'high'];
/** True for a known tier (remembered settings can hold anything). */
export const isTier = (v: unknown): v is Tier => TIERS.includes(v as Tier);
/** Per-tier renderer settings; the Valley's world settings are `WORLD_QUALITY` in `src/world/quality.ts`. */
export type QualitySettings = { pixelRatio: number };

export const QUALITY: Record<Tier, QualitySettings> = {
  high: { pixelRatio: 1 },
  medium: { pixelRatio: 1 },
  low: { pixelRatio: 0.75 },
};
