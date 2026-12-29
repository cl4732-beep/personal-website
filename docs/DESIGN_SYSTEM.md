# The site's design system

One room you can walk around in. The test for every choice: does it help someone understand and enjoy the material?

## Rules

- A thing in the room is its own link: records are essays, spines are books, the window is About. A label names each part. There is no menu; one button leads back.
- Every state has an address, and browser back undoes one step.
- Gloock for titles, Figtree for controls and lists, Literata for essays. All self-hosted.
- Teal wall, blush paper `#fbe9df`, coral for what is chosen. At night the panels turn dark with the room.
- Essay lines run at most 75 characters. Text contrast is at least 4.5:1. Targets are at least 24 px, and controls normally 44 px.
- No em-dashes in interface text.
- Without 3D or JavaScript the same pages are plain documents.

## Motion

Learned by measuring a reference film frame by frame.

- **One curve for the camera** (`swoop` in `room.js`): it leaves at once, is fastest about a third of the way, then settles for a long time. Moves last 1 to 1.25 seconds, longer only for the opening.
- **Nothing slow during a move.** `prepare()` builds shaders, rehearses one full frame out of sight and tunes sharpness before the opening. `#poster` shrinks in CSS meanwhile, and `open()` starts at its exact size and speed.
- **One object carries you** into the next page: the sleeve you chose, the book you picked, the window. It stays sharp while the rest blurs along the direction of travel.
- **Nothing fades in.** Words rise from behind an edge one at a time; labels open; the essay slides out of the sleeve.
- **Groups arrive in a wave**, 2 to 4 film frames apart. Leaving is about twice as fast as arriving.
- **Stillness is never dead.** The view drifts slightly, curtains breathe, clouds pass.
- **A new choice interrupts the old one** and starts from the current position and speed.
- **Reduced motion** turns every move into a cut and stops the drift.

## Adding an essay

Set `theme` to `markets`, `people` or `making`. Set `place` if the window should show where it happened. Draw its sleeve in `src/room/art.js`, or leave the typographic one. Then run `npm run build` and `npm run images:share`. `listed: false` keeps an essay's address but leaves it off the wall.

## Books

The list comes from Notion, or from the saved snapshot. Spelling corrections are for display only and live in `src/lib/book-display.ts`.

The earlier designs are described in the git history of this file. Their code and artwork are still in the repository.
