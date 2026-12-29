# The wall is awake: where it was made

The wall now lives in the site: `src/room/wall/`, with everything it is made of in `public/room/wall.pack`. These are the working files it came from: the scripts that build the animals, the test page and the measuring tools. Nothing in `src/` imports them, and a change to how something moves belongs in `src/room/wall/`.

- `node scripts/pack-wall.mjs FOLDER` makes the pack from the `.bin` and `.json` files that the Python scripts write (`cub`, `wolf`, `macaw`, `limb`, `toucan`, `bough`, `snow`). `src/room/wall/unpack.js` reads it back, so the originals can always be taken out of it again.
- `src/room/wall/index.js` is the test page's `page/app.js` without a page. It has one clock, and a second one for the cub when he is called out again. `src/room/site.js` says when time passes: only in the room, not while something is held, an essay is open, or the wall has been told to rest.
- In the browser console, `__room.wall.jump(seconds)` goes to any moment. The first drawing is at -11.2, the cub leaves the wall at about 44, and the quiet life starts at 189.

- `cub.py` builds the cub (body, skeleton, about 13,000 strokes) into `cub.bin` and `cub.json`. Needs numpy and scikit-image.
- `mkwolf.py` writes `wolf.py` from `cub.py` with an adult's measures; `wolf.py` builds one body with two coats (father, mother) into `wolf.bin` and `wolf.json`.
- `pack.js` places the family, holds each wolf's timetable of what it looks at, and works out the head angles from where that thing is.
- `page/where.cjs W H` shows the page through the site's own camera; `page/still.cjs` measures how still each wolf is.
- `macaw.py` builds the macaw (58 bones, about 10,500 strokes) and `limb.py` her limb, each into a `.bin` and `.json`.
- `bird.js` poses her, `loft.js` holds her timing sheet, the flight path, the spring of the limb and what she does when idle. `mshot.sh NAME` renders six standard views; `page/bird.cjs` measures stillness, jumps, foot slip and cost.
- `LIFT` in `actor.js` and `lift` in `page/tiles.js` set how bright the paint is (0 is the earlier, darker paint). Change both together.
- `rig.js` places the skeleton, `acts.js` is the timing sheet, `actor.js` draws the strokes as glaze or as a lit body.
- `bloom.js` is the manacá: every flower's own calendar (opens, colours, lets go, buds again), the petals, the leaves that come off, and the snow with the hair each flake lands on. `limb.py` makes the wood and the places where flowers sit.
- `flutter.js` says where the butterflies are. The first is the one the cub chases; two live in the tree, and one of those comes to a cursor that is held still.
- `toucan.py` builds the toucan and `bough.py` his branch, each into a `.bin` and `.json`. He uses the macaw's skeleton, so `bird.js` poses both.
- `tuc.js` is his timing sheet, the branch under his weight, the berries, the butterfly that gets in his way, and the whole path of the one he drops. `plan()` works out once how far he leans for each berry.
- `page/fruit.js` is that berry as a real object: its marks, the turntable it lands on, and the cover he leaves crooked. A record only plays while an essay is open, and the wall holds still then, so the two never meet.
- Both trees are painted on one sheet (`atlas` in `page/tiles.js`): hers below, his above, so the wall reads no extra texture. On a tall screen, where the poster is not beside him, he comes out of a grout line (`door`).
- `page/tuc.cjs` measures his stillness and jumps and whether the berry passes through anything; `page/smooth.cjs W H` checks that the moving camera never loses it.
- `dragon.js` draws him. Every stroke has a place along him and a place round him, so it needs no model file. The strokes are glazed straight on to the wall, so whatever stands in front of the wall hides him. Invisible silhouettes (`bodyMask`, `pieceMask`) stop his own strokes from showing through each other.
- `omen.js` is his timing sheet (`O`, in seconds from the moment the eye is painted), the way through the room, the cloud, and which tile tips when. `dot(t)` in `page/app.js` starts it; `omen(t)` in `pack.js` and `blow()` in `bloom.js` tell the others.
- `page/scale.js` is the one real scale that falls.
- `page/eye.cjs W H [key]` paints the eye with a mouse or a key; `page/follow.cjs PORT` checks that the moving camera keeps his head in the picture; `page/drake.cjs PORT from to` measures how near he comes to the name and the introduction.
- `acts.js` keeps the cub's own clock and puts the 17 seconds of flowers in before its shake; use `at()` for any time after that.
- `page/air.cjs` looks for jumps in everything that flies, `page/guest.cjs` tests the butterfly and the cursor, `page/looks.cjs` takes pictures in one setting, `page/ride.cjs` takes them while it really plays, so the camera's own moves show.
- `visit.js` is the cub's time in the room: timing sheet, planted walking, the ball, the hem, its mother, the camera it is followed with, and every paw print.
- `page/marks.js` throws each drop of paint once, follows it with rays through the real room to what it hits, and draws the mark it leaves. Marks on the shirt are drawn inside the shirt's own material, so they move with the cloth.
- `page/cut.cjs W H [full]` reports when any part of the cub leaves the picture; `page/jump.cjs` lists jumps and feet through or above the floor; `page/grip.cjs` compares its mother's teeth with its scruff.
- `paint/` paints the snowy clearing: `run.py snow`, then `pack2.py snow snow`.
- `page/` is the test page, built by `b.mjs`. It uses the site's own room.
- `geo.src.js` and `meas.py` measure movement; `ft.src.js` checks that planted paws do not slide.

Some scripts still point at the scratch folder they were written in.
