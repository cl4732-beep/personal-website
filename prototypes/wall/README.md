# The wall is awake: first proof

Working files for the painted wolf cub. Not part of the site: nothing in `src/` imports them.

- `cub.py` builds the cub (body, skeleton, about 13,000 strokes) into `cub.bin` and `cub.json`. Needs numpy and scikit-image.
- `rig.js` places the skeleton, `acts.js` is the timing sheet, `actor.js` draws the strokes as glaze or as a lit body.
- `paint/` paints the snowy clearing: `run.py snow`, then `pack2.py snow snow`.
- `page/` is the test page, built by `b.mjs`. It uses the site's own room.
- `geo.src.js` and `meas.py` measure movement; `ft.src.js` checks that planted paws do not slide.

Some scripts still point at the scratch folder they were written in.
