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

### Reference comparison — revised after preview feedback

The 25-book opening display lost the reference's feeling of a collected, well-used library. The user asked to restore density before publication. The lower book count is superseded; the responsiveness and motion work remains.

- Restored a desktop cap of 42, balancing the collection into 41/41/40. The opening case has 13/15/13 books across its three shelves, with a fuller middle row and room for the top-shelf vase.
- Reduced permanent outward-facing covers from six to two. Grouped the reference's featured titles together near the selected Creative Act, with narrower neighbors, varied heights, occasional lean and partial side views.
- Put standing books on both sides of the middle stack, kept its postcard physically supported, and filled out the lower shelf with varied binding thicknesses.
- Shortened the room vertically, brought the lower planks closer, increased visible material wear, restored a warmer cream/rust/navy palette and reduced repeated dangling ribbons. Props retain their shelf contact.
- Rechecked all three desktop cases and 1536/1440/1024/390/320px widths. The card's new flex layout exposed a mobile pre-JavaScript visibility regression; fixed the responsive rule while retaining the closed initial phone sheet.
- Strict build and 13 unit tests passed. Nineteen relevant Chromium checks are now passing, including the seven card/loading checks rerun after the mobile visibility correction. Final release-wide cross-browser and performance measurements remain pending.
- The user approved this denser revision before release.

## 4. Stable paper card — reviewed

- A viewport-dependent fixed frame contains one scrollable text/reading-record region, with the label, close control and Goodreads link anchored outside it.
- Full text changes immediately, then settles over 80ms; a new selection cancels the previous opacity animation. Scroll resets only when the book identity changes. Reduced motion has no content animation.
- Desktop long-title, scroll retention/reset and phone focus/control checks passed in Chromium. Corrected a test that sampled native keyboard scrolling before it had finished.

## Rendering investigation and measurements

Trace-guided experiments found that dynamically promoting/demoting textured book surfaces caused expensive raster work as movement started and stopped. Retaining surface layers for the mounted case reduced traced raster work from roughly 3,311ms to 336ms during the diagnostic sequence. Off-case books remain inert and allocate no surface layers. The tradeoff is bounded compositor memory for the visible case; reduced motion removes the promotion hint. Only moving books receive frame updates.

Resting books now have simpler close-to-wall shadows; the selected and moving volumes keep the soft, geometrically matched cast shadow. Contact shadows remain at the shelf. Experiments that removed materials or altered the paper-card rendering were discarded; the approved artwork remains intact.

Reproduce the lab workload with `node scripts/measure-library-performance.mjs http://127.0.0.1:4325/books/` against a built site served on that port, with other browser suites stopped. It warms textures, fonts, geometry and layers, then performs six index hovers and six pins in three runs each at 1× and 4× CPU. Feedback timing brackets a rendering opportunity with two animation frames. Raw results and machine/browser details are in [library-performance.json](library-performance.json).

| Measurement | Normal CPU, three runs | 4× CPU, three runs |
| --- | --- | --- |
| Hover p95 frame interval | 16.8ms | 33.3–33.4ms |
| Selection p95 frame interval | 16.7–16.8ms | 33.4ms |
| Maximum hover feedback delay | 16.8ms | 35.5ms |
| Hover activation p95 | 63.9–64.5ms | 75.1–95.2ms |
| Main-thread tasks over 50ms | None | One 111ms task in the third selection run |

The ≤20ms normal and ≤34ms throttled p95 frame targets were met. The stressed selection run had one 151.6ms feedback outlier, so the strict under-100ms/no-long-task target was **not met for every throttled interaction**. Keep this limitation visible rather than claiming universal smoothness. These are warmed headless Linux Chromium measurements (1440×1000), not measurements of the user's Mac, a physical phone or Safari itself. Browser-engine and responsive functional checks are separate from these timings.

The library interaction bundle is 6,517 bytes gzip, below the 15KB budget. Initial library artwork remains 848,944 bytes, below 900KB, with no added raster downloads. HTML is approximately 133KB gzip, including the complete text catalog, inert volumes and embedded first-paint material previews.

## Release validation

- Strict production build and all 13 unit tests passed.
- The complete browser suite passed: 73 checks across Chromium, Firefox and WebKit, with two expected skips for the Chromium-only CDP touch-pinch test. Coverage includes delayed/failed textures and scripts, first paint, continuous pointer movement, inert-book writes, intermediate closed-book geometry, rapid selection changes, card stability/scroll, mobile dialogs/focus, filters/search/paging, drawing zoom, and the mechanical typewriter.
- Reviewed the final desktop rendering after the layer/shadow optimization; the approved dense composition is preserved. README, CHANGELOG, design rules, illustration provenance, raw timings and the repeatable measurement script are included in this release.
