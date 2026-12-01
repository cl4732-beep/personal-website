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
