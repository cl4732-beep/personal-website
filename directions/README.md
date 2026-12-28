# Redesign directions

Working prototypes, all fed by the same `shared/content.js` (9 essays, 122 books, bio, places, links).

| Folder | Idea |
| --- | --- |
| `1-listening-room` | Essays are records, books are on the shelf, in a room lit by time of day |
| `2-window-seat` | Reading is a train ride past five painted cities |
| `3-after-dark` | Every essay is an object made of light |
| `4-focus` | A photographic magazine where the lens does the navigating |
| `5-cut-and-paste` | Essays are street posters, books are a sticker album |
| `6-room-with-a-view` | Test page for the mixed direction: one room, seven tabs, two or three versions of each part |

Serve this folder with any static server and open a direction, for example:

    npx serve directions

- `build-content.py` rebuilds `shared/content.js` from the site's own content.
- `2-window-seat/paint/` paints the five cities.
- `tools/` holds the Blender scenes (`lib.py`, `scenes.py`, `cut.py`, need `pip install bpy`), the halftone and WebP converters, and `check.cjs` (errors, overflow, contrast, target size, reduced motion, no WebGL). Paths at the top of these scripts point to a temporary folder: change them before running.
- `shared/three*.js` is three.js r178 (MIT, see `three-LICENSE.txt`).
