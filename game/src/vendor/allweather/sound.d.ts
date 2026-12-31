export type Heard = { rain?: number; wind?: number; storm?: number; shelter?: number; drips?: number | null; gutter?: number | null; season?: 'summer' | 'spring' | 'autumn' | 'winter'; gust?: number };
export type WeatherSound = { play(s: Heard): Promise<boolean>; update(s: Heard): void; stop(): void; dispose(): void; readonly playing: boolean };
export function createWeatherSound(context: BaseAudioContext, o?: { seed?: number; volume?: number; destination?: AudioNode; workletURL?: URL | string }): WeatherSound;
