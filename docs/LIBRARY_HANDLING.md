# Living Library handling review — December 1, 2026

Four checkpoints are implemented and reviewed sequentially, then published together. Primary experience: desktop Chrome, with Firefox/WebKit and phone coverage. Preserve illustrated materials, preview-on-hover and click-to-pin, first paint, and the complete catalog.

## Baseline

The live-page audit found a restarting hover timer (no response during 340ms of movement), 1,215 style writes to 81 hidden books for one preview, and position-only interruption handling. A warmed Linux Chromium run measured p95 frame intervals of 33.4ms normally and 50ms under 4× CPU throttling. These are lab observations, not measurements of the user's Mac.

## 1. Responsiveness — reviewed

- Immediate candidate feedback and one 60ms timer per book identity. Repeated movement does not postpone or repeat a preview; departure, click, filtering and visibility changes cancel pending intent.
- Physical books beyond the opening display live in inert templates. Current cases mount on demand and reuse detached elements; the complete text catalog stays server-rendered.
- Selection updates affect changed identities. Only mounted books have motion state; hidden books receive no animation writes. Same-case clicks no longer rebuild the case.
- Strict build passed. Sixteen relevant Chromium browser checks passed, including continuous movement, cancellation, inert-book mutation auditing, pin/preview restoration, filtering, paging, delayed/failed materials, mobile focus and no-JavaScript access. Reviewed the selected-book desktop rendering.

## 2. Closed-book handling — reviewed

- Replaced restarting easing with an exact critically damped spring. Retargeting retains both position and velocity; the solution is independent of refresh rate.
- Hover travels without turning. Selection extracts first, then smoothly turns after 30% of travel. Outward-facing volumes have their own resting angle; horizontal books slide intact. Slight depth scale and travel toward the plank's front edge provide physical separation.
- Paint direct face transforms only for moving, mounted volumes. Shadow outlines are cached on first movement in a case, with fixed bounds and blur. Ribbons/tabs now belong to the projected spine instead of a separately approximated plane.
- Strict build and 13 unit tests passed. Fifteen response, interaction and actual-surface geometry checks passed across Chromium, Firefox and WebKit, including reduced motion.
- Reviewed a private six-book study at rest, hover, initial pull, midpoint turn and selection. Inspected a thin spine, outward-facing cover, thick volume, leaning volume and stack; surfaces stay joined and supported. The study is a diagnostic fixture outside the published site.

## 3. Shelf composition — reviewed

- Desktop displays hold at most 27 books, balancing this catalog into 25/25/24/24/24. Tablet and phone retain caps of 18 and 12. All 122 entries remain in search and the complete list.
- Physical thickness is independent of packing. Each desktop shelf mixes two outward-facing covers with narrow spines; smaller displays use one. Lower shelves retain horizontal stacks. The postcard rests against the actual stack or standing book beneath it.
- Added paperback, cloth, leather and jacket treatments, with eight original ink illustrations for selected titles. These are illustrated interpretations, not reproductions of published editions. Reused the existing material atlases without adding raster downloads.
- Strict build, 13 unit tests and 17 relevant Chromium browser checks passed. Reviewed all five desktop cases and 1536, 1440, 1024, 390 and 320px layouts; corrected clipped stack lettering and a floating postcard before proceeding.
