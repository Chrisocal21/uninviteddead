/** Public-domain USDA NAIP aerial reference, traced in each area's local map metres. */
import type { Pt } from '../land/valley/types';
import type { PlaceId } from './places';

export const TOWN_LOTS: Record<PlaceId, Pt[][]> = {
  concrete: [
    // The lot between Main Street and the parallel street, with access from the side street.
    [{ x: 6, z: 101 }, { x: 40, z: 101 }, { x: 40, z: 138 }, { x: 26, z: 144 }, { x: 7, z: 140 }],
    // Paved frontage between the hillside street and the small shop's side entrance.
    [{ x: -97, z: 119 }, { x: -76, z: 112 }, { x: -75, z: 134 }, { x: -99, z: 140 }],
  ],
  rockport: [
    // The public building and the open yard at the end of its gravel access.
    [{ x: -23, z: -110 }, { x: -1, z: -100 }, { x: 7, z: -118 }, { x: 18, z: -109 }, { x: 26, z: -105 }, { x: 21, z: -96 }, { x: -21, z: -94 }],
    // Roadside turnout by the park access.
    [{ x: -100, z: 24 }, { x: -80, z: 27 }, { x: -88, z: 44 }, { x: -105, z: 39 }],
  ],
};
