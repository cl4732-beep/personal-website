# Living Library refinement review — December 1, 2026

Implement and review each checkpoint before starting the next. Publish the completed sequence together. Keep the catalog and other pages unchanged.

## 1. View controls — reviewed

- Centered Shelf/List beneath the filters, with 18px labels, 44px targets, a blue rule and pale active fill. Mobile Index has an equivalent target.
- Moved filter feedback to a reserved row so it cannot crowd the switch or move the shelves when filtering.
- Fixed stationary-pointer previews when clearing filters changes the layout; previews now require pointer movement.
- Strict build passed. Reviewed 1440, 390 and 320px screenshots. Checked view switching, retained search/pin state, keyboard focus, clear/reset behavior and horizontal overflow. Connected-interaction browser checks passed.

## 2. Index heading — reviewed

- Set “On these shelves” in upright 24px Garamond with a blue rule and clear spacing; retained compact title/author rows.
- Strict build passed. Inspected the desktop index and 320px dialog. Confirmed the heading stays fixed while the list scrolls, empty results retain the heading, and Escape restores focus.

## 3. Connector removal — reviewed

- Removed the SVG, endpoint, styles, frame loop and connector-only resize/scroll/font observers. Retained responsive layout handling and the shared selection state.
- Strict build and three connected-interaction browser tests passed. Reviewed a selected-book screenshot: no line or residual spacing, and book/card/index still agree through hover, click, Escape, paging and search.

## 4. Closed-book movement — reviewed

- Replaced independent surface transforms and obsolete 3D overrides with one orthographic closed-volume model shared by server rendering and the browser.
- Preview turns 25° over 180ms; selection turns 55° over 300ms. Surfaces share vertices, the base stays on its plank, and complete projected bounds stay inside the room. Stacks slide intact. Interrupted movements continue from the current pose.
- Paper appears on the top as the book tilts; resting books do not have artificial paper caps or a contradictory second page edge. Reduced motion disables the global micro-transition fallback on every book face.
- Ten unit tests passed, including all catalog entries at six intermediate poses in all three layouts. Nine Chromium interaction/loading tests passed. The new actual-DOM surface-join, bounds and reduced-motion check passed in Chromium, Firefox and WebKit.
- Reviewed desktop/phone/tablet renders plus midpoint and edge-selection captures. Face joins remain within one CSS pixel; controls, card and index remain outside the book geometry.

## 5. Lighting and shadows — reviewed

- Derived each book's cast silhouette from the same projected vertices as its visible surfaces. Added a small shelf contact shadow; both follow the pose without a second animation timeline.
- Unified the down/right light direction for the planks, vase/flowers, postcard, leaf and card. Reduced long offsets and excessive blur, removed the vase's duplicate shadow, and moved the vase inward so its shadow cannot spill behind the index.
- Strict build and ten unit tests passed. Reviewed 1536, 1440, 1024, 390 and 320px captures, including a close-up of the vase. Automated measurements found no horizontal overflow and kept the flower shadow, including its blur, inside the shelf room at all five widths.
- The display-art budget remains 848,944 bytes. The built books HTML is 117,380 bytes gzip and its interaction script is 4,857 bytes gzip; initial books, card, index and material previews remain server-rendered.

## Final verification

- Strict production build and all ten unit tests passed.
- The full browser suite passed: 64 checks across Chromium, Firefox and WebKit; two expected skips cover Chromium-only CDP pinch injection in the other engines.
- Coverage includes first paint with held scripts/materials, failed textures, joined surfaces during movement, bounds, reduced motion, connected previews/pins, search and filters, paging, mobile dialogs/focus, drawing viewers, writing animation and existing article routes.
- README, CHANGELOG and the design system record the final behavior. The five implementation checkpoints are published together after review.
- Production verification passed on the custom domain for desktop and phone: controls, heading, connector removal, joined book surfaces and silhouette shadows, connected selection, paging, search, dialogs and focus restoration; no page errors.
- The first CI run passed 63 checks but exceeded the gallery test's 8-second click budget in WebKit. Its trace showed 7.8 seconds waiting for stable renderer frames; the saved screenshot confirmed that the vase dialog opened correctly. Raised only the gallery action budget to 15 seconds and the complete-gallery budget to 60 seconds, preserving real clicks, hit-testing and all assertions.
