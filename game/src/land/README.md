# The land engine

Valley Landscape by mpsmith414 (MIT, https://github.com/mpsmith414/valley-landscape, commit e29335f), changed for Open Most Days.
The license is in `licenses/valley-landscape-LICENSE.txt`. Our map itself is `../world/square_0_0.ts`.

What we changed:

- `valley/types.ts`: layouts can have streams, flats, a marsh, a meadow base, roads, gravel lots, planted trees and brush, evergreen country, and yards kept clear of plants
- `valley/generate/places.ts`: new. Level ground, the marsh, and smoothing the land along roads.
- `valley/generate/shape.ts`, `carve.ts`, `biomes.ts`, `index.ts`: several watercourses, gentler ground, a lake bowl that follows the real shore, the cover map (soil and prairie)
- `world/quality.ts`, `tiles.ts`: on low, more trees, but the detailed ones only close by
- `world/ground.ts`, `plants/grass.ts`: pavement, gravel, farm lanes, mown yards, ploughed soil, dry prairie grass, and snow on high ground
- `world/lake.ts`, `river.ts`, `backdrop.ts`: marsh pools, more than one river, wooded and snow-capped mountains on the horizon
- `world/skyline.ts`: new. Red-rock country to the north, from files made by `tools/mountains/bake.py`. `backdrop.ts` drops away in front of it.
- `plants/species.ts`, `scatter.ts`: mostly hardwoods low down, pine and spruce up high and in evergreen country, hedgerow brush, nothing above the treeline or in ploughed fields
- `index.ts`: `warm()` gets the first picture ready behind the loading screen, so there is no freeze after it
- `audio/place.ts`, `valley/cache.ts`: lake sounds only at the lake, and our own cache name
