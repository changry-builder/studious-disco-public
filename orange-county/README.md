# Orange County, animated

Open `index.html` in a browser (no build, no server).

- `data.js` — regions, cities, places (tier 1 = county view, 2 = region view, 3 = city view)
- `shapes.js` — generated city boundaries, clipped to the shoreline
- `map.js` / `style.css` — rendering, zoom camera, animated pictograms

## Data & attribution
City boundaries come from OpenStreetMap via Nominatim (© OpenStreetMap contributors, ODbL).
OSM city polygons extend offshore, so they are clipped to a land mask traced from OSM map tiles.
`tools/build-shapes.py` documents that step (it expects the raw boundary JSON and tiles it
downloads/caches in a scratch folder; it is a record of the method, not a one-command build).
Marker positions are approximate.

Parks, highways, libraries and malls come from OpenStreetMap too (Nominatim lookups and an Overpass
query for motorways). `tools/build-shapes-extras.py` records that step. Panel width and collapsed
state are remembered in `localStorage`.

## Search, trips and layers
- **Search** (press `/`): cities, regions, places, parks and neighborhoods; **Near me** uses the browser's location (never sent anywhere) to list the nearest places.
- **Trip**: save places, reorder them, copy a share link (`?trip=id,id`) or open the route in Google Maps. Stored in `localStorage`.
- **Layers**: beaches, food, events, libraries, shopping, highways, parks. Event dates vary yearly — always check the official site.
- Neighborhood outlines (`tools/build-hoods.py`) come from OpenStreetMap (ODbL).

## Posters
Open `poster.html?p=county` or `poster.html?p=irvine` and use the browser's Print dialog (set paper to 24 x 36 in, margins none, background graphics on) or save as PDF. Terrain shading and contours come from AWS Terrain Tiles; bay/harbor water is traced from OpenStreetMap tiles (`water.js`). Data builders live in `tools/`.
