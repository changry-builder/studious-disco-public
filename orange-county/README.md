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
