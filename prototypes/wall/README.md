# The wall is awake: first proof

Working files for the painted wolf cub. Not part of the site: nothing in `src/` imports them.

- `cub.py` builds the cub (body, skeleton, about 13,000 strokes) into `cub.bin` and `cub.json`. Needs numpy and scikit-image.
- `mkwolf.py` writes `wolf.py` from `cub.py` with an adult's measures; `wolf.py` builds one body with two coats (father, mother) into `wolf.bin` and `wolf.json`.
- `pack.js` places the family, holds each wolf's timetable of what it looks at, and works out the head angles from where that thing is.
- `page/where.cjs W H` shows the page through the site's own camera; `page/still.cjs` measures how still each wolf is.
- `macaw.py` builds the macaw (58 bones, about 10,500 strokes) and `limb.py` her limb, each into a `.bin` and `.json`.
- `bird.js` poses her, `loft.js` holds her timing sheet, the flight path, the spring of the limb and what she does when idle. `mshot.sh NAME` renders six standard views; `page/bird.cjs` measures stillness, jumps, foot slip and cost.
- `LIFT` in `actor.js` and `lift` in `page/tiles.js` set how bright the paint is (0 is the earlier, darker paint). Change both together.
- `rig.js` places the skeleton, `acts.js` is the timing sheet, `actor.js` draws the strokes as glaze or as a lit body.
- `paint/` paints the snowy clearing: `run.py snow`, then `pack2.py snow snow`.
- `page/` is the test page, built by `b.mjs`. It uses the site's own room.
- `geo.src.js` and `meas.py` measure movement; `ft.src.js` checks that planted paws do not slide.

Some scripts still point at the scratch folder they were written in.
