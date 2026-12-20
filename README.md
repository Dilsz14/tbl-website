# The Basketball Lab — website

Static marketing site for The Basketball Lab academy in Johannesburg.

- `index.html` — the page (HTML, CSS and JS inline)
- `js/court.js` — the scroll-driven 3D arena in the hero, built with three.js (vendored in `js/`)
- `img/` — logo, gear concept renders and a still of the court used as a fallback

No build step. Serve the folder with any static host. To preview locally:

```
python3 -m http.server 8000
```

then open http://localhost:8000. Opening `index.html` straight from disk won't load the 3D court, because browsers block ES modules on `file://`; the still image shows instead.

Dates, venue and prices on the site are subject to confirmation. The register-interest form isn't connected to a backend yet.
