/** The app icons, in one line weight. The map and the weather are from Open Most Days. */
import type { AppId } from './rules';
const icon = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICONS: Record<AppId, string> = {
  camera: icon('M3 8.5h4L8.8 6h6.4L17 8.5h4v11H3ZM12 10.2a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2'),
  photos: icon('M3.5 5h17v14h-17ZM3.5 16l5-5 4 4 2.5-2.5 5.5 5M15.5 8.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6'),
  notes: icon('M5 3.5h10l4 4v13H5ZM15 3.5v4h4M8 11.5h8M8 14.5h8M8 17.5h5'),
  map: icon('M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5ZM9 4v13.5M15 6.5V20'),
  weather: icon('M7 10.5a4 4 0 1 1 6.9-3.3M9 2v1M3.3 4.3l.8.8M1.5 10h1M14.8 4.3l-.8.8M8.5 20a3.8 3.8 0 0 1 0-7.6 5.3 5.3 0 0 1 10.2 1.3A3.2 3.2 0 0 1 18.3 20Z'),
  calls: icon('M6.2 3.5 9.4 4l1 4.2-2 1.7c1 2.2 2.6 3.8 5 5l1.7-2 4.2 1 .5 3.2c-.2 1.9-1.6 3-3.4 2.9C9.600 19.700 4.300 14.200 3.500 7c0-1.900 1-3.300 2.700-3.500Z'),
};
export const SUN = icon('M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'), MOON = icon('M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z');
