# Palawan map coastline

`palawan-land.json` contains longitude and latitude polygon rings from the public-domain Natural Earth 1:10m land dataset, version 5.1.2. The original source is [Natural Earth land GeoJSON](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_land.geojson).

The asset clips rings to 114°E through 124°E and 5°N through 15.5°N, simplifies with Douglas–Peucker at 0.002°, and rounds coordinates to four decimal places. It contains the main island and neighboring land in about 94 KB. The app projects the rings with Web Mercator into the measured Mapbox viewport using the same geographic center, zoom, bearing, and screen padding. It uses the solid satellite-ocean color when camera pitch, high zoom, or the viewport make the bundled coastline unsuitable.
